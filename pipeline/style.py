"""How players play: scoring by stage of the innings, partnerships and players with the closest style."""

from collections import Counter, defaultdict

import numpy as np

from .scorecards import match_ref
from .stats import latest_names

STAGE = lambda over: 0 if over < 6 else 1 if over < 15 else 2  # noqa: E731
ENOUGH = {"bat": 400, "bowl": 400}  # balls, before two players' styles are compared


def each_ball(matches):
    """Match, innings, legal balls before this one, stage, whether this one is legal, and the ball itself."""
    for m in matches:
        for inn in m["innings"]:
            legal = 0
            for (over, ball), (_, ok, _) in zip(inn["balls"], inn["track"]):
                yield m, inn, legal, STAGE(over), ok, ball
                legal += ok


def stages(matches):
    """Each player's figures in the three stages, next to what was usual in the same seasons."""
    usual = {k: defaultdict(lambda: [0, 0]) for k in ("bat", "bowl")}
    own = {k: defaultdict(lambda: [0, 0, 0]) for k in ("bat", "bowl")}
    for m, _, _, part, ok, (batter, bowler, _, runs, cost, faced, _, gone) in each_ball(matches):
        for kind, who, r, b in (("bat", batter, runs, faced), ("bowl", bowler, cost, ok)):
            for total in (usual[kind][m["season"], part], own[kind][who, m["season"], part]):
                total[0] += r
                total[1] += b
        for who, _, credited in gone:
            own["bat"][who, m["season"], part][2] += 1
            own["bowl"][bowler, m["season"], part][2] += credited
    out = {}
    for kind in ("bat", "bowl"):
        people = defaultdict(lambda: [[0, 0, 0, 0.0] for _ in range(3)])
        for (who, season, part), (r, b, w) in own[kind].items():
            row = people[who][part]
            total = usual[kind][season, part]
            row[0] += r
            row[1] += b
            row[2] += w
            row[3] += b * total[0] / total[1] if total[1] else 0  # runs a usual player makes from as many balls
        out[kind] = {who: [[r, b, w, round(e)] for r, b, w, e in rows] for who, rows in people.items()}
    return out


def stage_lists(matches, figures):
    """Rows for the page of specialists: players with at least 60 balls in one of the stages."""
    names, team, last = latest_names(matches), {}, {}
    for m in matches:
        for t, squad in m["squads"].items():
            for p, _ in squad:
                team[p], last[p] = t, m["season"]
    return {kind: sorted([names.get(p, p), team.get(p, ""), last.get(p, 0), *(x for part in rows for x in part)]
                         for p, rows in people.items() if max(r[1] for r in rows) >= 60) for kind, people in figures.items()}


# Partnerships ------------------------------------------------------------

def stands(matches):
    """Every partnership: the two batters, runs, balls, wicket, unbroken, team, opponent and match."""
    out = []
    for m in matches:
        for inn in m["innings"]:
            other = next(t for t in m["teams"] if t != inn["team"])
            pair, runs, balls, down = None, 0, 0, 0

            def close(broken):
                if pair:
                    out.append((pair, runs, balls, down + 1, not broken, inn["team"], other, m))

            for (_, (a, _, b, _, _, faced, _, _)), (total, _, wickets) in zip(inn["balls"], inn["track"]):
                now = tuple(sorted((a, b)))
                if now != pair:
                    close(False)
                    pair, runs, balls = now, 0, 0
                runs += total
                balls += faced
                if wickets:
                    close(True)
                    pair, runs, balls = None, 0, 0
                    down += wickets
            close(False)
    return out


def partnerships(matches):
    names = latest_names(matches)
    every = stands(matches)
    row = lambda s: [*(names.get(p, p) for p in s[0]), s[1], s[2], s[3], s[4], s[5], s[6], s[7]["venue"], *match_ref(s[7])]  # noqa: E731
    order = sorted(every, key=lambda s: (-s[1], s[2]))
    # The best ten overall and for every wicket, ground, season and team, so each filter on the page has an answer.
    count, keep = Counter(), []
    for s in order:
        keys = [("all",), ("wicket", s[3]), ("venue", s[7]["venue"]), ("season", s[7]["season"]), ("team", s[5])]
        if any(count[k] < 10 for k in keys):
            keep.append(s)
        count.update(keys)
    pairs = defaultdict(lambda: [0, 0, 0, 0, None])
    for s in every:
        p = pairs[s[0]]
        p[0] += s[1]
        p[1] += s[2]
        p[2] += 1
        if p[4] is None or s[1] > p[3]:
            p[3], p[4] = s[1], s[5]
    top = sorted(pairs.items(), key=lambda kv: (-kv[1][0], kv[1][1]))
    partners = defaultdict(list)
    for (a, b), (runs, balls, n, high, _) in top:
        for x, y in ((a, b), (b, a)):
            if len(partners[x]) < 5 and runs:
                partners[x].append([names.get(y, y), runs, balls, n, high])
    return {"columns": ["a", "b", "runs", "balls", "wicket", "unbroken", "team", "other", "venue", "id", "season", "date"],
            "rows": [row(s) for s in keep],
            "pairs": [[names.get(a, a), names.get(b, b), *v] for (a, b), v in top[:30]]}, {names.get(p, p): v for p, v in partners.items()}


