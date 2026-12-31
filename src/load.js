import { useEffect, useState } from "react";
import { shard } from "./route";

// Each season's scorecards and each group of players is its own file, fetched only when needed.
const cards = import.meta.glob("./data/cards/*.json", { import: "default" });
const players = import.meta.glob("./data/players/*.json", { import: "default" });

// undefined while loading, null when there is nothing there.
function useFile(load, key) {
  const [state, setState] = useState({});
  useEffect(() => {
    let current = true;
    Promise.resolve(load?.()).then((data) => current && setState({ key, data: data ?? null }), () => current && setState({ key, data: null }));
    return () => { current = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state.data : undefined;
}

export const useCards = (season) => useFile(cards[`./data/cards/${season}.json`], `c${season}`);

export function usePlayer(playerSlug) {
  const n = shard(playerSlug);
  const file = useFile(players[`./data/players/${n}.json`], `p${n}`);
  return file && (file[playerSlug] ?? null);
}
