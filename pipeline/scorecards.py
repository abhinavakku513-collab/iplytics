"""Full scorecards, season pages, ground pages and records."""

from collections import Counter, defaultdict

from .stats import batting_first, latest_names

# Stopped part way and played again later, so it does not count in the points table.
REPLAYED = {("2025-05-08", frozenset({"Punjab Kings", "Delhi Capitals"}))}
DISMISSALS = ["caught", "bowled", "lbw", "run out", "stumped", "caught and bowled", "hit wicket",
              "retired out", "obstructing the field"]
DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"


def overs(balls):
    return f"{balls // 6}{f'.{balls % 6}' if balls % 6 else ''}"


def total(i):
    return f"{i['runs']}{'' if i['wickets'] == 10 else '/' + str(i['wickets'])}"


def track_text(track):
    """Each ball as its runs, then w for a wicket and x for a wide or no-ball: '014wx1'."""
    return "".join(f"{min(r, 9)}{'w' * bool(w)}{'' if legal else 'x'}" for r, legal, w in track)


def who_text(i):
    """Two letters a ball: the batter's and the bowler's places on this innings' scorecard."""
    bat, bowl = ({p: DIGITS[k] for k, p in enumerate(i[side])} for side in ("batting", "bowling"))
    return "".join(bat[b[0]] + bowl[b[1]] for _, b in i["balls"])


def season_cards(matches, levels, impact=None):
    """Season -> scorecards. Names are kept once in a list and referred to by position."""
    names = latest_names(matches)
    out = {}
    for season in sorted({m["season"] for m in matches}):
        people, places = [], {}

        def at(pid, fallback=None):
            name = names.get(pid, fallback or pid)
            if name not in places:
                places[name] = len(people)
                people.append(name)
            return places[name]

        cards = {}
        for m in (m for m in matches if m["season"] == season):
            innings = []
            for i in m["innings"]:
                sub = lambda pid: None if pid is None else at(pid, i["people"].get(pid))  # noqa: E731
                batting = [[at(p, b["name"]), b["runs"], b["balls"], b["fours"], b["sixes"],
                            None if not b["out"] else [b["how_out"], sub(b["bowler"]), sub(b["fielder"])]] for p, b in i["batting"].items()]
                bowling = [[at(p, b["name"]), b["balls"], b["maidens"], b["runs"], b["wickets"], b["dots"]] for p, b in i["bowling"].items()]
                squad = [p for p, _ in m["squads"].get(i["team"], [])]
                innings.append({
                    "team": i["team"], "total": total(i), "overs": overs(i["legal_balls"]), "runs": i["runs"], "extras": i["extras"],
                    "bat": batting, "bowl": bowling, "falls": [[n, r, overs(b), at(p)] for n, r, b, p in i["falls"]],
                    "track": track_text(i["track"]), "who": who_text(i), "unused": [at(p) for p in squad if p not in i["batting"]]})
            cards[m["id"]] = {
                "date": m["date"], "stage": m["stage"], "number": m["number"] if m["number"] != 999 else None, "teams": m["teams"],
                "venue": m["venue"], "winner": m["winner"], "margin": m["margin"], "toss": [m["toss_winner"], m["toss_decision"]],
                "best": at(m["best_player_id"], m["best_player"]) if m["best_player"] else None,
                "level": levels.get(m["id"]) if full_match(m) else None, "innings": innings,
                # Player, then points of win chance added with the bat and with the ball. The best come first.
                "impact": [[at(p), a, b] for p, (a, b) in sorted((impact or {}).get(m["id"], {}).items(), key=lambda kv: -sum(kv[1]))]}
        out[season] = {"people": people, "matches": cards}
    return out


def full_match(m):
    """Two innings of up to 20 overs, not changed by rain."""
    return len(m["innings"]) == 2 and not m["rain_rule"] and m["due_overs"] == 20 and m["winner"] is not None


def points_table(matches, season, finished):
    games = [m for m in matches if m["season"] == season and not m["stage"]
             and (m["date"], frozenset(m["teams"])) not in REPLAYED]
    rows = defaultdict(lambda: Counter())
    for m in games:
        for t in m["teams"]:
            other = next(x for x in m["teams"] if x != t)
            r = rows[t]
            r["played"] += 1
            r["won"] += m["winner"] == t
            r["lost"] += m["winner"] == other
            r["none"] += m["winner"] is None
        if m["winner"] and len(m["innings"]) == 2:
            for n, i in enumerate(m["innings"]):
                # A side bowled out is counted as having used all its overs.
                due = 6 * m["due_overs"]
                balls = due if i["wickets"] == 10 else i["legal_balls"]
                runs = i["runs"]
                other = next(x for x in m["teams"] if x != i["team"])
                rows[i["team"]].update(rf=runs, bf=balls)
                rows[other].update(ra=runs, bb=balls)
    most = max((r["played"] for r in rows.values()), default=0)
    table = []
    for t, r in rows.items():
        # Matches washed out before a ball was bowled are not in the data. Each gave both sides a point.
        washed = most - r["played"] if finished else 0
        rate = (6 * r["rf"] / r["bf"] if r["bf"] else 0) - (6 * r["ra"] / r["bb"] if r["bb"] else 0)
        table.append([t, r["played"] + washed, r["won"], r["lost"], r["none"] + washed, 2 * r["won"] + r["none"] + washed, round(rate, 3)])
    return sorted(table, key=lambda r: (-r[5], -r[6]))