# Players with a similar style ---------------------------------------------

TRAITS = {
    "bat": ["comes in", "powerplay share", "last-overs share", "scoring rate", "dot balls", "fours", "sixes", "balls per dismissal"],
    "bowl": ["powerplay share", "last-overs share", "runs conceded", "dot balls", "boundaries", "balls per wicket", "bowled and lbw", "stumpings"],
}


def styles(matches):
    """Kind -> player -> list of trait values, measured against the usual player in the same season and stage."""
    usual, own = {k: defaultdict(lambda: np.zeros(5)) for k in TRAITS}, {k: defaultdict(lambda: np.zeros(5)) for k in TRAITS}
    outs, arrivals, seen = {k: defaultdict(Counter) for k in TRAITS}, defaultdict(list), set()
    for m, inn, legal, part, _, (batter, bowler, _, runs, cost, faced, boundary, gone) in each_ball(matches):
        if (m["id"], inn["team"], batter) not in seen:
            seen.add((m["id"], inn["team"], batter))
            arrivals[batter].append(legal)
        for kind, who, r in (("bat", batter, runs), ("bowl", bowler, cost)):
            if kind == "bat" and not faced:
                continue
            four, six = boundary and runs == 4, boundary and runs == 6
            step = np.array([1, r, r == 0, four, six], float)
            usual[kind][m["season"], part] += step
            own[kind][who, m["season"], part] += step
        for who, how, credited in gone:
            outs["bat"][who][how] += 1
            if credited:
                outs["bowl"][bowler][how] += 1
    out = {}
    for kind in TRAITS:
        total, expected, share = defaultdict(lambda: np.zeros(5)), defaultdict(lambda: np.zeros(5)), defaultdict(lambda: np.zeros(3))
        for (who, season, part), x in own[kind].items():
            u = usual[kind][season, part]
            total[who] += x
            expected[who] += x[0] * u / u[0]
            share[who][part] += x[0]
        out[kind] = {}
        for who, x in total.items():
            n, e = x[0], expected[who]
            gone = sum(outs[kind][who].values())
            diff = (x - e) / n
            parts = share[who] / n
            life = np.log((n + 20) / (gone + 1))
            if kind == "bat":
                out[kind][who] = (n, [np.mean(arrivals[who]), parts[0], parts[2], diff[1], diff[2], diff[3], diff[4], life])
            else:
                hit = outs[kind][who]
                out[kind][who] = (n, [parts[0], parts[2], diff[1], diff[2], diff[3] + diff[4], life,
                                      (hit["bowled"] + hit["lbw"] + 2) / (gone + 5), (hit["stumped"] + .3) / (gone + 5)])
    return out


def distances(a, b):
    """How far apart every player in a is from every player in b, with each trait on the same scale."""
    middle, scale = b.mean(axis=0), b.std(axis=0) + 1e-9
    x, y = (a - middle) / scale, (b - middle) / scale
    return np.sqrt(((x[:, None] - y[None]) ** 2).mean(axis=2)), x, y


def similar(matches, count=5):
    """Kind -> player -> the closest others, each with the traits the two share."""
    names, out = latest_names(matches), {}
    for kind, people in styles(matches).items():
        ids = [p for p, (n, _) in people.items() if n >= ENOUGH[kind]]
        out[kind] = {}
        if len(ids) < 10:
            continue
        far, x, _ = distances(*[np.array([people[p][1] for p in ids])] * 2)
        np.fill_diagonal(far, np.inf)
        for i, p in enumerate(ids):
            rows = []
            for j in np.argsort(far[i])[:count]:
                # Traits where both stand out from the average in the same direction.
                both = np.minimum(np.abs(x[i]), np.abs(x[j])) * (np.sign(x[i]) == np.sign(x[j]))
                share = [[int(t), int(np.sign(x[i][t]))] for t in np.argsort(-both)[:2] if both[t] > 0.5]
                rows.append([names.get(ids[j], ids[j]), share])
            out[kind][names.get(p, p)] = rows
    return out


def recognised(matches):
    """A test: from half of a player's matches, does the method pick out the other half as the closest style?"""
    halves = [styles(matches[k::2]) for k in (0, 1)]
    out = {}
    for kind in TRAITS:
        ids = [p for p in halves[0][kind] if all(p in h[kind] and h[kind][p][0] >= ENOUGH[kind] // 2 for h in halves)]
        if len(ids) < 10:
            out[kind] = None
            continue
        a, b = (np.array([h[kind][p][1] for p in ids]) for h in halves)
        far, *_ = distances(a, b)
        place = (far < np.diag(far)[:, None]).sum(axis=1)
        out[kind] = {"players": len(ids), "first": round(100 * float((place == 0).mean())), "top_five": round(100 * float((place < 5).mean()))}
    return out
