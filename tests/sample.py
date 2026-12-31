"""Makes small made-up matches in Cricsheet's format."""

import json
import random
import zipfile

TEAMS = ["Mumbai Indians", "Chennai Super Kings", "Delhi Daredevils", "Kings XI Punjab",
         "Royal Challengers Bangalore", "Kolkata Knight Riders", "Rajasthan Royals", "Deccan Chargers"]


def ball(batter, bowler, runs=0, non_striker="Z", **more):
    extras = more.get("extras", {})
    b = {"batter": batter, "bowler": bowler, "non_striker": non_striker,
         "runs": {"batter": runs, "extras": sum(extras.values()), "total": runs + sum(extras.values())}}
    b.update(more)
    return b


def match(teams=("A", "B"), date="2008-04-18", winner="A", innings=(), stage=None, toss=("A", "bat"), **info):
    event = {"name": "Indian Premier League"} | ({"stage": stage} if stage else {"match_number": 1})
    base = {"dates": [date], "teams": list(teams), "venue": "Wankhede Stadium, Mumbai", "event": event,
            "toss": {"winner": toss[0], "decision": toss[1]}, "outcome": {"winner": winner} if winner else {"result": "no result"},
            "players": {t: [] for t in teams}, "registry": {"people": {}}}
    return {"info": base | info, "innings": list(innings)}


def season_zip(path, last=2010, last_matches=60, final=True, drop=0):
    """Full seasons of random but believable cricket."""
    rng = random.Random(1)
    with zipfile.ZipFile(path, "w") as z:
        n = 0
        for year in range(2008, last + 1):
            count = last_matches if year == last else 60
            for k in range(count):
                a, b = rng.sample(TEAMS, 2)
                squads = {t: [f"{t[:3]}{i}" for i in range(11)] for t in (a, b)}
                innings = []
                for bat, bowl in ((a, b), (b, a)):
                    order, overs = iter(squads[bat]), []
                    s, ns = next(order), next(order)
                    for o in range(20):
                        balls = []
                        for _ in range(6):
                            one = ball(s, squads[bowl][o % 5 + 6], rng.choice([0, 0, 1, 1, 1, 2, 4, 1, 0, 6, 1]), ns)
                            if rng.random() < 0.05:
                                one = ball(s, squads[bowl][o % 5 + 6], 0, ns, wickets=[{"kind": "bowled", "player_out": s}])
                                s = next(order, None)
                            balls.append(one)
                            if s is None:
                                break
                        overs.append({"over": o, "deliveries": balls})
                        if s is None:
                            break
                    innings.append({"team": bat, "overs": overs})
                n += 1
                if n <= drop:
                    continue
                is_final = final and k == count - 1 or (year != last and k == count - 1)
                raw = match((a, b), f"{year}-{4 + k // 28:02d}-{k % 28 + 1:02d}", rng.choice([a, b]), innings,
                            "Final" if is_final else None, (a, rng.choice(["bat", "field"])), players=squads,
                            venue=rng.choice(["Wankhede Stadium, Mumbai", "Eden Gardens, Kolkata", "Feroz Shah Kotla", "Sawai Mansingh Stadium, Jaipur"]))
                z.writestr(f"{n}.json", json.dumps(raw))
    return path