def seasons(matches, stats):
    champs = {s["season"]: s["champion"] for s in stats["seasons"]}
    return {str(y): {
        "table": points_table(matches, y, champs[y] is not None),
        "rain": any(m["season"] == y and m["rain_rule"] for m in matches),
    } for y in champs}


def league(matches):
    """Season -> what the playoff race page needs: every league match in order, and each side's washed-out matches."""
    out, each = {}, 14
    champs = {m["season"] for m in matches if m["stage"] == "Final" and m["winner"]}
    for season in sorted({m["season"] for m in matches}):
        games = [m for m in matches if m["season"] == season and not m["stage"]
                 and (m["date"], frozenset(m["teams"])) not in REPLAYED]
        teams = sorted({t for m in games for t in m["teams"]})
        played = Counter(t for m in games for t in m["teams"])
        most = max(played.values(), default=0)
        over = season in champs or any(m["season"] == season and m["stage"] for m in matches)
        # While a season is being played, assume as many matches each as the season before.
        each = most if over else max(each, most)
        rows = []
        for m in games:
            line = [teams.index(t) for t in m["teams"]]
            runs = [0, 0, 0, 0]
            if m["winner"] and len(m["innings"]) == 2:
                for i in m["innings"]:
                    k = 2 * m["teams"].index(i["team"])
                    runs[k:k + 2] = i["runs"], 6 * m["due_overs"] if i["wickets"] == 10 else i["legal_balls"]
            rows.append([m["id"], m["date"], *line, teams.index(m["winner"]) if m["winner"] else None, *runs])
        knockout = {t for m in matches if m["season"] == season and m["stage"] for t in m["teams"]}
        out[str(season)] = {"teams": teams, "each": each, "over": over, "games": rows,
                            "washed": [each - played[t] if over else 0 for t in teams],
                            "through": [t in knockout for t in teams]}
    return out


def tracks(matches):
    """Every ball of every full match, to look up what happened from any position in the past."""
    return [[m["id"], *(track_text(i["track"]) for i in m["innings"])] for m in matches if full_match(m)]


def match_ref(m):
    return [m["id"], m["season"], m["date"]]


def grounds(matches):
    names = latest_names(matches)
    out = {}
    for venue in sorted({m["venue"] for m in matches}):
        ms = [m for m in matches if m["venue"] == venue]
        firsts = [m["innings"][0]["runs"] for m in ms if full_match(m)]
        decided = [m for m in ms if m["winner"]]
        runs, wickets, home = Counter(), Counter(), Counter()
        totals = []
        for m in ms:
            home.update(m["teams"])
            for i in m["innings"]:
                other = next(t for t in m["teams"] if t != i["team"])
                totals.append((i["runs"], i, other, m))
                for p, b in i["batting"].items():
                    runs[p] += b["runs"]
                for p, b in i["bowling"].items():
                    wickets[p] += b["wickets"]
        done = [x for x in totals if x[1]["wickets"] == 10 or x[1]["legal_balls"] == 120]
        show = lambda x: [f"{total(x[1])}", x[1]["team"], x[2], *match_ref(x[3])]  # noqa: E731
        by_season = defaultdict(list)
        for m in ms:
            if full_match(m):
                by_season[m["season"]].append(m["innings"][0]["runs"])
        out[venue] = {
            "city": next((m["city"] for m in reversed(ms) if m["city"]), None), "matches": len(ms),
            "first": ms[0]["season"], "last": ms[-1]["season"],
            "average_first": round(sum(firsts) / len(firsts)) if firsts else None,
            "bat_first_wins": sum(m["winner"] == batting_first(m) for m in decided), "decided": len(decided),
            "highest": show(max(totals, key=lambda x: x[0])) if totals else None,
            "lowest": show(min(done, key=lambda x: x[0])) if done else None,
            "top_runs": [[names.get(p, p), n] for p, n in runs.most_common(5)],
            "top_wickets": [[names.get(p, p), n] for p, n in wickets.most_common(5) if n],
            "most_games": home.most_common(3),
            "seasons": [[y, round(sum(v) / len(v)), len(v)] for y, v in sorted(by_season.items())]}
    return dict(sorted(out.items(), key=lambda kv: -kv[1]["matches"]))


