import { battingAll, bowlingAll } from "./players";

const START = Date.UTC(2026, 11, 31);
export const today = (now = new Date()) => Math.max(1, Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - START) / 864e5) + 1);

// A number from some text, the same on every computer.
export function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

const bowled = new Map(bowlingAll.map((p) => [p.name, p]));
// Players people have heard of: plenty of matches, and plenty of runs or wickets.
export const POOL = battingAll.filter((p) => p.matches >= 50 && (p.runs >= 1000 || (bowled.get(p.name)?.wickets ?? 0) >= 50)).map((p) => p.name);
export const answerFor = (key) => POOL.reduce((best, name) => { const h = hash(`${key}|${name}`); return h < best[0] ? [h, name] : best; }, [Infinity, null])[1];
export const figures = (name) => ({ bat: battingAll.find((p) => p.name === name), bowl: bowled.get(name) });
