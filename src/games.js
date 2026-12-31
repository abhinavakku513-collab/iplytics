import data from "./data/matches.json";

export const GAMES = data.rows.map((row) => {
  const m = Object.fromEntries(data.columns.map((c, k) => [c, row[k]]));
  return { ...m, team1: data.teams[m.team1], team2: data.teams[m.team2], winner: m.winner === null ? null : data.teams[m.winner], venue: data.venues[m.venue] };
});
export const result = (m) => (m.winner ? `${m.winner} won ${m.margin}` : "No result");
