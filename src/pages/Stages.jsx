import { useState } from "react";
import data from "../data/stages.json";
import stats from "../data/stats.json";
import Tabs from "../parts/Tabs";
import { fullName, matches } from "../names";
import { link, useTitle } from "../route";
import { teamColors } from "../teams";

const STAGES = { 0: "Powerplay (1 to 6)", 1: "Middle (7 to 15)", 2: "Death (16 to 20)" };
const SORTS = { bat: { extra: "Runs above usual", rate: "Strike rate", runs: "Runs" }, bowl: { extra: "Runs saved", rate: "Economy", wickets: "Wickets" } };

const shape = (kind, part) => data[kind].map(([name, team, last, ...x]) => {
  const [runs, balls, wickets, usual] = x.slice(4 * part, 4 * part + 4);
  return { name, team, last, runs, balls, wickets, extra: kind === "bat" ? runs - usual : usual - runs, rate: balls ? ((kind === "bat" ? 100 : 6) * runs) / balls : 0, usual: balls ? ((kind === "bat" ? 100 : 6) * usual) / balls : 0 };
});

export default function Stages() {
  useTitle("Powerplay and death-over specialists");
  const [kind, setKind] = useState("bowl");
  const [part, setPart] = useState("2");
  const [sort, setSort] = useState("extra");
  const [least, setLeast] = useState(300);
  const [now, setNow] = useState(false);
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(20);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const list = shape(kind, Number(part))
    .filter((p) => p.balls >= least && (!now || p.last === stats.meta.last_season) && matches(words, p.name, p.team))
    .sort((a, b) => (kind === "bowl" && sort === "rate" ? a.rate - b.rate : b[sort] - a[sort]));
  const most = Math.max(1, ...list.slice(0, shown).map((p) => Math.abs(p.extra)));
  return (
    <div className="wrap page">
      <h1>Specialists</h1>
      <p className="lead">Who is best with the new ball, through the middle, and at the death. Scoring has sped up over the years, so each player is compared with what was usual in the same seasons and the same overs.</p>
      <Tabs options={{ bowl: "Bowling", bat: "Batting" }} value={kind} onPick={(k) => { setKind(k); setSort("extra"); setShown(20); }} />
      <Tabs options={STAGES} value={part} onPick={(p) => { setPart(p); setShown(20); }} />
      <div className="controls">
        <input type="search" aria-label="Search by name or team" placeholder="Search by name or team" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(SORTS[kind]).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>
        <select aria-label="Fewest balls" value={least} onChange={(e) => setLeast(Number(e.target.value))}>{[60, 150, 300, 600].map((n) => <option key={n} value={n}>At least {n} balls</option>)}</select>
        <label><input type="checkbox" checked={now} onChange={(e) => setNow(e.target.checked)} /> Played in {stats.meta.last_season}</label>
      </div>
      <div className="scroll"><table>
        <thead><tr><th>Player</th><th className="grow">{SORTS[kind].extra}</th><th className="n" /><th className="n">{SORTS[kind].rate}</th><th className="n">Usual then</th><th className="n">Balls</th><th className="n">Runs</th><th className="n">{kind === "bat" ? "Out" : "Wickets"}</th></tr></thead>
        <tbody>{list.slice(0, shown).map((p) => (
          <tr key={p.name}>
            <th scope="row"><a className="team-tag" href={link("players", p.name)}><i style={{ background: teamColors(p.team).seat }} title={p.team} />{fullName(p.name)}</a></th>
            <td className="grow"><span className="lane"><i style={{ width: `${(100 * Math.abs(p.extra)) / most}%`, background: p.extra < 0 ? "#7b9789" : teamColors(p.team).seat }} /></span></td>
            <td className={sort === "extra" ? "n on" : "n"}>{p.extra > 0 ? "+" : ""}{p.extra}</td>
            <td className={sort === "rate" ? "n on" : "n"}>{p.rate.toFixed(1)}</td><td className="n">{p.usual.toFixed(1)}</td><td className="n">{p.balls}</td>
            <td className={sort === "runs" ? "n on" : "n"}>{p.runs}</td><td className={sort === "wickets" ? "n on" : "n"}>{p.wickets}</td>
          </tr>))}</tbody>
      </table>{!list.length && <p className="empty">No player fits. Try fewer balls.</p>}</div>
      {shown < list.length && <button className="more" onClick={() => setShown(shown + 30)}>Show more</button>}
      <p className="note">{kind === "bat" ? "Runs above usual: how many more than an ordinary batter would have made from the same balls." : "Runs saved: how many fewer than an ordinary bowler would have let go in the same balls."} Strike rate is runs per 100 balls and economy is runs an over.</p>
    </div>
  );
}
