// The chance of finishing in the top four, from thousands of made-up endings to the season.
// Every match left is a coin flip: the pre-match model is no better than one, so nothing more is claimed.

export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The table after the first `count` league matches.
export function standings(league, count) {
  const rows = league.teams.map((team, i) => ({ team, i, played: league.washed[i], won: 0, lost: 0, points: league.washed[i], rf: 0, bf: 0, ra: 0, bb: 0 }));
  for (const [, , a, b, winner, r1, b1, r2, b2] of league.games.slice(0, count)) {
    for (const [me, other, mine, balls, theirs, bowled] of [[a, b, r1, b1, r2, b2], [b, a, r2, b2, r1, b1]]) {
      const t = rows[me];
      t.played += 1;
      t.won += winner === me ? 1 : 0;
      t.lost += winner === other ? 1 : 0;
      t.points += winner === null ? 1 : winner === me ? 2 : 0;
      t.rf += mine; t.bf += balls; t.ra += theirs; t.bb += bowled;
    }
  }
  for (const t of rows) t.rate = (t.bf ? (6 * t.rf) / t.bf : 0) - (t.bb ? (6 * t.ra) / t.bb : 0);
  return rows.sort((x, y) => y.points - x.points || y.rate - x.rate);
}

const WIN_SIZE = 1.7; // a typical winning margin, in runs an over

// Each team's chance, and its chance for every number of matches it could still win.
export function race(league, count, runs = 4000) {
  const table = standings(league, count), n = table.length;
  const now = [...table].sort((a, b) => a.i - b.i);
  const left = now.map((t) => Math.max(0, league.each - t.played));
  const total = left.reduce((a, b) => a + b, 0);
  if (!total) return table.map((t, k) => ({ ...t, left: 0, chance: k < 4 ? 1 : 0, by: [] }));
  const next = random(count + 1);
  const known = league.over ? league.games.slice(count).map((g) => [g[2], g[3]]) : null;
  const slots = left.flatMap((k, i) => Array(k).fill(i));
  const through = new Float64Array(n), seen = left.map((k) => new Float64Array(k + 1)), made = left.map((k) => new Float64Array(k + 1));
  const points = new Float64Array(n), rate = new Float64Array(n), wins = new Int32Array(n), order = now.map((_, i) => i);

  const play = (a, b) => {
    const size = Math.abs(Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next())) * WIN_SIZE;
    const [w, l] = next() < 0.5 ? [a, b] : [b, a];
    points[w] += 2; wins[w] += 1; rate[w] += size; rate[l] -= size;
  };
  for (let r = 0; r < runs; r++) {
    now.forEach((t, i) => { points[i] = t.points; rate[i] = t.rate * t.played; wins[i] = 0; });
    if (known) for (const [a, b] of known) play(a, b);
    else {
      // The fixtures still to come are not in the data, so opponents are drawn at random.
      for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
      for (let i = 0; i + 1 < slots.length; i += 2) {
        if (slots[i] === slots[i + 1]) {
          const j = slots.findIndex((s, k) => k > i + 1 && s !== slots[i]);
          if (j > 0) [slots[i + 1], slots[j]] = [slots[j], slots[i + 1]];
        }
        if (slots[i] !== slots[i + 1]) play(slots[i], slots[i + 1]);
      }
    }
    order.sort((a, b) => points[b] - points[a] || rate[b] - rate[a]);
    for (let k = 0; k < n; k++) {
      const i = order[k], w = Math.min(wins[i], left[i]);
      seen[i][w] += 1;
      if (k < 4) { through[i] += 1; made[i][w] += 1; }
    }
  }
  return table.map((t) => ({
    ...t, left: left[t.i], chance: through[t.i] / runs,
    by: [...seen[t.i]].map((s, w) => (s >= 25 ? made[t.i][w] / s : null)),
  }));
}

export function needs({ left, chance, by }) {
  if (!left) return chance === 1 ? "Into the playoffs" : "Missed out";
  if (chance >= 0.995) return "As good as through";
  if (chance < 0.005) return "As good as out";
  const percent = (p) => (p > 0.99 ? "over 99%" : p < 0.01 ? "under 1%" : `${Math.round(100 * p)}%`);
  const safe = by.findIndex((p) => p !== null && p >= 0.9);
  if (safe === 0) return `${percent(by[0])} even without another win`;
  const most = safe > 0 ? safe : by.findLastIndex((p) => p !== null);
  if (most < 0) return "";
  return `${most === left ? `Win ${left === 1 ? "the last match" : `all ${left}`}` : `Win ${most} of the last ${left}`}: ${percent(by[most])}`;
}
