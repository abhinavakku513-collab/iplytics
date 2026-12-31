import players from "./data/players.json";

// Rows are stored without column names to keep the file small.
export function playerRows(season, kind) {
  const columns = kind === "batting" ? players.bat_columns : players.bowl_columns;
  return players.tables[season][kind].map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i]])));
}

export const battingAll = playerRows("all", "batting");
export const bowlingAll = playerRows("all", "bowling");

// Running totals after each season, for the race chart.
export function raceFrames(seasons, kind) {
  const key = kind === "batting" ? "runs" : "wickets";
  const totals = new Map();
  return seasons.map((season) => {
    for (const p of playerRows(String(season), kind)) {
      totals.set(p.name, { name: p.name, team: p.team, value: (totals.get(p.name)?.value ?? 0) + p[key] });
    }
    return { season, top: [...totals.values()].sort((a, b) => b.value - a.value).slice(0, 10) };
  });
}
