import stats from "../data/stats.json";
import details from "../data/team_details.json";
import { GAMES } from "../games";
import { Meter, SeasonBars } from "../parts/Bars";
import { MatchList } from "../parts/Bits";
import { bySlug, link, useTitle } from "../route";
import { shortDate, teamColors } from "../teams";

function Leaders({ title, rows, color }) {
  return (
    <section>
      <h2>{title}</h2>
      {rows.map(([name, n]) => <Meter key={name} label={<a href={link("players", name)}>{name}</a>} value={n} max={rows[0][1]} color={color} text={n.toLocaleString("en-IN")} />)}
    </section>
  );
}

export default function Team({ slug }) {
  const name = bySlug(Object.keys(stats.teams), slug);
  useTitle(name ?? "Team not found");
  const t = stats.teams[name], d = details[name];
  if (!t) return <div className="wrap page"><h1>No team at this address</h1><p><a href={link("teams")}>See all teams</a></p></div>;
  const c = teamColors(name);
  const rivals = Object.values(stats.h2h).filter((r) => r.team1 === name || r.team2 === name)
    .map((r) => (r.team1 === name ? { name: r.team2, won: r.team1_wins, lost: r.team2_wins, total: r.total_matches } : { name: r.team1, won: r.team2_wins, lost: r.team1_wins, total: r.total_matches }))
    .sort((a, b) => b.total - a.total);
  return (
    <>
      <header className="banner" style={{ background: c.kit, color: c.ink, borderColor: c.trim }}>
        <div className="wrap">
          <h1>{name}</h1>
          <p>{t.titles.length ? `Champions in ${t.titles.join(", ")}. ` : ""}{t.wins} wins from {t.total_matches} matches.{t.active ? "" : " No longer playing."}</p>
        </div>
      </header>
      <div className="wrap">
        <section>
          <h2>Wins each season</h2>
          <SeasonBars label="Wins each season" color={c.seat} trim={c.trim}
            rows={Object.entries(t.season_wins).map(([season, value]) => ({ season, value, color: t.titles.includes(Number(season)) ? "#f1d38a" : undefined, note: t.titles.includes(Number(season)) ? "Champions" : undefined }))} />
          {t.titles.length > 0 && <p className="note">Gold bars are title-winning seasons.</p>}
        </section>
        <div className="two">
          <Leaders title="Most runs" rows={d.top_runs} color={c.seat} />
          <Leaders title="Most wickets" rows={d.top_wickets} color={c.seat} />
        </div>
        <section>
          <h2>Records</h2>
          <dl className="records">
            {d.highest && <div><dt>Highest total</dt><dd>{d.highest[0]}</dd><dd>against {d.highest[1]}, {shortDate(d.highest[2])}</dd></div>}
            {d.lowest && <div><dt>Lowest completed total</dt><dd>{d.lowest[0]}</dd><dd>against {d.lowest[1]}, {shortDate(d.lowest[2])}</dd></div>}
            {d.biggest_win && <div><dt>Biggest win by runs</dt><dd>{d.biggest_win[0]} runs</dd><dd>against {d.biggest_win[1]}, {shortDate(d.biggest_win[2])}</dd></div>}
            <div><dt>Batting first</dt><dd>{t.bat_first_wins} wins</dd><dd>and {t.field_first_wins} fielding first</dd></div>
          </dl>
        </section>
        <section>
          <h2>Against every other team</h2>
          <ul className="rivals">
            {rivals.map((r) => (
              <li key={r.name}>
                <a href={link("teams", r.name)}>{r.name}</a>
                <span className="split" aria-hidden="true"><i style={{ flex: r.won, background: c.seat }} /><i style={{ flex: r.lost, background: teamColors(r.name).seat, opacity: 0.45 }} /></span>
                <b>{r.won} won, {r.lost} lost</b>
              </li>
            ))}
          </ul>
        </section>
        <section><h2>Latest matches</h2><MatchList venue games={GAMES.filter((m) => m.team1 === name || m.team2 === name).slice(-8).reverse()} /></section>
      </div>
    </>
  );
}
