import players from "./data/players.json";

// Rows are stored without column names to keep the file small.
export function playerRows(season, kind) {
  const columns = kind === "batting" ? players.bat_columns : players.bowl_columns;
  return players.tables[season][kind].map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i]])));
}
