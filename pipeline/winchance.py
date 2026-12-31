"""The chance of winning after every ball.

Two tables, learned from past first innings, say how many more runs a side usually makes from here and how much
that varies, for every number of balls left and wickets in hand. The score and those two numbers become one
figure: how far ahead or behind a side is, in units of the usual spread. A logistic curve turns it into a chance.
The curve may be steeper or flatter depending on how many balls are left.

RECENT, MIN_SPREAD and the shape of the curve were chosen on 2012-2021 and then tested once on 2022-2026. Ratings
of the batters and bowlers still to come and the usual score at the ground were tried too. They did not help.
"""

import math

import numpy as np
from scipy.optimize import minimize
from sklearn.linear_model import LogisticRegression

from .scorecards import full_match

RECENT = 120  # scoring keeps rising, so the usual score comes from the last 120 matches
START_LEVEL = 160.0
MIN_SPREAD = 2.0


def scoring_levels(matches):
    """Match ID -> average full first innings before that match. The last entry, 'now', is for the next match."""
    levels, seen = {}, []
    for m in matches:
        recent = seen[-RECENT:]
        # Ten matches' worth of the starting guess keeps early 2008 steady.
        levels[m["id"]] = round((sum(recent) + 10 * START_LEVEL) / (len(recent) + 10), 1)
        if full_match(m):
            seen.append(m["innings"][0]["runs"])
    recent = seen[-RECENT:]
    levels["now"] = round((sum(recent) + 10 * START_LEVEL) / (len(recent) + 10), 1)
    return levels


def states(innings):
    """(balls left, wickets in hand, runs so far) before the first ball and after every ball."""
    left, wickets, runs = 120, 10, 0
    yield left, wickets, runs
    for r, legal, w in innings["track"]:
        left = max(left - legal, 0)  # umpires have sometimes let an over run to seven balls
        wickets -= w
        runs += r
        yield left, wickets, runs


def learn_tables(matches, levels):
    x, y = [], []
    for m in matches:
        first = m["innings"][0]
        for left, wickets, runs in states(first):
            x.append((left, wickets))
            y.append((first["runs"] - runs) / levels[m["id"]])
    x, y = np.array(x), np.array(y)
    more = smooth_table(x, y)
    spread = np.sqrt(smooth_table(x, (y - more[x[:, 1] - 1, x[:, 0]]) ** 2))
    return np.round(more, 4), np.round(spread, 4)


def smooth_table(x, y):
    """Fits one rising curve per number of wickets in hand: limit * (1 - exp(-rate * balls / limit)).

    This is the shape behind the Duckworth-Lewis rain rule. More wickets in hand can only raise the curve,
    so moments that have hardly ever happened still get a sensible figure.
    """
    keep = x[:, 1] > 0
    key = (x[keep, 1] - 1) * 121 + x[keep, 0]
    count = np.bincount(key, minlength=1210).reshape(10, 121)
    mean = np.bincount(key, weights=y[keep], minlength=1210).reshape(10, 121) / np.maximum(count, 1)
    balls, scale = np.arange(121), mean[9, 120]

    def table(p):
        limit = np.cumsum(np.exp(p[:10]))[:, None] * scale
        rate = np.cumsum(np.exp(p[10:]))[:, None] * scale / 120
        return limit * (1 - np.exp(-rate * balls / limit))

    def miss(p):
        return float((count * (table(p) - mean) ** 2).sum() / count.sum() / scale ** 2)

    start = np.concatenate([np.full(10, np.log(0.2)), [np.log(0.7)], np.full(9, np.log(0.05))])
    return table(minimize(miss, start, method="L-BFGS-B", bounds=[(-12, 3)] * 20).x)


def ahead(tables, level, innings, left, wickets, runs, target=None):
    """How far ahead the batting side is, in units of the usual spread."""
    more, spread = ((t[wickets - 1][left] * level if wickets > 0 else 0.0) for t in tables)
    if innings == 1:
        chase = tables[1][9][120] * level
        return (runs + more - level) / math.sqrt(spread ** 2 + chase ** 2)
    return (runs + more - (target - 0.5)) / math.sqrt(spread ** 2 + MIN_SPREAD ** 2)