def records(matches):
    names = latest_names(matches)
    bat, bowl, tot, games = [], [], [], []
    for m in matches:
        for i in m["innings"]:
            other = next(t for t in m["teams"] if t != i["team"])
            ref = match_ref(m)
            for p, b in i["batting"].items():
                bat.append((b, names.get(p, p), i["team"], other, ref))
            for p, b in i["bowling"].items():
                bowl.append((b, names.get(p, p), other, i["team"], ref))
            tot.append((i, other, ref))
        games.append(m)

    def top(rows, key, value, n=10, keep=lambda r: True):
        return [[value(r), *r[1:-1], *r[-1]] for r in sorted(filter(keep, rows), key=key)[:n]]

    not_out = lambda b: f"{b['runs']}{'' if b['out'] else '*'}"  # noqa: E731
    finished = [t for t in tot if t[0]["wickets"] == 10 or t[0]["legal_balls"] == 120]
    won = [m for m in games if m["winner"] and not m["rain_rule"]]
    loser = lambda m: next(t for t in m["teams"] if t != m["winner"])  # noqa: E731
    size = lambda m: int(m["margin"].split()[1]) if m["margin"].startswith("by") else 0  # noqa: E731
    by_runs = [m for m in won if "run" in m["margin"] and "by" in m["margin"]]
    left = lambda m: 120 - m["innings"][1]["legal_balls"]  # noqa: E731
    chased = [m for m in won if "wicket" in m["margin"] and full_match(m)]
    game = lambda text, m: [text, m["winner"], loser(m), *match_ref(m)]  # noqa: E731
    return {
        "batting": {
            "Fastest fifties": top(bat, lambda r: (r[0]["fifty"], -r[0]["runs"]), lambda r: f"{r[0]['fifty']} balls", keep=lambda r: r[0]["fifty"]),
            "Fastest hundreds": top(bat, lambda r: (r[0]["hundred"], -r[0]["runs"]), lambda r: f"{r[0]['hundred']} balls", keep=lambda r: r[0]["hundred"]),
            "Highest scores": top(bat, lambda r: (-r[0]["runs"], r[0]["balls"]), lambda r: not_out(r[0])),
            "Most sixes in an innings": top(bat, lambda r: (-r[0]["sixes"], r[0]["balls"]), lambda r: f"{r[0]['sixes']} sixes"),
        },
        "bowling": {
            "Best bowling": top(bowl, lambda r: (-r[0]["wickets"], r[0]["runs"]), lambda r: f"{r[0]['wickets']}/{r[0]['runs']}"),
            "Most dot balls in a match": top(bowl, lambda r: (-r[0]["dots"], r[0]["runs"]), lambda r: f"{r[0]['dots']} dots"),
            "Most expensive": top(bowl, lambda r: (-r[0]["runs"], r[0]["balls"]), lambda r: f"{r[0]['runs']} runs"),
        },
        "team": {
            "Highest totals": [[total(i), i["team"], o, *ref] for i, o, ref in sorted(tot, key=lambda t: -t[0]["runs"])[:10]],
            "Lowest totals": [[total(i), i["team"], o, *ref] for i, o, ref in sorted(finished, key=lambda t: t[0]["runs"])[:10]],
            "Biggest wins by runs": [game(f"{size(m)} runs", m) for m in sorted(by_runs, key=lambda m: -size(m))[:10]],
            "Highest successful chases": [game(total(m["innings"][1]), m) for m in sorted(chased, key=lambda m: -m["innings"][1]["runs"])[:10]],
        },
        "close": {
            "Won by one run": [game("1 run", m) for m in reversed(by_runs) if size(m) == 1],
            "Won off the last ball": [game(total(m["innings"][1]), m) for m in reversed(chased) if left(m) == 0],
            "Won in a super over": [game("Super over", m) for m in reversed(games) if m["tied"] and m["winner"]],
        },
    }


def duels(matches):
    """batter -> bowler -> runs, balls, outs, fours, sixes, dots, for every pair who have met."""
    names = latest_names(matches)
    out = defaultdict(lambda: defaultdict(lambda: [0] * 6))
    for m in matches:
        for i in m["innings"]:
            for (bat, bowl), n in i["pairs"].items():
                row = out[names.get(bat, bat)][names.get(bowl, bowl)]
                for k in range(6):
                    row[k] += n[k]
    return out
