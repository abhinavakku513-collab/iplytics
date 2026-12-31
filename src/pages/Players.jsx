import { useMemo, useState } from "react";
import stats from "../data/stats.json";
import Shirt from "../parts/Shirt";
import Compare from "../parts/Compare";
import { battingAll, bowlingAll, playerRows } from "../players";
import { fullName, matches } from "../names";
import { link, useTitle } from "../route";
import { teamColors } from "../teams";

const COLUMNS = {
  batting: [["runs", "Runs"], ["matches", "Matches"], ["highest", "Best"], ["average", "Average"], ["strike_rate", "Strike rate"], ["hundreds", "100s"], ["fifties", "50s"], ["fours", "4s"], ["sixes", "6s"]],
  bowling: [["wickets", "Wickets"], ["matches", "Matches"], ["best_figures", "Best"], ["economy", "Economy"], ["average", "Average"], ["strike_rate", "Strike rate"], ["five_wickets", "5 wickets"]],
};
const LOW_IS_GOOD = { bowling: ["economy", "average", "strike_rate"], batting: [] };
const PAGE = 25;

// Best figures ("5/12") and highest scores ("100*") need turning into numbers before sorting.
function sortValue(value) {
  if (value === null || typeof value === "number") return value;
  const [a, b] = value.split("/");
  return b === undefined ? parseInt(a, 10) + (value.endsWith("*") ? 0.5 : 0) : Number(a) - Number(b) / 1000;
}

const RATES = ["average", "strike_rate", "economy"];

export default function Players() {
  useTitle("Players");
  const [least, setLeast] = useState(0);
  const [team, setTeam] = useState("all");
  const [kind, setKind] = useState("batting");
  const [season, setSeason] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("runs");
  const [shown, setShown] = useState(PAGE);
  const leaders = kind === "batting" ? battingAll : bowlingAll;
  const main = kind === "batting" ? "runs" : "wickets";

  const rows = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const low = LOW_IS_GOOD[kind].includes(sort);
    return playerRows(season, kind)
      .filter((p) => p.balls >= least && (team === "all" || p.team === team) && matches(words, p.name, p.team))
      .sort((a, b) => {
        const x = sortValue(a[sort]), y = sortValue(b[sort]);
        if (x === null || y === null) return (x === null) - (y === null);
        return low ? x - y : y - x;
      });
  }, [kind, season, search, sort, least, team]);

  // Rates mean little from a handful of balls, so sorting by one turns on a minimum.
  const pickSort = (key) => { setSort(key); if (RATES.includes(key) && !least) setLeast(season === "all" ? 500 : 100); };

  const pickKind = (k) => { setKind(k); setSort(k === "batting" ? "runs" : "wickets"); setShown(PAGE); };

  return (
    <div className="wrap page">
      <h1>Players</h1>
      <div className="controls">
        {["batting", "bowling"].map((k) => <button key={k} aria-pressed={kind === k} onClick={() => pickKind(k)}>{k === "batting" ? "Batting" : "Bowling"}</button>)}
      </div>
      <ol className="rail" aria-label={`Most career ${main}`} key={kind}>
        {leaders.slice(0, 12).map((p, i) => (
          <li key={p.name} style={{ animationDelay: `${i * 60}ms` }}>
            <a href={link("players", p.name)}><Shirt name={p.name} team={p.team} value={p[main]} /><strong>{fullName(p.name)}</strong><span>{p.team}</span></a>
          </li>
        ))}
      </ol>
      <p className="note">The number on each shirt is career {main}.</p>

      <p className="note">Also: <a href={link("winners")}>match winners</a>, <a href={link("stages")}>powerplay and death-over specialists</a> and <a href={link("partnerships")}>partnerships</a>.</p>

      <h2>Find any player</h2>
      <div className="controls">
        <input type="search" aria-label="Search by name or team" placeholder="Search by name or team" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} />
        <select aria-label="Season" value={season} onChange={(e) => { setSeason(e.target.value); setShown(PAGE); }}>
          <option value="all">All seasons</option>
          {[...stats.seasons].reverse().map((s) => <option key={s.season}>{s.season}</option>)}
        </select>
        <select aria-label="Latest team" value={team} onChange={(e) => { setTeam(e.target.value); setShown(PAGE); }}>
          <option value="all">All teams</option>
          {Object.keys(stats.teams).map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label={kind === "batting" ? "Fewest balls faced" : "Fewest balls bowled"} value={least} onChange={(e) => { setLeast(Number(e.target.value)); setShown(PAGE); }}>
          <option value="0">Any number of balls</option>
          {[60, 100, 250, 500, 1000, 2000].map((n) => <option key={n} value={n}>At least {n} balls {kind === "batting" ? "faced" : "bowled"}</option>)}
        </select>
        <span className="note">{rows.length} {rows.length === 1 ? "player" : "players"}</span>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr><th>Player</th>{COLUMNS[kind].map(([key, label]) => (
              <th key={key} className="n" aria-sort={sort === key ? (LOW_IS_GOOD[kind].includes(key) ? "ascending" : "descending") : undefined}><button onClick={() => pickSort(key)}>{label}</button></th>
            ))}</tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((p) => (
              <tr key={p.name}>
                <th scope="row"><a className="team-tag" href={link("players", p.name)}><i style={{ background: teamColors(p.team).seat }} title={p.team} />{fullName(p.name)}</a></th>
                {COLUMNS[kind].map(([key]) => <td key={key} className={sort === key ? "n on" : "n"}>{p[key] ?? "–"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty">No player fits. Try a surname, or lower the minimum number of balls.</p>}
      </div>
      {rows.length > shown && <button className="more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more</button>}

      <h2>Compare two players</h2>
      <Compare key={kind} kind={kind} players={leaders} />
    </div>
  );
}
