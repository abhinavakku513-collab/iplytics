"""Stops bad data from reaching the site."""

import re


def problems(stats, players, model, old=None):
    """Reasons not to publish. An empty list means the data looks right."""
    bad = []
    meta = stats["meta"]
    for s in stats["seasons"]:
        year = s["season"]
        if not 200 <= s["avg_runs_per_match"] <= 450:
            bad.append(f"{year}: {s['avg_runs_per_match']} runs per match is not plausible")
        if not 5 <= s["wickets"] / s["matches"] <= 18:
            bad.append(f"{year}: {s['wickets'] / s['matches']:.1f} wickets per match is not plausible")
        if s["season"] != meta["last_season"]:
            if s["matches"] < 50:
                bad.append(f"{year}: only {s['matches']} matches in a finished season")
            if not s["champion"]:
                bad.append(f"{year}: no champion found")
    years = [s["season"] for s in stats["seasons"]]
    if years != list(range(2008, meta["last_season"] + 1)):
        bad.append(f"Seasons are missing: found {years}")

    wins = sum(t["wins"] for t in stats["teams"].values())
    no_result = sum(t["no_results"] for t in stats["teams"].values()) / 2
    if wins + no_result != meta["matches"]:
        bad.append(f"Wins ({wins}) and no-results ({no_result:g}) do not add up to {meta['matches']} matches")

    runs_col = players["bat_columns"].index("runs")
    for s in stats["seasons"]:
        off_bat = sum(r[runs_col] for r in players["tables"][str(s["season"])]["batting"])
        if not 0.88 * s["runs"] <= off_bat <= s["runs"]:
            bad.append(f"{s['season']}: batters' runs ({off_bat}) do not fit the total ({s['runs']})")

    total = sum(t["champion_probability"] for t in model["title_chances"])
    if abs(total - 100) > 1:
        bad.append(f"Title chances add up to {total:.1f}%")

    if old:
        before = {s["season"]: s for s in old["seasons"]}
        now = {s["season"]: s for s in stats["seasons"]}
        for year, s in before.items():
            if year not in now or now[year]["matches"] < s["matches"]:
                bad.append(f"{year}: matches went missing since the last update")
        for name in set(old["teams"]) - set(stats["teams"]):
            bad.append(f"{name} disappeared since the last update")
    return bad


def new_team_notes(stats, old):
    """A renamed team looks like a new one, so say when a name is seen for the first time."""
    if not old:
        return []
    return [f"New team name: {t}. If an old team was renamed, add it to pipeline/names.py."
            for t in stats["teams"] if t not in old["teams"] and re.search(r"\w", t)]
