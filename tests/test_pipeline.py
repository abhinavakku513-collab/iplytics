import json
from datetime import date

import pytest

from pipeline import checks, model, parse, stats, update
from pipeline.names import team_name, venue_name
from tests.sample import ball, match, season_zip


def one(deliveries, **kw):
    kw.setdefault("players", {"A": ["X", "Z"], "B": ["Y"]})
    return parse.parse_match(match(innings=[{"team": "A", "overs": [{"over": 0, "deliveries": deliveries}]}], **kw), "1")


def test_extras_are_charged_correctly():
    m = one([ball("X", "Y", 4), ball("X", "Y", extras={"wides": 1}), ball("X", "Y", 1, extras={"noballs": 1}),
             ball("X", "Y", extras={"legbyes": 2})])
    i = m["innings"][0]
    assert i["runs"] == 9
    assert (i["batting"]["X"]["runs"], i["batting"]["X"]["balls"]) == (5, 3)
    assert (i["bowling"]["Y"]["runs"], i["bowling"]["Y"]["balls"]) == (7, 2)


def test_all_run_four_is_not_a_boundary():
    b = ball("X", "Y", 4)
    b["runs"]["non_boundary"] = True
    assert one([b])["innings"][0]["fours"] == 0


def test_who_gets_the_wicket():
    i = one([ball("X", "Y", wickets=[{"kind": "run out", "player_out": "Z"}]),
             ball("X", "Y", wickets=[{"kind": "caught", "player_out": "X"}]),
             ball("X", "Y", wickets=[{"kind": "retired hurt", "player_out": "X"}])])["innings"][0]
    assert i["wickets"] == 2
    assert i["bowling"]["Y"]["wickets"] == 1
    assert i["batting"]["Z"]["out"]


def test_super_over_decides_winner_but_not_figures():
    raw = match(winner=None, innings=[{"team": "A", "overs": [{"over": 0, "deliveries": [ball("X", "Y", 1)]}]},
                                      {"team": "A", "super_over": True, "overs": [{"over": 0, "deliveries": [ball("X", "Y", 6)]}]}],
                outcome={"result": "tie", "eliminator": "B"})
    m = parse.parse_match(raw, "1")
    assert m["winner"] == "B"
    assert m["innings"][0]["batting"]["X"]["runs"] == 1 and len(m["innings"]) == 1


def test_old_names_join_and_new_names_pass():
    assert team_name("Delhi Daredevils") == "Delhi Capitals"
    assert team_name("Kochi Whales") == "Kochi Whales"
    assert venue_name("M.Chinnaswamy Stadium") == venue_name("M Chinnaswamy Stadium, Bengaluru")
    assert venue_name("Feroz Shah Kotla") == venue_name("Arun Jaitley Stadium, Delhi")


def test_player_who_was_never_out_has_no_average():
    table = stats.one_table([one([ball("X", "Y", 30)])], {})
    row = dict(zip(stats.BAT_COLUMNS, table["batting"][0]))
    assert row["average"] is None and row["highest"] == "30*"


def test_same_name_different_people_stay_apart():
    m = one([ball("X", "Y", 1)], players={"A": ["X"], "B": ["Y"]}, registry={"people": {"X": "id1", "Y": "id2"}})
    m2 = one([ball("X", "Y", 2)], players={"A": ["X"], "B": ["Y"]}, registry={"people": {"X": "id3", "Y": "id2"}})
    rows = stats.one_table([m, m2], stats.latest_names([m, m2]))["batting"]
    assert sorted(r[4] for r in rows if r[0].startswith("X")) == [1, 2]


@pytest.fixture(scope="module")
def built(tmp_path_factory):
    folder = tmp_path_factory.mktemp("d")
    z = season_zip(folder / "a.zip", last=2012)
    ms = parse.read_zip(z)
    return ms, *stats.build(ms), model.build(ms)


def test_full_build_passes_its_checks(built):
    _, s, p, m = built
    assert checks.problems(s, p, m) == []
    assert m["next_season"] == 2013 and not m["season_started"]


