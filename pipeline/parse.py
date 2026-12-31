"""Reads Cricsheet's IPL zip (one JSON file per match) into plain match records."""

import json
import zipfile

from .names import team_name, venue_name

NOT_BOWLERS_WICKET = {
    "run out", "retired hurt", "retired out", "retired not out",
    "obstructing the field", "timed out", "handled the ball", "hit the ball twice",
}
NOT_OUT = {"retired hurt", "retired not out"}


def read_zip(path):
    """All matches, oldest first."""
    matches = []
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if name.endswith(".json"):
                matches.append(parse_match(json.loads(z.read(name)), name[:-5]))
    return sorted(matches, key=lambda m: (m["date"], m["number"], m["id"]))


def parse_match(raw, match_id):
    info = raw["info"]
    ids = info.get("registry", {}).get("people", {})
    outcome = info.get("outcome", {})
    winner = outcome.get("winner") or outcome.get("eliminator") or outcome.get("bowl_out")
    event = info.get("event", {})
    date = str(info["dates"][0])
    match = {
        "id": match_id,
        "date": date,
        "last_date": str(info["dates"][-1]),
        "season": int(date[:4]),
        "number": event.get("match_number", 999),
        "stage": event.get("stage"),
        "teams": [team_name(t) for t in info["teams"]],
        "venue": venue_name(info.get("venue", "Unknown")),
        "toss_winner": team_name(info["toss"]["winner"]),
        "toss_decision": info["toss"]["decision"],
        "winner": team_name(winner) if winner else None,
        "squads": {team_name(t): [(ids.get(p, p), p) for p in ps] for t, ps in info.get("players", {}).items()},
        "innings": [],
    }
    for innings in raw.get("innings", []):
        # Super overs decide the winner but do not count in anyone's career figures.
        if not innings.get("super_over"):
            match["innings"].append(parse_innings(innings, ids))
    return match


def parse_innings(innings, ids):
    out = {
        "team": team_name(innings["team"]),
        "runs": 0, "wickets": 0, "deliveries": 0, "fours": 0, "sixes": 0,
        "phase": {"powerplay": [0, 0], "middle": [0, 0], "death": [0, 0]},  # runs, legal balls
        "batting": {}, "bowling": {},
    }

    def batter(name):
        return out["batting"].setdefault(ids.get(name, name), {
            "name": name, "runs": 0, "balls": 0, "fours": 0, "sixes": 0, "out": False})

    def bowler(name):
        return out["bowling"].setdefault(ids.get(name, name), {
            "name": name, "runs": 0, "balls": 0, "wickets": 0})

    for over in innings.get("overs", []):
        n = over["over"]
        phase = out["phase"]["powerplay" if n < 6 else "middle" if n < 15 else "death"]
        for ball in over["deliveries"]:
            runs, extras = ball["runs"], ball.get("extras", {})
            bat, bowl = batter(ball["batter"]), bowler(ball["bowler"])
            batter(ball["non_striker"])
            legal = "wides" not in extras and "noballs" not in extras

            out["runs"] += runs["total"]
            out["deliveries"] += 1
            phase[0] += runs["total"]
            phase[1] += legal

            bat["runs"] += runs["batter"]
            bat["balls"] += "wides" not in extras
            if not runs.get("non_boundary"):
                for hit, key in ((4, "fours"), (6, "sixes")):
                    if runs["batter"] == hit:
                        bat[key] += 1
                        out[key] += 1

            bowl["runs"] += runs["batter"] + extras.get("wides", 0) + extras.get("noballs", 0)
            bowl["balls"] += legal

            for wicket in ball.get("wickets", []):
                if wicket["kind"] in NOT_OUT:
                    continue
                batter(wicket["player_out"])["out"] = True
                out["wickets"] += 1
                bowl["wickets"] += wicket["kind"] not in NOT_BOWLERS_WICKET
    return out
