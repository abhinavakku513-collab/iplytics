import { useState } from "react";
import stats from "../data/stats.json";
import tables from "../data/seasons.json";
import { GAMES } from "../games";
import { Meter } from "../parts/Bars";
import { MatchList, TeamTag } from "../parts/Bits";
import Shirt from "../parts/Shirt";
import { playerRows } from "../players";
import { link, useTitle } from "../route";
import { num, teamColors } from "../teams";

export default function Season({ slug }) {
  const s = stats.seasons.find((x) => String(x.season) === slug);
  const [team, setTeam] = useState("all");
  useTitle(s ? `IPL ${slug}` : "Season not found");
  if (!s) return <div className="wrap page"><h1>No {slug} season here</h1><p><a href={link("seasons")}>See all seasons</a></p></div>;
  const { table, rain } = tables[slug];
  const games = GAMES.filter((g) => g.season === s.season);
  const league = games.filter((g) => !g.stage && (team === "all" || g.team1 === team || g.team2 === team));
  const c = s.champion ? teamColors(s.champion) : { kit: "#062a1f", ink: "#fff", trim: "#2a6650", seat: "#ead6a3" };
  const bat = playerRows(slug, "batting").slice(0, 5), bowl = playerRows(slug, "bowling").slice(0, 5);
  const washed = table.reduce((n, r) => n + r[1], 0) / 2 > games.filter((g) => !g.stage).length;
  return (
    <>
      <header className="banner" style={{ background: c.kit, color: c.ink, borderColor: c.trim }}>
        <div className="wrap"><h1>IPL {s.season}</h1><p>{s.champion ? <>Won by <a href={link("teams", s.champion)}>{s.champion}</a>. </> : "Still being played. "}{s.matches} matches, {num(s.runs)} runs and {num(s.sixes)} sixes.</p></div>
      </header>
      <div className="wrap">
        {games.some((g) => g.stage) && <section><h2>Playoffs</h2><MatchList games={games.filter((g) => g.stage).reverse()} /></section>}
        <section>
          <h2>Points table</h2>
          <div className="scroll"><table>
            <thead><tr><th>Team</th><th className="n">Played</th><th className="n">Won</th><th className="n">Lost</th><th className="n">No result</th><th className="n">Points</th><th className="n">Net run rate</th></tr></thead>
            <tbody>{table.map(([t, p, w, l, n, pts, rate], i) => <tr key={t} className={i === 3 ? "cut" : undefined}><th scope="row"><TeamTag name={t} /></th><td className="n">{p}</td><td className="n">{w}</td><td className="n">{l}</td><td className="n">{n}</td><td className="n on">{pts}</td><td className="n">{rate > 0 ? "+" : ""}{rate.toFixed(3)}</td></tr>)}</tbody>
          </table></div>
          <p className="note"><a href={link("playoffs", s.season)}>Follow the playoff race day by day</a>. The line marks the top four.{washed && " Matches washed out without a ball are counted as one point each."}{rain && " Net run rates can differ slightly from the official ones, because rain shortened some matches."}</p>
        </section>
        <div className="two">
          {[["Most runs", bat, "runs"], ["Most wickets", bowl, "wickets"]].map(([title, rows, key]) => (
            <section key={key}>
              <h2>{title}</h2>
              <a className="top-shirt" href={link("players", rows[0].name)}><Shirt name={rows[0].name} team={rows[0].team} value={rows[0][key]} /></a>
              {rows.map((p) => <Meter key={p.name} label={<a href={link("players", p.name)}>{p.name}</a>} value={p[key]} max={rows[0][key]} color={teamColors(p.team).seat} />)}
            </section>
          ))}
        </div>
        <section>
          <h2>Every league match</h2>
          <div className="controls"><select aria-label="Show one team" value={team} onChange={(e) => setTeam(e.target.value)}><option value="all">All teams</option>{table.map(([t]) => <option key={t}>{t}</option>)}</select></div>
          <MatchList games={league} />
        </section>
      </div>
    </>
  );
}
