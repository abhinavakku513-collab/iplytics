import { useEffect, useState } from "react";
import matches from "./data/matches.json";
import { shard } from "./route";

// Each season's scorecards and each group of players is its own file, fetched only when needed.
const cards = import.meta.glob("./data/cards/*.json", { import: "default" });
const players = import.meta.glob("./data/players/*.json", { import: "default" });

const other = import.meta.glob("./data/tracks.json", { import: "default" });
const ready = new Map();

// undefined while loading, null when there is nothing there.
function useFile(load, key) {
  const [state, setState] = useState(() => (ready.has(key) ? { key, data: ready.get(key) } : {}));
  useEffect(() => {
    let current = true;
    Promise.resolve(load?.()).then((data) => current && setState({ key, data: data ?? null }), () => current && setState({ key, data: null }));
    return () => { current = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state.data : undefined;
}

// Called before the site starts, for the page that was asked for.
export async function prefetch(page, name) {
  if (!name) return;
  const n = page === "players" ? shard(name) : page === "matches" ? matches.rows.find((r) => r[0] === name)?.[2] : null;
  const get = page === "players" ? players[`./data/players/${n}.json`] : cards[`./data/cards/${n}.json`];
  if (n !== null && get) ready.set(`${page === "players" ? "p" : "c"}${n}`, await get());
}

export const useTracks = (wanted) => useFile(wanted ? other["./data/tracks.json"] : null, `tracks${wanted}`);
export const useCards = (season) => useFile(cards[`./data/cards/${season}.json`], `c${season}`);

export function usePlayer(playerSlug) {
  const n = shard(playerSlug);
  const file = useFile(players[`./data/players/${n}.json`], `p${n}`);
  return file && (file[playerSlug] ?? null);
}