def test_chances_do_not_depend_on_team_order(built):
    ms, *_ = built
    rows, ratings, _ = model.training_rows(ms)
    fitted = model.fit(rows)
    ab = fitted.predict_proba([ratings.features("Mumbai Indians", "Chennai Super Kings", "Mumbai Indians", "Mumbai Indians")])[0]
    ba = fitted.predict_proba([ratings.features("Chennai Super Kings", "Mumbai Indians", "Mumbai Indians", "Mumbai Indians")])[0]
    assert ab[1] == pytest.approx(ba[0])


def test_model_never_sees_the_future(built):
    ms, *_ = built
    rows, *_ = model.training_rows(ms)
    early, *_ = model.training_rows([m for m in ms if m["season"] < 2011])
    assert rows[: len(early)] == early


def test_impossible_totals_are_refused(built):
    _, s, p, m = built
    wrong = json.loads(json.dumps(s))
    wrong["seasons"][0]["avg_runs_per_match"] = 1179.8
    assert any("runs per match" in x for x in checks.problems(wrong, p, m))


def test_missing_matches_keep_the_old_data(tmp_path):
    out = tmp_path / "out"
    assert update.run(season_zip(tmp_path / "a.zip"), out, date(2026, 1, 1)) == 0
    before = (out / "stats.json").read_text()
    assert update.run(season_zip(tmp_path / "b.zip", drop=5), out, date(2026, 1, 2)) == 1
    assert (out / "stats.json").read_text() == before


def test_new_season_is_picked_up_while_it_is_being_played(tmp_path):
    out = tmp_path / "out"
    update.run(season_zip(tmp_path / "a.zip"), out, date(2026, 1, 1))
    assert update.run(season_zip(tmp_path / "b.zip", last=2011, last_matches=3, final=False), out, date(2026, 1, 2)) == 0
    s, m = json.loads((out / "stats.json").read_text()), json.loads((out / "model.json").read_text())
    assert s["meta"]["last_season"] == 2011 and not s["meta"]["season_complete"]
    assert s["seasons"][-1]["champion"] is None
    assert m["next_season"] == 2011 and m["season_started"]


def test_quiet_weeks_change_nothing_but_the_monthly_check_does(tmp_path):
    out, z = tmp_path / "out", season_zip(tmp_path / "a.zip")
    update.run(z, out, date(2026, 1, 1))
    before = (out / "stats.json").read_text()
    update.run(z, out, date(2026, 1, 8))
    assert (out / "stats.json").read_text() == before
    update.run(z, out, date(2026, 1, 30))
    assert json.loads((out / "stats.json").read_text())["meta"]["checked"] == "2026-01-30"


def test_player_pages_agree_with_the_tables(built):
    from pipeline import details
    ms, s, p, _ = built
    pages = details.profiles(ms)
    for r in p["tables"]["all"]["batting"]:
        row = dict(zip(p["bat_columns"], r))
        page = pages[row["name"]]
        assert sum(x[3] for x in page["seasons"]) == row["runs"]
        assert sum(x[2] for x in page["seasons"]) == row["matches"]
        assert sum(x[1] for x in page["against"]) == sum(x[0] for x in page["bat_phase"]) == row["runs"]
    assert len(details.match_list(ms)["rows"]) == s["meta"]["matches"]


def test_new_pages_add_up(built):
    from pipeline import scorecards, winchance
    ms, s, *_ = built
    for y, page in scorecards.seasons(ms, s).items():
        assert sum(r[2] for r in page["table"]) == sum(r[3] for r in page["table"])
    cards = scorecards.season_cards(ms, winchance.scoring_levels(ms))
    for m in ms:
        for i in cards[m["season"]]["matches"][m["id"]]["innings"]:
            assert sum(b[1] for b in i["bat"]) + i["extras"] == i["runs"] == sum(int(c) for c in i["track"] if c.isdigit())
    faced = scorecards.duels(ms)
    assert sum(n[0] for rows in faced.values() for n in rows.values()) == sum(b["runs"] for m in ms for i in m["innings"] for b in i["batting"].values())


