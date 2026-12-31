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

const NUMBERS = { ".": [0, false], 1: [1, false], 2: [2, false], 3: [3, false], 4: [4, false], 6: [6, false], w: [0, true] };
export const OUTCOMES = { ".": "Dot ball", 1: "1 run", 2: "2 runs", 3: "3 runs", 4: "Four", 6: "Six", w: "Wicket" };
export const CHOICES = [".", "1", "2", "3", "4", "6", "w"];

// Each ball of an innings as it was bowled, with who was involved.
export function delivered(inn) {
  let legal = 0;
  return [...inn.track.matchAll(/(\d)(w?)(x?)/g)].map(([, r, w, x], i) => {
    const over = Math.min(Math.floor(legal / 6), 19), ball = legal - over * 6 + 1;
    legal += x ? 0 : 1;
    return { i, over, ball, scored: Number(r), wicket: Boolean(w), extra: Boolean(x), batter: inn.bat[parseInt(inn.who[2 * i], 36)]?.[0], bowler: inn.bowl[parseInt(inn.who[2 * i + 1], 36)]?.[0] };
  });
}

// The match again with some balls changed ("0-17": innings and ball) and every other ball as it really was.
export function replay(card, edits) {
  let target = Infinity, end = null;
  card.innings.slice(0, 2).forEach((inn, k) => {
    let runs = 0, wickets = 0, legal = 0;
    for (const b of delivered(inn)) {
      if (runs >= target || wickets >= 10) break;
      const [scored, wicket] = NUMBERS[edits[`${k}-${b.i}`]] ?? [b.scored, b.wicket];
      runs += scored;
      wickets += wicket ? 1 : 0;
      legal += b.extra ? 0 : 1;
    }
    if (k === 0) target = runs + 1;
    end = { runs, wickets, legal, target };
  });
  const [first, chasing] = card.innings.map((i) => i.team);
  const { runs, wickets, legal } = end, left = Math.max(0, 120 - legal);
  const some = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (runs >= target) return { ...end, winner: chasing, text: `${chasing} win by ${some(10 - wickets, "wicket")}` };
  // Six times a side has been all out with fewer than ten wickets down, because someone was too hurt to bat.
  const last = card.innings[1], short = card.winner === first && last.bat.filter((b) => b[5]).length === wickets && last.runs === runs;
  if (left && wickets < 10 && !short) {
    const chance = battingChance({ innings: 2, level: card.level, left, wickets: 10 - wickets, runs, target });
    return { ...end, winner: null, chance, text: `${chasing} still need ${some(target - runs, "run")} from ${some(left, "ball")}` };
  }
  if (runs === target - 1) return { ...end, winner: null, tied: true, text: "The scores are level, so it goes to a super over" };
  return { ...end, winner: first, text: `${first} win by ${some(target - 1 - runs, "run")}` };
}

// Past sides in nearly the same position, closest first.
export function precedents(tracks, { innings, left, wickets, runs, target }) {
  const found = [];
  for (const [id, ...both] of tracks) {
    const goal = both[0].match(/\d/g).reduce((n, d) => n + Number(d), 0) + 1;
    let l = 120, w = 10, r = 0, here = null;
    for (const [, d, out, x] of both[innings - 1].matchAll(/(\d)(w?)(x?)/g)) {
      l -= x ? 0 : 1; w -= out ? 1 : 0; r += Number(d);
      if (l === left) here = { id, runs: r, wickets: w, need: goal - r };
    }
    if (left === 120) here = { id, runs: 0, wickets: 10, need: goal };
    if (!here || (innings === 2 && (here.need <= 0 || here.wickets <= 0)) || Math.abs(here.wickets - wickets) > 1) continue;
    const gap = innings === 2 ? Math.abs(here.need - (target - runs)) : Math.abs(here.runs - runs);
    found.push({ ...here, final: r, gap: gap + 2 * Math.abs(here.wickets - wickets), off: gap });
  }
  found.sort((a, b) => a.gap - b.gap);
  const near = found.filter((f) => f.off <= 5);
  return near.length >= 8 ? near : found.filter((f) => f.off <= 10);
}
