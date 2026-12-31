import { useState } from "react";
import impact from "../data/impact.json";
import stats from "../data/stats.json";
import { TeamTag } from "../parts/Bits";
import Shirt from "../parts/Shirt";
import Tabs from "../parts/Tabs";
import { fullName } from "../names";
import { link, useTitle } from "../route";
import { shortDate, teamColors } from "../teams";

const rows = impact.career.map((r) => Object.fromEntries(impact.columns.map((c, i) => [c, r[i]])));
const signed = (n) => `${n > 0 ? "+" : ""}${n.toFixed(1)}`;
const SORTS = { wins: "Overall", bat: "Batting", bowl: "Bowling" };
const overs = (balls) => `${Math.floor(balls / 6)}${balls % 6 ? `.${balls % 6}` : ""}`;

export default function Winners() {
  useTitle("Match winners");
  const [sort, setSort] = useState("wins");
  const [season, setSeason] = useState(String(stats.meta.last_season));
  const [shown, setShown] = useState(20);
  const list = [...rows].sort((a, b) => b[sort] - a[sort]);
  return (
    <div className="wrap page">
      <h1>Match winners</h1>
      <p className="lead">Runs and wickets do not all matter equally. This follows the win chance through every ball of {impact.counted.toLocaleString("en-IN")} matches and gives each change to the batter and the bowler. A six in the last over of a tight chase counts for a lot. A six when the match is already won counts for almost nothing.</p>
      <Tabs options={SORTS} value={sort} onPick={(k) => { setSort(k); setShown(20); }} />
      <ol className="rail" key={sort} aria-label="The best match winners">
        {list.slice(0, 8).map((p, i) => <li key={p.name} style={{ animationDelay: `${i * 60}ms` }}><a href={link("players", p.name)}><Shirt name={p.name} team={p.team} value={signed(p[sort])} /><strong>{fullName(p.name)}</strong><span>{p.matches} matches</span></a></li>)}
      </ol>
      <p className="note">The number on each shirt is extra wins: +8 means the player&apos;s own balls moved the win chance by as much as turning eight certain defeats into wins.</p>
      <div className="scroll"><table>
        <thead><tr><th className="n">Rank</th><th>Player</th><th className="n">Matches</th><th className="n">Batting</th><th className="n">Bowling</th><th className="n">Extra wins</th></tr></thead>
        <tbody>{list.slice(0, shown).map((p, i) => <tr key={p.name}><td className="n">{i + 1}</td><th scope="row"><a className="team-tag" href={link("players", p.name)}><i style={{ background: teamColors(p.team).seat }} title={p.team} />{fullName(p.name)}</a></th><td className="n">{p.matches}</td>{["bat", "bowl", "wins"].map((k) => <td key={k} className={k === sort ? "n on" : "n"}>{signed(p[k])}</td>)}</tr>)}</tbody>
      </table></div>
      {shown < list.length && <button className="more" onClick={() => setShown(shown + 30)}>Show more</button>}

      <h2>Best in one season</h2>
      <div className="controls"><select aria-label="Season" value={season} onChange={(e) => setSeason(e.target.value)}>{Object.keys(impact.seasons).reverse().map((y) => <option key={y}>{y}</option>)}</select></div>
      <ol className="record-list wide">{(impact.seasons[season] ?? []).map(([name, played, , , wins]) => <li key={name}><b>{signed(wins)}</b><span><a href={link("players", name)}>{fullName(name)}</a><br /><small>{played} matches</small></span></li>)}</ol>

      <div className="record-grid">
        <section>
          <h2>Greatest single matches</h2>
          <ol className="record-list">{impact.matches.slice(0, 10).map(([name, points, team, other, id, , date]) => <li key={name + id}><b>+{points}</b><span><a href={link("players", name)}>{fullName(name)}</a><br /><small>{team} against {other}, <a href={link("matches", id)}>{shortDate(date)}</a></small></span></li>)}</ol>
          <p className="note">Points of win chance added in one match. More than 100 is possible, because the other side keeps pulling it back.</p>
        </section>
        <section>
          <h2>Greatest escapes</h2>
          <ol className="record-list">{impact.comebacks.slice(0, 10).map(([low, winner, loser, batting, runs, wickets, balls, , id, , date]) => <li key={id}><b>{low < 1 ? low.toFixed(1) : Math.round(low)}%</b><span><TeamTag name={winner} /><br /><small>beat {loser} from here: {batting} {runs}/{wickets} after {overs(balls)} overs, <a href={link("matches", id)}>{shortDate(date)}</a></small></span></li>)}</ol>
          <p className="note">The winner&apos;s lowest chance at any point in the match.</p>
        </section>
        <section>
          <h2>Most dramatic matches</h2>
          <ol className="record-list">{impact.swings.slice(0, 10).map(([swing, winner, loser, id, , date]) => <li key={id}><b>{swing}</b><span><TeamTag name={winner} /><br /><small>against {loser}, <a href={link("matches", id)}>{shortDate(date)}</a></small></span></li>)}</ol>
          <p className="note">How far the win chance travelled, up and down, in the whole match.</p>
        </section>
      </div>

      <h2>How far to trust it</h2>
      <p className="lead">The official player of the match is in this method&apos;s top three {impact.award_in_top_three}% of the time. It leaves some things out: it does not know how good the opponent was, a run out counts only against the batter who was out, and fielding is not included. Matches changed by rain are skipped.</p>
    </div>
  );
}
