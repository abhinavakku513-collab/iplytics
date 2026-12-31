"""Who won the match: every ball's change in the win chance, credited to the batter and the bowler.

A six that lifts the batting side from 40% to 48% gives the batter +8 and the bowler -8. A wicket works the other
way round. A run out goes against the player who was out, and the bowler gets nothing for it. Byes and leg byes
count for nobody. 100 points is the whole distance from a certain defeat to a certain win.
"""

from collections import defaultdict

import numpy as np

from .scorecards import full_match, match_ref
from .stats import latest_names
from .winchance import ahead, predict, states


def chances(matches, levels, chance):
    """Match ID -> for each innings, the batting side's chance before the first ball and after every ball."""
    tables = np.array(chance["more"]), np.array(chance["spread"])
    rows, spots, out = [], [], {}
    for m in matches:
        if not full_match(m):
            continue
        out[m["id"]] = []
        target = m["innings"][0]["runs"] + 1
        for n, inn in enumerate(m["innings"], 1):
            line = []
            for left, wickets, runs in states(inn):
                if n == 2 and runs >= target:
                    line.append(1.0)
                elif n == 2 and (left == 0 or wickets == 0):
                    line.append(0.5 if runs == target - 1 else 0.0)
                else:
                    spots.append((line, len(line)))
                    line.append(None)
                    rows.append((0, n, left, ahead(tables, levels[m["id"]], n, left, wickets, runs, target), 0))
            out[m["id"]].append(line)
    if rows:
        for (line, k), p in zip(spots, predict(chance["curve"], np.array(rows, float))):
            line[k] = float(p)
    return out


def credit(innings, line):
    """Player -> [points with the bat, points with the ball] for one innings."""
    got = defaultdict(lambda: [0.0, 0.0])
    for (_, (batter, bowler, _, runs, cost, faced, _, gone)), (total, _, _), before, after in zip(innings["balls"], innings["track"], line, line[1:]):
        change = 100 * (after - before)
        run_out = next((who for who, _, credited in gone if not credited), None)
        if run_out:
            got[run_out][0] += change
        elif gone:
            got[gone[0][0]][0] += change
            got[bowler][1] -= change
        elif runs == 0 and cost == 0 and total:
            continue  # byes and leg byes
        else:
            if faced:
                got[batter][0] += change
            got[bowler][1] -= change
    return got


def build(matches, levels, chance):
    """(career and season lists for the site, match ID -> players' points, player -> figures for their page)"""
    names = latest_names(matches)
    lines = chances(matches, levels, chance)
    in_match, season, played, best = {}, defaultdict(lambda: [0.0, 0.0]), defaultdict(int), defaultdict(list)
    team, singles, comebacks, swings = {}, [], [], []
    for m in matches:
        if m["id"] not in lines:
            continue
        points = defaultdict(lambda: [0.0, 0.0])
        for inn, line in zip(m["innings"], lines[m["id"]]):
            for p, (bat, bowl) in credit(inn, line).items():
                points[p][0] += bat
                points[p][1] += bowl
        in_match[m["id"]] = {p: (round(a, 1), round(b, 1)) for p, (a, b) in points.items()}
        other = {m["teams"][0]: m["teams"][1], m["teams"][1]: m["teams"][0]}
        for t, squad in m["squads"].items():
            for p, _ in squad:
                played[p, m["season"]] += 1
                team[p] = t
                if p in points:
                    a, b = points[p]
                    season[p, m["season"]][0] += a
                    season[p, m["season"]][1] += b
                    row = (a + b, t, other[t], *match_ref(m))
                    best[p].append(row)
                    singles.append((names[p], *row))
        # The winner's worst moment, and how far the chance travelled in the whole match.
        first, second = lines[m["id"]]
        won_first = m["innings"][0]["team"] == m["winner"]
        moments = [(p if won_first else 1 - p, 1, k) for k, p in enumerate(first)] + [(1 - p if won_first else p, 2, k) for k, p in enumerate(second)]
        low, n, k = min(moments)
        if not m["tied"]:
            inn = m["innings"][n - 1]
            runs = sum(r for r, _, _ in inn["track"][:k])
            legal = sum(bool(x) for _, x, _ in inn["track"][:k])
            wickets = sum(w for _, _, w in inn["track"][:k])
            comebacks.append((low, m["winner"], other[m["winner"]], inn["team"], runs, wickets, legal, n, *match_ref(m)))
        swings.append((sum(abs(b - a) for line in (first, second) for a, b in zip(line, line[1:])), m["winner"], other[m["winner"]], *match_ref(m)))

    career = defaultdict(lambda: [0, 0.0, 0.0])
    for (p, year), n in played.items():
        career[p][0] += n
    for (p, year), (a, b) in season.items():
        career[p][1] += a
        career[p][2] += b
    wins = lambda x: round(x / 100, 2)  # noqa: E731
    table = sorted(([names[p], team[p], n, wins(a), wins(b), wins(a + b)] for p, (n, a, b) in career.items()), key=lambda r: (-r[5], r[0]))
    rank = {r[0]: k for k, r in enumerate(table, 1)}
    years = sorted({y for _, y in season})
    by_season = {str(y): sorted(([names[p], played[p, y], wins(a), wins(b), wins(a + b)] for (p, s), (a, b) in season.items() if s == y),
                                key=lambda r: (-r[4], r[0]))[:10] for y in years}
    pages = {names[p]: {
        "wins": wins(a + b), "bat": wins(a), "bowl": wins(b), "rank": rank[names[p]], "of": len(table),
        "seasons": [[y, wins(sum(season[p, y]))] for y in years if (p, y) in season],
        "best": [[round(v), *rest] for v, *rest in sorted(best[p], reverse=True)[:5] if v > 0]} for p, (n, a, b) in career.items() if p in best}
    named = sum(1 for m in matches if m["id"] in in_match and m["best_player_id"])
    agree = sum(1 for m in matches if m["id"] in in_match and m["best_player_id"] and
                m["best_player_id"] in sorted(in_match[m["id"]], key=lambda p: -sum(in_match[m["id"]][p]))[:3])
    lists = {
        "columns": ["name", "team", "matches", "bat", "bowl", "wins"], "career": table[:150], "seasons": by_season,
        "matches": [[r[0], round(r[1]), *r[2:]] for r in sorted(singles, key=lambda r: -r[1])[:25]],
        "comebacks": [[round(100 * low, 1), *rest] for low, *rest in sorted(comebacks)[:25]],
        "swings": [[round(100 * s), *rest] for s, *rest in sorted(swings, reverse=True)[:25]],
        "counted": len(in_match), "award_in_top_three": round(100 * agree / named) if named else None}
    return lists, in_match, pages
