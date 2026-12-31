"""Turns match records into the numbers the site shows."""

from collections import Counter, defaultdict

BAT_COLUMNS = ["name", "team", "matches", "innings", "runs", "balls", "average", "strike_rate",
               "highest", "hundreds", "fifties", "fours", "sixes"]
BOWL_COLUMNS = ["name", "team", "matches", "innings", "wickets", "balls", "runs_conceded", "economy",
                "average", "strike_rate", "best_figures", "five_wickets"]


def pct(part, whole):
    return round(100 * part / whole, 2) if whole else 0


def ratio(a, b):
    return round(a / b, 2) if b else None


def final_of(matches, season):
    return next((m for m in matches if m["season"] == season and m["stage"] == "Final"), None)


def champions(matches):
    """Season -> winner, for seasons whose final has a result."""
    found = {}
    for season in sorted({m["season"] for m in matches}):
        final = final_of(matches, season)
        if final and final["winner"]:
            found[season] = final["winner"]
    return found


def batting_first(match):
    if match["toss_decision"] == "bat":
        return match["toss_winner"]
    return next(t for t in match["teams"] if t != match["toss_winner"])


# Players ----------------------------------------------------------------

def player_tables(matches):
    """Career and season tables: {'all': {...}, 2008: {...}, ...}, players keyed by Cricsheet ID."""
    names = latest_names(matches)
    tables = {}
    for key in ["all", *sorted({m["season"] for m in matches})]:
        chosen = matches if key == "all" else [m for m in matches if m["season"] == key]
        tables[key] = one_table(chosen, names)
    return tables


def latest_names(matches):
    names, last_team = {}, {}
    for m in matches:
        for team, squad in m["squads"].items():
            for pid, name in squad:
                names[pid], last_team[pid] = name, team
    # Two different people with one name get their team added.
    counts = Counter(names.values())
    return {pid: f"{n} ({last_team[pid]})" if counts[n] > 1 else n for pid, n in names.items()}


def one_table(matches, names):
    played, team = Counter(), {}
    bat, bowl = defaultdict(Counter), defaultdict(Counter)
    highest, best = {}, {}
    for m in matches:
        for t, squad in m["squads"].items():
            for pid, _ in squad:
                played[pid] += 1
                team[pid] = t
        for inn in m["innings"]:
            for pid, b in inn["batting"].items():
                c = bat[pid]
                c.update(innings=1, runs=b["runs"], balls=b["balls"], fours=b["fours"], sixes=b["sixes"], outs=int(b["out"]),
                         hundreds=int(b["runs"] >= 100), fifties=int(50 <= b["runs"] < 100))
                highest[pid] = max(highest.get(pid, (-1, 0)), (b["runs"], int(not b["out"])))
                names.setdefault(pid, b["name"])
            for pid, b in inn["bowling"].items():
                bowl[pid].update(innings=1, runs=b["runs"], balls=b["balls"], wickets=b["wickets"], fives=int(b["wickets"] >= 5))
                best[pid] = max(best.get(pid, (-1, 0)), (b["wickets"], -b["runs"]))
                names.setdefault(pid, b["name"])

    batting = [[
        names[p], team.get(p, ""), played[p], c["innings"], c["runs"], c["balls"], ratio(c["runs"], c["outs"]),
        ratio(100 * c["runs"], c["balls"]) or 0, f"{highest[p][0]}{'*' if highest[p][1] else ''}",
        c["hundreds"], c["fifties"], c["fours"], c["sixes"]] for p, c in bat.items()]
    bowling = [[
        names[p], team.get(p, ""), played[p], c["innings"], c["wickets"], c["balls"], c["runs"],
        ratio(6 * c["runs"], c["balls"]) or 0, ratio(c["runs"], c["wickets"]), ratio(c["balls"], c["wickets"]),
        f"{best[p][0]}/{-best[p][1]}", c["fives"]] for p, c in bowl.items()]
    batting.sort(key=lambda r: (-r[4], r[5], r[0]))
    bowling.sort(key=lambda r: (-r[4], r[6], r[0]))
    return {"batting": batting, "bowling": bowling}


# Teams, seasons, grounds ------------------------------------------------