def test_win_chance_makes_sense(built):
    from pipeline import winchance
    ms, *_ = built
    levels = winchance.scoring_levels(ms)
    more, spread = winchance.learn_tables(ms, levels)
    assert (more[:, 1:] >= more[:, :-1] - 1e-9).all() and (more[1:] >= more[:-1] - 1e-9).all()
    assert more[:, 0].max() == 0
    ahead = lambda left, wickets, runs: winchance.ahead((more, spread), 160, 2, left, wickets, runs, 161)  # noqa: E731
    assert ahead(30, 6, 140) > ahead(30, 6, 120) > ahead(30, 3, 120)


def test_changed_code_rebuilds_the_saved_numbers(tmp_path, monkeypatch):
    out, z = tmp_path / "out", season_zip(tmp_path / "a.zip")
    update.run(z, out, date(2026, 1, 1))
    (out / "winchance.json").write_text("{}")
    update.run(z, out, date(2026, 1, 2))
    assert (out / "winchance.json").read_text() == "{}"
    monkeypatch.setattr(update, "code_version", lambda: "newer")
    update.run(z, out, date(2026, 1, 3))
    assert json.loads((out / "winchance.json").read_text())["curve"]


@pytest.fixture(scope="module")
def scored(built):
    from pipeline import winchance
    ms, *_ = built
    chance, levels = winchance.build(ms, [2008, 2009, 2010, 2011, 2012])
    return ms, chance, levels


def test_every_change_in_the_win_chance_is_shared_out_once(scored):
    from pipeline import impact
    ms, chance, levels = scored
    lines = impact.chances(ms, levels, chance)
    for m in ms[:80]:
        for inn, line in zip(m["innings"], lines[m["id"]]):
            got = impact.credit(inn, line)
            assert len(line) == len(inn["track"]) + 1
            assert sum(b for b, _ in got.values()) == pytest.approx(100 * (line[-1] - line[0]), abs=1e-6)
            assert sum(b for _, b in got.values()) == pytest.approx(-100 * (line[-1] - line[0]), abs=1e-6)


def test_run_outs_and_byes_in_the_win_chance():
    from pipeline import impact
    i = one([ball("X", "Y", wickets=[{"kind": "run out", "player_out": "Z"}]), ball("X", "Y", extras={"byes": 4}), ball("X", "Y", extras={"wides": 1})])["innings"][0]
    got = impact.credit(i, [0.5, 0.4, 0.5, 0.6])
    assert got["Z"][0] == pytest.approx(-10) and got["X"] == [0, 0] and got["Y"][1] == pytest.approx(-10)


def test_partnerships_add_up_to_the_total(built):
    from pipeline import style
    ms, *_ = built
    runs = {}
    for _, r, _, _, _, team, _, m in style.stands(ms):
        runs[m["id"], team] = runs.get((m["id"], team), 0) + r
    assert all(runs[m["id"], i["team"]] == i["runs"] for m in ms for i in m["innings"])


def test_stages_agree_with_the_scorecards(built):
    from pipeline import details, style
    ms, *_ = built
    pages, names = details.profiles(ms), stats.latest_names(ms)
    figures = style.stages(ms)
    for p, rows in figures["bowl"].items():
        assert [r[:3] for r in rows] == [list(x) for x in pages[names[p]]["bowl_phase"]]
    for p, rows in figures["bat"].items():
        assert [r[:2] for r in rows] == [list(x) for x in pages[names[p]]["bat_phase"]]


def test_unfinished_season_leaves_matches_to_play(tmp_path):
    from pipeline import scorecards
    ms = parse.read_zip(season_zip(tmp_path / "a.zip", last=2009, last_matches=10, final=False))
    now = scorecards.league(ms)["2009"]
    assert not now["over"] and len(now["games"]) == 10 and set(now["washed"]) == {0} and now["each"] >= 14
