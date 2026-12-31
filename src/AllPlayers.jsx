import { useMemo, useState } from "react";
import { playerRows } from "./players";
import { teamColors } from "./teams";

const COLUMNS = {
  batting: [["runs", "Runs"], ["matches", "Mat"], ["innings", "Inns"], ["highest", "HS"], ["average", "Avg"], ["strike_rate", "SR"], ["hundreds", "100s"], ["fifties", "50s"], ["fours", "4s"], ["sixes", "6s"]],
  bowling: [["wickets", "Wkts"], ["matches", "Mat"], ["innings", "Inns"], ["best_figures", "Best"], ["economy", "Econ"], ["average", "Avg"], ["strike_rate", "SR"], ["five_wickets", "5W"]],
};
const LOW_IS_GOOD = { bowling: ["economy", "average", "strike_rate"], batting: [] };
const PAGE = 50;

const box = { background: "#111827", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, color: "#fff", padding: "10px 14px", fontSize: 13 };
const cell = { padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" };

// Best figures ("5/12") and highest scores ("100*") need turning into numbers before sorting.
function sortValue(value) {
  if (value === null) return null;
  if (typeof value === "number") return value;
  const [a, b] = value.split("/");
  return b === undefined ? parseInt(a, 10) + (value.endsWith("*") ? 0.5 : 0) : Number(a) - Number(b) / 1000;
}

export default function AllPlayers({ seasons }) {
  const [kind, setKind] = useState("batting");
  const [season, setSeason] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("runs");
  const [shown, setShown] = useState(PAGE);

  const rows = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const lowFirst = LOW_IS_GOOD[kind].includes(sort);
    return playerRows(season, kind)
      .filter((p) => words.every((w) => `${p.name} ${p.team}`.toLowerCase().includes(w)))
      .sort((a, b) => {
        const x = sortValue(a[sort]), y = sortValue(b[sort]);
        if (x === null || y === null) return (x === null) - (y === null);
        return lowFirst ? x - y : y - x;
      });
  }, [kind, season, search, sort]);

  const pickKind = (k) => { setKind(k); setSort(k === "batting" ? "runs" : "wickets"); setShown(PAGE); };

  return (
    <div style={{ paddingBottom: 60 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <input aria-label="Search players or teams" placeholder="Search a player or team" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} style={{ ...box, flex: "1 1 220px" }} />
        <select aria-label="Batting or bowling" value={kind} onChange={(e) => pickKind(e.target.value)} style={box}>
          <option value="batting">Batting</option>
          <option value="bowling">Bowling</option>
        </select>
        <select aria-label="Season" value={season} onChange={(e) => { setSeason(e.target.value); setShown(PAGE); }} style={box}>
          <option value="all">All seasons</option>
          {[...seasons].reverse().map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>{rows.length} players</span>
      </div>
      <div style={{ overflowX: "auto", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.04)" }}>
              <th style={{ ...cell, textAlign: "left" }}>Player</th>
              {COLUMNS[kind].map(([key, label]) => (
                <th key={key} style={cell} aria-sort={sort === key ? (LOW_IS_GOOD[kind].includes(key) ? "ascending" : "descending") : undefined}>
                  <button onClick={() => setSort(key)} style={{ background: "none", border: 0, cursor: "pointer", font: "inherit", fontWeight: 700, color: sort === key ? "#a5b4fc" : "rgba(255,255,255,0.6)" }}>{label}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((p) => (
              <tr key={p.name} style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                <td style={{ ...cell, textAlign: "left" }}>
                  <div style={{ fontWeight: 700 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: teamColors(p.team).accent }}>{p.team}</div>
                </td>
                {COLUMNS[kind].map(([key]) => <td key={key} style={{ ...cell, color: sort === key ? "#fff" : "rgba(255,255,255,0.7)" }}>{p[key] ?? "–"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div style={{ padding: 32, textAlign: "center", color: "rgba(255,255,255,0.5)" }}>No player matches that search.</div>}
      </div>
      {rows.length > shown && <button onClick={() => setShown(shown + PAGE)} style={{ ...box, cursor: "pointer", marginTop: 16 }}>Show more</button>}
    </div>
  );
}
