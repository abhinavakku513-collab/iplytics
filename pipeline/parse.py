"""Reads Cricsheet's IPL zip (one JSON file per match) into plain match records."""

import json
import zipfile
from collections import Counter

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
        "margin": margin(outcome),
        "best_player": (info.get("player_of_match") or [None])[0],
        "best_player_id": ids.get((info.get("player_of_match") or [None])[0]),
        "squads": {team_name(t): [(ids.get(p, p), p) for p in ps] for t, ps in info.get("players", {}).items()},
        "city": info.get("city"),
        "rain_rule": outcome.get("method") == "D/L",
        "tied": outcome.get("result") == "tie",
        "innings": [],
    }
    for innings in raw.get("innings", []):
        # Super overs decide the winner but do not count in anyone's career figures.
        if not innings.get("super_over"):
            match["innings"].append(parse_innings(innings, ids))
    # Overs each side was due to get: 20, or fewer if rain cut the match short.
    targets = [i.get("target", {}).get("overs") for i in raw.get("innings", []) if i.get("target")]
    match["due_overs"] = int(targets[0]) if targets and targets[0] else 20
    return match


def margin(outcome):
    by = outcome.get("by", {})
    if "runs" in by:
        text = f"by {by['runs']} run{'s' * (by['runs'] != 1)}"
    elif "wickets" in by:
        text = f"by {by['wickets']} wicket{'s' * (by['wickets'] != 1)}"
    elif outcome.get("eliminator"):
        text = "in a super over"
    else:
        text = ""
    return text + (" (rain rule)" if outcome.get("method") == "D/L" else "")


def parse_innings(innings, ids):
    out = {
        "team": team_name(innings["team"]),
        "runs": 0, "wickets": 0, "deliveries": 0, "fours": 0, "sixes": 0,
        "phase": {"powerplay": [0, 0], "middle": [0, 0], "death": [0, 0]},  # runs, legal balls
        "batting": {}, "bowling": {}, "legal_balls": 0,
        "extras": 0,
        "people": {},  # fielders, who may be substitutes
        "track": [],  # one entry per ball: runs, whether it was a legal ball, wickets
        "falls": [],  # wicket number, score, over and ball, player out
        "pairs": {},  # (batter, bowler): runs, balls, outs, fours, sixes, dots
        "fielding": [],  # (player, "catches" | "stumpings")
        # One entry per ball: the over, then batter, bowler, partner, runs off the bat, runs charged to the bowler,
        # whether it was faced, whether it was a boundary, and who was out: (player, how, bowler's wicket).
        "balls": [],
    }

    def batter(name):
        return out["batting"].setdefault(ids.get(name, name), {
            "name": name, "runs": 0, "balls": 0, "fours": 0, "sixes": 0, "out": False, "how_out": None, "dots": 0,
            "bowler": None, "fielder": None, "fifty": None, "hundred": None,
            "phase": [[0, 0], [0, 0], [0, 0]]})

    def bowler(name):
        return out["bowling"].setdefault(ids.get(name, name), {
            "name": name, "runs": 0, "balls": 0, "wickets": 0, "maidens": 0, "dots": 0, "phase": [[0, 0, 0], [0, 0, 0], [0, 0, 0]]})

    for over in innings.get("overs", []):
        n = over["over"]
        part = 0 if n < 6 else 1 if n < 15 else 2
        phase = out["phase"][("powerplay", "middle", "death")[part]]
        charged = Counter()
        legal_by = Counter()
        for ball in over["deliveries"]:
            runs, extras = ball["runs"], ball.get("extras", {})
            bat, bowl = batter(ball["batter"]), bowler(ball["bowler"])
            batter(ball["non_striker"])
            legal = "wides" not in extras and "noballs" not in extras

            out["runs"] += runs["total"]
            out["extras"] += runs["extras"]
            faced = "wides" not in extras
            pair = out["pairs"].setdefault((ids.get(ball["batter"], ball["batter"]), ids.get(ball["bowler"], ball["bowler"])), [0] * 6)
            pair[0] += runs["batter"]
            pair[1] += faced
            pair[5] += faced and runs["batter"] == 0
            bat["dots"] += faced and runs["batter"] == 0
            wickets_before = out["wickets"]
            gone_now = []
            out["deliveries"] += 1
            phase[0] += runs["total"]
            phase[1] += legal
            out["legal_balls"] += legal
            bat["phase"][part][0] += runs["batter"]
            bat["phase"][part][1] += "wides" not in extras

            bat["runs"] += runs["batter"]
            bat["balls"] += "wides" not in extras
            if not runs.get("non_boundary"):
                for hit, key in ((4, "fours"), (6, "sixes")):
                    if runs["batter"] == hit:
                        bat[key] += 1
                        out[key] += 1
                        pair[3 if hit == 4 else 4] += 1
            for mark, key in ((50, "fifty"), (100, "hundred")):
                if bat[key] is None and bat["runs"] >= mark:
                    bat[key] = bat["balls"]

            bowl["runs"] += runs["batter"] + extras.get("wides", 0) + extras.get("noballs", 0)
            bowl["balls"] += legal
            cost = runs["batter"] + extras.get("wides", 0) + extras.get("noballs", 0)
            charged[ball["bowler"]] += cost
            legal_by[ball["bowler"]] += legal
            bowl["dots"] += legal and cost == 0
            spell = bowl["phase"][part]
            spell[0] += runs["batter"] + extras.get("wides", 0) + extras.get("noballs", 0)
            spell[1] += legal

            for wicket in ball.get("wickets", []):
                if wicket["kind"] in NOT_OUT:
                    continue
                gone = batter(wicket["player_out"])
                gone["out"], gone["how_out"] = True, wicket["kind"]
                out["wickets"] += 1
                credited = wicket["kind"] not in NOT_BOWLERS_WICKET
                gone_now.append((ids.get(wicket["player_out"], wicket["player_out"]), wicket["kind"], credited))
                bowl["wickets"] += credited
                fielders = [ids.get(f["name"], f["name"]) for f in wicket.get("fielders", []) if "name" in f]
                gone["bowler"] = ids.get(ball["bowler"], ball["bowler"]) if credited else None
                gone["fielder"] = fielders[0] if fielders else None
                for f in wicket.get("fielders", []):
                    if "name" in f:
                        out["people"][ids.get(f["name"], f["name"])] = f["name"]
                if credited and wicket["player_out"] == ball["batter"]:
                    pair[2] += 1
                out["falls"].append((out["wickets"], out["runs"], out["legal_balls"], ids.get(wicket["player_out"], wicket["player_out"])))
                spell[2] += credited
                if wicket["kind"] == "caught and bowled":
                    out["fielding"].append((ids.get(ball["bowler"], ball["bowler"]), "catches"))
                elif wicket["kind"] in ("caught", "stumped"):
                    what = "catches" if wicket["kind"] == "caught" else "stumpings"
                    out["fielding"] += [(ids.get(f["name"], f["name"]), what) for f in wicket.get("fielders", []) if "name" in f]
            out["track"].append((runs["total"], legal, out["wickets"] - wickets_before))
            out["balls"].append((n, (*(ids.get(ball[k], ball[k]) for k in ("batter", "bowler", "non_striker")), runs["batter"], cost, faced,
                                     runs["batter"] in (4, 6) and not runs.get("non_boundary"), gone_now)))
        for name, balls in legal_by.items():
            if balls == 6 and len(legal_by) == 1 and not charged[name]:
                bowler(name)["maidens"] += 1
    return out