def rows(matches, levels, tables):
    """(season, innings, balls left, how far ahead, did the batting side win)"""
    out = []
    for m in matches:
        if m["tied"]:
            continue
        target = m["innings"][0]["runs"] + 1
        for n, inn in enumerate(m["innings"], 1):
            won = int(m["winner"] == inn["team"])
            for left, wickets, runs in states(inn):
                if n == 2 and (runs >= target or left == 0 or wickets == 0):
                    continue  # already over
                out.append((m["season"], n, left, ahead(tables, levels[m["id"]], n, left, wickets, runs, target), won))
    return np.array(out, float)


def terms(d):
    share = d[:, 2] / 120
    return np.column_stack([d[:, 3], d[:, 3] * share, share])


def fit(data):
    """For each innings: slope, change of slope with balls left, effect of balls left, starting point."""
    curve = {}
    for n in (1, 2):
        d = data[data[:, 1] == n]
        model = LogisticRegression(C=100).fit(terms(d), d[:, 4])
        curve[str(n)] = [round(float(v), 4) for v in (*model.coef_[0], model.intercept_[0])]
    return curve


def predict(curve, data):
    c = np.array([curve[str(int(n))] for n in data[:, 1]])
    return 1 / (1 + np.exp(-((terms(data) * c[:, :3]).sum(axis=1) + c[:, 3])))


STAGES = [("After 10 overs of the first innings", 1, 60), ("At the halfway break", 2, 120),
          ("After 10 overs of the chase", 2, 60), ("After 15 overs of the chase", 2, 30)]


def test(matches, levels, seasons):
    """Each season is predicted by tables and curves made only from earlier seasons."""
    parts = []
    for season in seasons:
        past = [m for m in matches if m["season"] < season]
        now = [m for m in matches if m["season"] == season]
        if len(past) < 100 or not now:
            continue
        tables = learn_tables(past, levels)
        curve = fit(rows(past, levels, tables))
        d = rows(now, levels, tables)
        parts.append(np.column_stack([d, predict(curve, d)]))
    if not parts:
        return None
    d = np.vstack(parts)
    y, p = d[:, 4], np.clip(d[:, 5], 1e-6, 1 - 1e-6)
    stages = []
    for name, n, left in STAGES:
        # The last state with this many balls left, so wides at that point are counted once.
        pick = np.flatnonzero((d[:, 1] == n) & (d[:, 2] == left))
        pick = [i for i in pick if i + 1 >= len(d) or not (d[i + 1, 1] == n and d[i + 1, 2] == left)] if left < 120 else \
            [i for i in pick if i == 0 or not (d[i - 1, 1] == n and d[i - 1, 2] == left)]
        stages.append({"name": name, "matches": len(pick), "accuracy": round(100 * float(((p[pick] >= 0.5) == y[pick]).mean()), 1)})
    bands = []
    for low in range(0, 100, 10):
        inside = (p >= low / 100) & (p < (low + 10) / 100)
        if inside.sum() > 200:
            bands.append([round(100 * float(p[inside].mean()), 1), round(100 * float(y[inside].mean()), 1)])
    return {"seasons": [int(s) for s in seasons], "balls": len(d), "stages": stages, "bands": bands,
            "log_loss": round(float(-(y * np.log(p) + (1 - y) * np.log(1 - p)).mean()), 4), "coin_flip_log_loss": 0.6931}


EXAMPLES = [(1, 120, 10, 0, None), (1, 60, 8, 85, None), (1, 12, 3, 170, None), (2, 120, 10, 0, 190), (2, 54, 7, 98, 185),
            (2, 6, 4, 178, 186), (2, 1, 1, 160, 162), (2, 90, 2, 20, 210)]


def build(matches, finished):
    levels = scoring_levels(matches)
    usable = [m for m in matches if full_match(m)]
    tables = learn_tables(usable, levels)
    curve = fit(rows(usable, levels, tables))
    return {
        # A few worked answers. The website's tests check that src/winchance.js gives the same ones.
        "examples": [[n, left, wickets, runs, target, round(float(predict(curve, np.array([[0, n, left, ahead(tables, levels["now"], n, left, wickets, runs, target), 0]]))[0]), 6)]
                     for n, left, wickets, runs, target in EXAMPLES],
        "level": levels["now"], "more": tables[0].tolist(), "spread": tables[1].tolist(), "min_spread": MIN_SPREAD,
        "curve": curve, "test": test(usable, levels, finished[-5:]),
    }, levels
