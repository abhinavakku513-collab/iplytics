"""Match and title predictions.

Each team has an Elo rating that moves after every result. A logistic regression turns the rating gap,
recent form and the toss into a chance of winning. It is always scored on seasons it was not trained on.
"""

from collections import defaultdict, deque

import numpy as np
from sklearn.linear_model import LogisticRegression

from .stats import batting_first, champions

START, K, CARRY = 1500, 20, 0.7  # CARRY: how much of a rating survives the break between seasons
FEATURES = ["rating_gap", "form_gap", "toss", "bats_first"]
SQUAD_CHANGE = 45   # rating points of doubt per team before a season, because squads change
SIMULATIONS = 20000


class Ratings:
    def __init__(self):
        self.elo = defaultdict(lambda: START)
        self.form = defaultdict(lambda: deque(maxlen=5))
        self.season = None

    def new_season(self, season):
        if self.season is not None and season != self.season:
            for t in list(self.elo):
                self.elo[t] = START + CARRY * (self.elo[t] - START)
            self.form.clear()
        self.season = season

    def form_share(self, team):
        results = self.form[team]
        return (sum(results) + 1) / (len(results) + 2)

    def features(self, a, b, toss_winner, first):
        return [(self.elo[a] - self.elo[b]) / 100, self.form_share(a) - self.form_share(b),
                1 if toss_winner == a else -1, 1 if first == a else -1]

    def update(self, a, b, winner):
        expected = 1 / (1 + 10 ** ((self.elo[b] - self.elo[a]) / 400))
        change = K * ((winner == a) - expected)
        self.elo[a] += change
        self.elo[b] -= change
        self.form[a].append(winner == a)
        self.form[b].append(winner == b)


def training_rows(matches):
    """Features known before each match, and the ratings after the last one."""
    ratings, rows, before_season = Ratings(), [], {}
    for m in matches:
        ratings.new_season(m["season"])
        if m["season"] not in before_season:
            before_season[m["season"]] = dict(ratings.elo)
        if m["winner"]:
            a, b = sorted(m["teams"])
            x = ratings.features(a, b, m["toss_winner"], batting_first(m))
            rows.append((m["season"], x, int(m["winner"] == a)))
            ratings.update(a, b, m["winner"])
    return rows, ratings, before_season


def fit(rows):
    x = np.array([r[1] for r in rows] + [[-v for v in r[1]] for r in rows])  # both ways round, so team order cannot matter
    y = np.array([r[2] for r in rows] + [1 - r[2] for r in rows])
    return LogisticRegression(fit_intercept=False, C=1.0).fit(x, y)


def score(rows, seasons):
    """Accuracy when each season is predicted by a model trained only on earlier ones."""
    right = total = toss_right = 0
    loss = 0.0
    for season in seasons:
        past, now = [r for r in rows if r[0] < season], [r for r in rows if r[0] == season]
        if not past or not now:
            continue
        p = fit(past).predict_proba(np.array([r[1] for r in now]))[:, 1]
        y = np.array([r[2] for r in now])
        right += int(((p >= 0.5) == y).sum())
        toss_right += sum((r[1][2] == 1) == bool(r[2]) for r in now)
        loss += float(-(y * np.log(p) + (1 - y) * np.log(1 - p)).sum())
        total += len(now)
    if not total:
        return None
    return {"seasons": seasons, "matches": total, "accuracy": round(100 * right / total, 1),
            "toss_winner_accuracy": round(100 * toss_right / total, 1), "log_loss": round(loss / total, 4),
            "coin_flip_log_loss": 0.6931}


def title_chances(elo, teams, rating_weight, seed=2008, runs=SIMULATIONS):
    """Plays the season many times: everyone meets twice, then the IPL playoffs."""
    rng = np.random.default_rng(seed)
    n = len(teams)
    base = np.array([elo.get(t, START) for t in teams], dtype=float)
    strength = (base + rng.normal(0, SQUAD_CHANGE, (runs, n))) / 100
    wins = np.zeros((runs, n))
    for i in range(n):
        for j in range(i + 1, n):
            w = rng.binomial(2, 1 / (1 + np.exp(-rating_weight * (strength[:, i] - strength[:, j]))))
            wins[:, i] += w
            wins[:, j] += 2 - w
    order = np.argsort(-(wins + rng.random((runs, n)) * 0.5), axis=1)
    sim = np.arange(runs)

    def play(a, b):
        won = rng.random(runs) < 1 / (1 + np.exp(-rating_weight * (strength[sim, a] - strength[sim, b])))
        return np.where(won, a, b), np.where(won, b, a)

    finalist, second_try = play(order[:, 0], order[:, 1])
    survivor, _ = play(order[:, 2], order[:, 3])
    other, _ = play(second_try, survivor)
    champion, _ = play(finalist, other)
    share = np.bincount(champion, minlength=n) / runs
    return sorted(({"team": t, "champion_probability": round(100 * float(s), 1)} for t, s in zip(teams, share)),
                  key=lambda r: -r["champion_probability"])


def build(matches):
    rows, ratings, before_season = training_rows(matches)
    champs = champions(matches)
    seasons = sorted({m["season"] for m in matches})
    model = fit(rows)
    weights = [round(float(w), 5) for w in model.coef_[0]]

    latest = seasons[-1]
    next_season = latest + 1 if latest in champs else latest
    ratings.new_season(next_season)
    active = sorted({t for m in matches if m["season"] == latest for t in m["teams"]})

    # How the title forecast would have done before each finished season.
    history = []
    for season in seasons[3:]:
        if season not in champs:
            continue
        past = [r for r in rows if r[0] < season]
        teams = sorted({t for m in matches if m["season"] == season for t in m["teams"]})
        ranked = title_chances(before_season[season], teams, float(fit(past).coef_[0][0]), runs=4000)
        place = next(i for i, r in enumerate(ranked) if r["team"] == champs[season])
        history.append({"season": season, "champion": champs[season], "rank": place + 1, "teams": len(teams),
                        "probability": ranked[place]["champion_probability"]})

    return {
        "features": FEATURES, "weights": weights,
        "ratings": {t: round(ratings.elo[t], 1) for t in active},
        "form": {t: round(ratings.form_share(t), 3) for t in active},
        "test": score(rows, [s for s in seasons if s in champs][-5:]),
        "next_season": next_season, "season_started": latest not in champs,
        "title_chances": title_chances(ratings.elo, active, weights[0]), "title_history": history,
    }
