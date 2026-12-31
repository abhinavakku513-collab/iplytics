import grounds from "../data/grounds.json";
import { GAMES } from "../games";
import { Meter, SeasonBars } from "../parts/Bars";
import { MatchList, TeamTag } from "../parts/Bits";
import { bySlug, link, useTitle } from "../route";
import { num, shortDate } from "../teams";

function verdict(chasing, matches) {
  if (matches < 10) return "Batting first or chasing";
  if (chasing >= 60) return "Better to chase here";
  if (chasing <= 40) return "Better to bat first here";
  if (chasing >= 53) return "A slight edge to chasing";
  if (chasing <= 47) return "A slight edge to batting first";
  return "No real edge either way";
}

export default function Ground({ slug }) {
  const name = bySlug(Object.keys(grounds), slug), g = grounds[name];
  useTitle(name ?? "Ground not found");
  if (!g) return <div className="wrap page"><h1>No ground at this address</h1><p><a href={link("grounds")}>See all grounds</a></p></div>;
  const chase = g.decided - g.bat_first_wins, pct = Math.round((100 * chase) / g.decided);
  const total = ([score, team, other, id, , date]) => <><dd><a href={link("matches", id)}>{score}</a></dd><dd>{team} against {other}, {shortDate(date)}</dd></>;
  return (
    <div className="wrap page">
      <h1>{name}</h1>
      <p className="lead">{g.city ? `${g.city}. ` : ""}{g.matches} IPL {g.matches === 1 ? "match" : "matches"}{g.first === g.last ? ` in ${g.first}` : ` from ${g.first} to ${g.last}`}.</p>
      {g.decided > 0 && <section>
        <h2>{verdict(pct, g.decided)}</h2>
        <div className="edge"><span style={{ flexGrow: g.bat_first_wins || 0.01 }}><b>{g.bat_first_wins}</b>won batting first</span><span style={{ flexGrow: chase || 0.01 }}><b>{chase}</b>won chasing</span></div>
      </section>}
      <section><h2>Scores</h2><dl className="records">
        {g.average_first && <div><dt>Average first innings</dt><dd>{g.average_first}</dd><dd>in full matches</dd></div>}
        {g.highest && <div><dt>Highest total</dt>{total(g.highest)}</div>}
        {g.lowest && <div><dt>Lowest completed total</dt>{total(g.lowest)}</div>}
        <div><dt>Most matches here</dt><dd>{g.most_games[0][1]}</dd><dd><TeamTag name={g.most_games[0][0]} /></dd></div>
      </dl></section>
      {g.seasons.length > 1 && <section><h2>Average first innings each season</h2><SeasonBars label="Average first innings each season" color="#ead6a3" trim="#c8242f" rows={g.seasons.map(([season, value, n]) => ({ season, value, note: `${n} matches` }))} /></section>}
      <div className="two">
        {[["Most runs here", g.top_runs], ["Most wickets here", g.top_wickets]].map(([title, rows]) => <section key={title}><h2>{title}</h2>{rows.map(([p, n]) => <Meter key={p} label={<a href={link("players", p)}>{p}</a>} value={n} max={rows[0][1]} color="#ead6a3" text={num(n)} />)}</section>)}
      </div>
      <section><h2>Latest matches here</h2><MatchList games={GAMES.filter((m) => m.venue === name).slice(-10).reverse()} /></section>
    </div>
  );
}
