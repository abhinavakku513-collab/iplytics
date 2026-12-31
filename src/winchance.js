import model from "./data/winchance.json";

export { model };

// The same sums as pipeline/winchance.py: how far ahead the batting side is, turned into a chance.
export function battingChance({ innings, level = model.level, left, wickets, runs, target }) {
  if (innings === 2) {
    if (runs >= target) return 1;
    if (left <= 0 || wickets <= 0) return runs === target - 1 ? 0.5 : 0;
  }
  const more = wickets > 0 ? model.more[wickets - 1][left] * level : 0;
  const spread = wickets > 0 ? model.spread[wickets - 1][left] * level : 0;
  const ahead = innings === 1
    ? (runs + more - level) / Math.hypot(spread, model.spread[9][120] * level)
    : (runs + more - (target - 0.5)) / Math.hypot(spread, model.min_spread);
  const [slope, change, balls, start] = model.curve[innings];
  const share = left / 120;
  return 1 / (1 + Math.exp(-(slope * ahead + change * ahead * share + balls * share + start)));
}

// "014wx1": one ball is a digit for runs, then w for a wicket and x for a wide or no-ball.
export function balls(track) {
  let legal = 0, runs = 0, wickets = 0;
  return [...track.matchAll(/(\d)(w?)(x?)/g)].map(([, r, w, x]) => {
    const over = Math.floor(legal / 6);
    legal += x ? 0 : 1;
    runs += Number(r);
    wickets += w ? 1 : 0;
    return { over, legal, runs, wickets, scored: Number(r), wicket: Boolean(w) };
  });
}

// Every ball of a match, with the chance of the side that batted first.
export function timeline(card) {
  const target = card.innings[0].runs + 1;
  const start = { innings: 1, over: 0, legal: 0, runs: 0, wickets: 0, scored: 0 };
  return card.innings.slice(0, 2).flatMap((inn, k) => [...(k ? [] : [start]), ...balls(inn.track).map((b) => ({ ...b, innings: k + 1 }))]).map((b) => {
    if (!card.level) return b;
    const p = battingChance({ innings: b.innings, level: card.level, left: Math.max(0, 120 - b.legal), wickets: 10 - b.wickets, runs: b.runs, target });
    return { ...b, chance: b.innings === 1 ? p : 1 - p };
  });
}

// The overs that moved the chance most.
export function turningPoints(line, count = 4) {
  const overs = new Map();
  line.forEach((b, i) => {
    if (!i) return;
    const key = `${b.innings}-${b.over}`;
    if (!overs.has(key)) overs.set(key, { innings: b.innings, over: b.over + 1, runs: 0, wickets: 0, from: line[i - 1].chance, order: i });
    const o = overs.get(key);
    o.runs += b.scored;
    o.wickets += b.wicket ? 1 : 0;
    o.to = b.chance;
  });
  return [...overs.values()].sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from)).slice(0, count).sort((a, b) => a.order - b.order);
}