def team_table(matches):
    champs = champions(matches)
    latest = max(m["season"] for m in matches)
    teams = {}
    for m in matches:
        first = batting_first(m)
        for t in m["teams"]:
            s = teams.setdefault(t, {"name": t, "total_matches": 0, "wins": 0, "no_results": 0, "toss_wins": 0,
                                     "toss_match_wins": 0, "bat_first_wins": 0, "field_first_wins": 0,
                                     "season_wins": {}})
            season = str(m["season"])
            s["season_wins"].setdefault(season, 0)
            s["total_matches"] += 1
            s["no_results"] += m["winner"] is None
            s["toss_wins"] += m["toss_winner"] == t
            if m["winner"] == t:
                s["wins"] += 1
                s["season_wins"][season] += 1
                s["toss_match_wins"] += m["toss_winner"] == t
                s["bat_first_wins" if first == t else "field_first_wins"] += 1
    for t, s in teams.items():
        tosses_decided = sum(1 for m in matches if m["toss_winner"] == t and m["winner"])
        s["win_percentage"] = pct(s["wins"], s["total_matches"] - s["no_results"])
        s["toss_win_rate"] = pct(s["toss_wins"], s["total_matches"])
        s["toss_match_win_rate"] = pct(s["toss_match_wins"], tosses_decided)
        s["titles"] = [y for y, c in champs.items() if c == t]
        s["active"] = str(latest) in s["season_wins"]
    return dict(sorted(teams.items(), key=lambda kv: (not kv[1]["active"], -kv[1]["wins"])))


def season_table(matches, players):
    champs = champions(matches)
    rows = []
    for season in sorted({m["season"] for m in matches}):
        ms = [m for m in matches if m["season"] == season]
        inns = [i for m in ms for i in m["innings"]]
        runs = sum(i["runs"] for i in inns)
        bat, bowl = players[season]["batting"][0], players[season]["bowling"][0]
        rows.append({
            "season": season, "matches": len(ms), "teams": len({t for m in ms for t in m["teams"]}), "runs": runs,
            "wickets": sum(i["wickets"] for i in inns), "sixes": sum(i["sixes"] for i in inns),
            "fours": sum(i["fours"] for i in inns), "avg_runs_per_match": round(runs / len(ms), 1),
            "champion": champs.get(season),
            "top_batsman": {"name": bat[0], "runs": bat[4]}, "top_bowler": {"name": bowl[0], "wickets": bowl[4]},
        })
    return rows


def head_to_head(matches):
    table = {}
    for m in matches:
        a, b = sorted(m["teams"])
        r = table.setdefault(f"{a}_vs_{b}", {"team1": a, "team2": b, "total_matches": 0, "team1_wins": 0, "team2_wins": 0})
        r["total_matches"] += 1
        r["team1_wins"] += m["winner"] == a
        r["team2_wins"] += m["winner"] == b
    return table


def venue_table(matches):
    out = {}
    for m in matches:
        v = out.setdefault(m["venue"], {"name": m["venue"], "matches": 0, "decided": 0, "bat_first_wins": 0, "last_season": 0})
        v["matches"] += 1
        v["last_season"] = m["season"]
        if m["winner"]:
            v["decided"] += 1
            v["bat_first_wins"] += m["winner"] == batting_first(m)
    return sorted(out.values(), key=lambda v: -v["matches"])


def facts(matches, teams, venues, players):
    """Figures behind the six cards on the dashboard."""
    decided = [m for m in matches if m["winner"]]
    phases = {k: [0, 0] for k in ("powerplay", "middle", "death")}
    for m in matches:
        for i in m["innings"]:
            for k, (r, b) in i["phase"].items():
                phases[k][0] += r
                phases[k][1] += b
    rate = {k: round(6 * r / b, 2) if b else 0 for k, (r, b) in phases.items()}
    by_wins = sorted(teams.values(), key=lambda t: -t["wins"])
    top_bat = players["all"]["batting"][0]
    return {
        "toss_win_match_pct": round(100 * sum(m["toss_winner"] == m["winner"] for m in decided) / len(decided), 1),
        "field_first_pct": round(100 * sum(m["toss_decision"] == "field" for m in matches) / len(matches), 1),
        "powerplay_rate": rate["powerplay"], "death_rate": rate["death"],
        "most_wins": [{"team": t["name"], "wins": t["wins"], "titles": len(t["titles"])} for t in by_wins[:2]],
        "top_venues": [{"name": v["name"], "matches": v["matches"]} for v in venues[:3]],
        "top_scorer": {"name": top_bat[0], "runs": top_bat[4], "matches": top_bat[2]},
    }


def build(matches):
    players = player_tables(matches)
    teams = team_table(matches)
    venues = venue_table(matches)
    champs = champions(matches)
    latest = matches[-1]["season"]
    stats = {
        "meta": {
            "matches": len(matches), "deliveries": sum(i["deliveries"] for m in matches for i in m["innings"]),
            "first_season": matches[0]["season"], "last_season": latest,
            "seasons": len({m["season"] for m in matches}), "last_match": max(m["last_date"] for m in matches),
            "season_complete": latest in champs, "players": len({p for m in matches for s in m["squads"].values() for p, _ in s}),
        },
        "teams": teams, "seasons": season_table(matches, players), "h2h": head_to_head(matches),
        "venues": venues, "facts": facts(matches, teams, venues, players),
    }
    tables = {"bat_columns": BAT_COLUMNS, "bowl_columns": BOWL_COLUMNS, "tables": {str(k): v for k, v in players.items()}}
    return stats, tables
