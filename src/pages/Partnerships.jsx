import { useState } from "react";
import data from "../data/partnerships.json";
import { fullName } from "../names";
import { link, useTitle } from "../route";
import { shortDate, teamColors } from "../teams";

const rows = data.rows.map((r) => Object.fromEntries(data.columns.map((c, i) => [c, r[i]])));
const values = (key) => [...new Set(rows.map((r) => r[key]))].sort((a, b) => (typeof a === "number" ? a - b : a.localeCompare(b)));
const NTH = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"];
const FILTERS = [["wicket", "Any wicket", (v) => `${NTH[v]} wicket`], ["team", "Any team", String], ["venue", "Any ground", String], ["season", "Any season", String]];

export default function Partnerships() {
  useTitle("Partnerships");
  const [pick, setPick] = useState({ key: "all", value: "" });
  const list = rows.filter((r) => pick.key === "all" || String(r[pick.key]) === pick.value).slice(0, 10);
  const most = Math.max(...list.map((r) => r.runs));
  return (
    <div className="wrap page">
      <h1>Partnerships</h1>
      <p className="lead">The biggest stands in the IPL. Pick a wicket, a team, a ground or a season to see its top ten.</p>
      <div className="controls">
        {FILTERS.map(([key, any, show]) => <select key={key} aria-label={any} value={pick.key === key ? pick.value : ""} onChange={(e) => setPick(e.target.value ? { key, value: e.target.value } : { key: "all", value: "" })}><option value="">{any}</option>{(key === "season" ? values(key).reverse() : values(key)).map((v) => <option key={v} value={v}>{show(v)}</option>)}</select>)}
        {pick.key !== "all" && <button onClick={() => setPick({ key: "all", value: "" })}>Show the overall top ten</button>}
      </div>
      <ol className="stands" key={pick.key + pick.value}>
        {list.map((r) => (
          <li key={r.id + r.a + r.wicket}>
            <b>{r.runs}{r.unbroken ? "*" : ""}</b>
            <div>
              <strong><a href={link("players", r.a)}>{fullName(r.a)}</a> and <a href={link("players", r.b)}>{fullName(r.b)}</a></strong>
              <span className="lane"><i style={{ width: `${(100 * r.runs) / most}%`, background: teamColors(r.team).kit, borderColor: teamColors(r.team).trim }} /></span>
              <small>{NTH[r.wicket]} wicket, {r.balls} balls. {r.team} against {r.other}, {r.venue}, <a href={link("matches", r.id)}>{shortDate(r.date)}</a></small>
            </div>
          </li>
        ))}
      </ol>
      <p className="note">* The pair were still batting at the end. Extras are included, as is usual for partnerships.</p>

      <h2>Most runs together</h2>
      <div className="scroll"><table>
        <thead><tr><th>Pair</th><th className="n">Runs</th><th className="n">Times together</th><th className="n">Average stand</th><th className="n">Runs an over</th><th className="n">Best</th></tr></thead>
        <tbody>{data.pairs.slice(0, 20).map(([a, b, runs, balls, n, best, team]) => <tr key={a + b}><th scope="row"><span className="team-tag"><i style={{ background: teamColors(team).seat }} title={team} /><span><a href={link("players", a)}>{fullName(a)}</a> and <a href={link("players", b)}>{fullName(b)}</a></span></span></th><td className="n on">{runs}</td><td className="n">{n}</td><td className="n">{Math.round(runs / n)}</td><td className="n">{((6 * runs) / balls).toFixed(1)}</td><td className="n">{best}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}
