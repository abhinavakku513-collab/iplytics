"""The match list, player pages and team pages."""

from collections import Counter, defaultdict

from .stats import latest_names

MATCH_COLUMNS = ["id", "date", "season", "stage", "team1", "team2", "winner", "margin", "venue", "best_player", "score1", "score2"]


def score_text(innings):
    wickets = "" if innings["wickets"] == 10 else f"/{innings['wickets']}"
    overs, balls = divmod(innings["legal_balls"], 6)
    return f"{innings['runs']}{wickets} ({overs}{f'.{balls}' if balls else ''})"


def match_list(matches):
    """Teams and grounds are stored as positions in a list, to keep the file small."""
    names = latest_names(matches)
    teams = sorted({t for m in matches for t in m["teams"]})
    venues = sorted({m["venue"] for m in matches})
    rows = []
    for m in matches:
        order = [i["team"] for i in m["innings"]][:2]
        order += [t for t in m["teams"] if t not in order]
        scores = {i["team"]: score_text(i) for i in m["innings"][:2]}
        rows.append([
            m["id"], m["date"], m["season"], m["stage"], teams.index(order[0]), teams.index(order[1]),
            teams.index(m["winner"]) if m["winner"] else None, m["margin"], venues.index(m["venue"]),
            names.get(m["best_player_id"], m["best_player"]), scores.get(order[0], ""), scores.get(order[1], "")])
    return {"columns": MATCH_COLUMNS, "teams": teams, "venues": venues, "rows": rows}


def profiles(matches):
    names = latest_names(matches)
    out = defaultdict(lambda: {
        "awards": 0, "catches": 0, "stumpings": 0, "seasons": {}, "out": Counter(), "against": defaultdict(lambda: [0] * 6),
        "bat_phase": [[0, 0] for _ in range(3)], "bowl_phase": [[0, 0, 0] for _ in range(3)], "innings": [], "spells": []})
    for m in matches:
        opponent = {m["teams"][0]: m["teams"][1], m["teams"][1]: m["teams"][0]}
        if m["best_player_id"] or m["best_player"]:
            out[m["best_player_id"] or m["best_player"]]["awards"] += 1
        for team, squad in m["squads"].items():
            for pid, _ in squad:
                # season -> team, matches, runs, wickets
                row = out[pid]["seasons"].setdefault(m["season"], [team, 0, 0, 0])
                row[0] = team
                row[1] += 1
        for inn in m["innings"]:
            bowling_team = opponent[inn["team"]]
            for pid, b in inn["batting"].items():
                p = out[pid]
                p["seasons"].setdefault(m["season"], [inn["team"], 0, 0, 0])[2] += b["runs"]
                a = p["against"][bowling_team]
                a[0] += b["runs"]
                a[1] += b["balls"]
                a[2] += b["out"]
                if b["how_out"]:
                    p["out"][b["how_out"]] += 1
                for total, part in zip(p["bat_phase"], b["phase"]):
                    total[0] += part[0]
                    total[1] += part[1]
                p["innings"].append((b["runs"], -b["balls"], not b["out"], m["date"], bowling_team))
            for pid, b in inn["bowling"].items():
                p = out[pid]
                p["seasons"].setdefault(m["season"], [bowling_team, 0, 0, 0])[3] += b["wickets"]
                a = p["against"][inn["team"]]
                a[3] += b["wickets"]
                a[4] += b["balls"]
                a[5] += b["runs"]
                for total, part in zip(p["bowl_phase"], b["phase"]):
                    for i in range(3):
                        total[i] += part[i]
                p["spells"].append((b["wickets"], -b["runs"], m["date"], inn["team"]))
            for pid, what in inn["fielding"]:
                out[pid][what] += 1
    done = {}
    for pid, p in out.items():
        if not p["seasons"]:
            continue  # a substitute fielder who never played a match
        best = sorted(p.pop("innings"), reverse=True)[:5]
        spells = sorted(p.pop("spells"), reverse=True)[:5]
        done[names.get(pid, pid)] = {
            **p, "out": dict(p["out"].most_common()),
            "seasons": [[y, *row] for y, row in sorted(p["seasons"].items())],
            "against": sorted(([t, *a] for t, a in p["against"].items()), key=lambda a: -(a[1] + 25 * a[4])),
            "best_innings": [[d, t, f"{r}{'*' * no}", -b] for r, b, no, d, t in best if r],
            "best_spells": [[d, t, f"{w}/{-r}"] for w, r, d, t in spells if w]}
    return done


def team_details(matches):
    names = latest_names(matches)
    runs, wickets = defaultdict(Counter), defaultdict(Counter)
    totals, wins = defaultdict(list), defaultdict(list)
    for m in matches:
        opponent = {m["teams"][0]: m["teams"][1], m["teams"][1]: m["teams"][0]}
        for i in m["innings"]:
            t, other = i["team"], opponent[i["team"]]
            for pid, b in i["batting"].items():
                runs[t][pid] += b["runs"]
            for pid, b in i["bowling"].items():
                wickets[other][pid] += b["wickets"]
            if i["wickets"] == 10 or i["legal_balls"] == 120 or m["winner"] == t:
                totals[t].append((i["runs"], score_text(i), other, m["date"], i["wickets"] == 10 or i["legal_balls"] == 120))
        if m["winner"] and m["margin"].startswith("by") and "run" in m["margin"]:
            wins[m["winner"]].append((int(m["margin"].split()[1]), opponent[m["winner"]], m["date"])) if "wicket" not in m["margin"] else None
    out = {}
    for t in {t for m in matches for t in m["teams"]}:
        full = [x for x in totals[t] if x[4]]
        high, low = max(totals[t], default=None), min(full, default=None)
        out[t] = {
            "top_runs": [[names.get(p, p), n] for p, n in runs[t].most_common(5)],
            "top_wickets": [[names.get(p, p), n] for p, n in wickets[t].most_common(5)],
            "highest": high and list(high[1:4]), "lowest": low and list(low[1:4]),
            "biggest_win": list(max(wins[t])) if wins[t] else None}
    return dict(sorted(out.items()))
