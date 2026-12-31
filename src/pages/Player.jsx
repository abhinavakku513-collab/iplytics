import { useState } from "react";
import { fullName } from "../names";
import { usePlayer } from "../load";
import { alikeText, signed } from "../impact";
import { Meter, SeasonBars } from "../parts/Bars";
import Shirt from "../parts/Shirt";
import { link, useTitle } from "../route";
import { num, shortDate, teamColors } from "../teams";

const PHASES = ["Overs 1 to 6", "Overs 7 to 15", "Overs 16 to 20"];
const per = (a, b, times) => (b ? ((times * a) / b).toFixed(1) : "–");

function Numbers({ items }) {
  return <dl className="numbers">{items.filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

const BAT = ["name", "team", "matches", "innings", "runs", "balls", "average", "strike_rate", "highest", "hundreds", "fifties", "fours", "sixes"];
const BOWL = ["name", "team", "matches", "innings", "wickets", "balls", "runs_conceded", "economy", "average", "strike_rate", "best_figures", "five_wickets"];
const row = (columns, values) => values && Object.fromEntries(columns.map((c, i) => [c, values[i]]));

export default function Player({ slug }) {
  const p = usePlayer(slug);
  useTitle(p ? fullName(p.name) : p === null ? "Player not found" : "Player");
  if (p === undefined) return <p className="wrap loading">Loading the player</p>;
  if (!p) return <div className="wrap page"><h1>No player at this address</h1><p><a href={link("players")}>Search all players</a></p></div>;
  return <Profile p={p} />;
}

function Profile({ p }) {
  const { name } = p;
  const bat = row(BAT, p.bat), bowl = row(BOWL, p.bowl);
  const bowlsMore = (bowl?.wickets ?? 0) * 25 > (bat?.runs ?? 0);
  const [view, setView] = useState(bowlsMore ? "bowling" : "batting");

  const team = p.seasons.at(-1)[1];
  const c = teamColors(team);
  const teams = [...new Set(p.seasons.map((s) => s[1]))];
  const matches = p.seasons.reduce((n, s) => n + s[2], 0);
  const batting = view === "batting";
  const phases = batting ? p.bat_phase : p.bowl_phase;
  const best = batting ? p.best_innings : p.best_spells;
  const outs = Object.entries(p.out);
  const against = p.against.filter((a) => (batting ? a[2] : a[5]));
  const awards = `${p.awards} player of the match award${p.awards === 1 ? "" : "s"}`;

  return (
    <>
      <header className="banner player" style={{ background: c.kit, color: c.ink, borderColor: c.trim }}>
        <div className="wrap">
          <div>
            <h1>{fullName(name)}</h1>
            <p>{matches} {matches === 1 ? "match" : "matches"}, {p.seasons[0][0]}{p.seasons.length > 1 ? ` to ${p.seasons.at(-1)[0]}` : ""}. {awards}. {p.catches} {p.catches === 1 ? "catch" : "catches"}{p.stumpings ? ` and ${p.stumpings} stumpings` : ""}.</p>
            <p className="played-for">{teams.map((t) => <a key={t} href={link("teams", t)}>{t}</a>)}</p>
          </div>
          <Shirt big name={name} team={team} value={bowlsMore ? bowl.wickets : bat?.runs ?? 0} />
        </div>
      </header>
      <div className="wrap" key={view}>
        {bat && bowl && (
          <div className="controls">
            {["batting", "bowling"].map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{v === "batting" ? "Batting" : "Bowling"}</button>)}
          </div>
        )}
        {batting && bat && <Numbers items={[["Runs", num(bat.runs)], ["Average", bat.average ?? "Never out"], ["Strike rate", bat.strike_rate], ["Highest", bat.highest], ["100s", bat.hundreds], ["50s", bat.fifties], ["Fours", bat.fours], ["Sixes", bat.sixes]]} />}
        {!batting && bowl && <Numbers items={[["Wickets", bowl.wickets], ["Economy", bowl.economy], bowl.average && ["Average", bowl.average], bowl.strike_rate && ["Strike rate", bowl.strike_rate], bowl.wickets && ["Best", bowl.best_figures], ["5 wickets", bowl.five_wickets]].filter(Boolean)} />}
        {!bat && !bowl && <p className="lead">Picked in the side, but never batted or bowled.</p>}

        {(bat || bowl) && <>
          <section>
            <h2>{batting ? "Runs" : "Wickets"} each season</h2>
            <SeasonBars label={`${view} each season`} rows={p.seasons.map(([season, t, , runs, wickets]) => ({ season, value: batting ? runs : wickets, color: teamColors(t).seat, trim: teamColors(t).trim, note: t }))} />
            {teams.length > 1 && <p className="note team-notes">{teams.map((t) => <span key={t} className="team-tag"><i style={{ background: teamColors(t).seat }} />{t}</span>)}</p>}
          </section>
          <div className="two">
            <section>
              <h2>{batting ? "How fast, and when" : "When they bowl"}</h2>
              {phases.map((x, i) => {
                const rate = batting ? per(x[0], x[1], 100) : per(x[0], x[1], 6);
                return <Meter key={i} label={PHASES[i]} value={Number(rate) || 0} max={Math.max(...phases.map((y) => (y[1] ? ((batting ? 100 : 6) * y[0]) / y[1] : 0)))} color={c.seat} text={batting ? `${rate}` : `${rate} an over, ${x[2]} wkts`} />;
              })}
              <Usual rows={phases} usual={p.usual?.[batting ? "bat" : "bowl"]} batting={batting} />
            </section>
            {batting && outs.length > 0 && <section>
              <h2>How they get out</h2>
              {outs.map(([how, n]) => <Meter key={how} label={how[0].toUpperCase() + how.slice(1)} value={n} max={outs[0][1]} color={c.seat} />)}
            </section>}
            {!batting && best.length > 0 && <Best rows={best} title="Best bowling" />}
          </div>
          {batting && best.length > 0 && <Best rows={best} title="Best innings" />}
          {p.impact && <Impact p={p} color={c.seat} />}
          {p.alike?.[batting ? "bat" : "bowl"] && <Alike rows={p.alike[batting ? "bat" : "bowl"]} kind={batting ? "bat" : "bowl"} name={fullName(name)} />}
          {batting && p.partners.length > 0 && <section><h2>Favourite partners</h2>{p.partners.map(([other, runs, , times, best]) => <Meter key={other} label={<a href={link("players", other)}>{fullName(other)}</a>} value={runs} max={p.partners[0][1]} color={c.seat} text={`${num(runs)} in ${times}, best ${best}`} />)}<p className="note">Runs together, times together and their best stand. <a href={link("partnerships")}>The biggest partnerships ever</a>.</p></section>}
          <Rivals p={p} batting={batting} color={c.seat} />
          <section>
            <h2>Against each team</h2>
            <div className="scroll"><table>
              <thead><tr><th>Team</th>{(batting ? ["Runs", "Balls", "Out", "Average", "Strike rate"] : ["Wickets", "Balls", "Runs", "Economy"]).map((h) => <th key={h} className="n">{h}</th>)}</tr></thead>
              <tbody>{against.map(([t, r, b, o, w, bb, rc]) => (
                <tr key={t}>
                  <th scope="row"><a className="team-tag" href={link("teams", t)}><i style={{ background: teamColors(t).seat }} />{t}</a></th>
                  {(batting ? [r, b, o, per(r, o, 1), per(r, b, 100)] : [w, bb, rc, per(rc, bb, 6)]).map((v, i) => <td key={i} className="n">{v}</td>)}
                </tr>
              ))}</tbody>
            </table></div>
          </section>
        </>}
      </div>
    </>
  );
}

function Usual({ rows, usual, batting }) {
  if (!usual) return null;
  const words = ["the powerplay", "the middle overs", "the last five overs"];
  const gaps = rows.map((r, i) => ({ i, balls: r[1], by: batting ? r[0] - usual[i] : usual[i] - r[0] })).filter((g) => g.balls >= 60);
  if (!gaps.length) return <p className="note">{batting ? "Strike rate: runs per 100 balls." : "Runs an over."}</p>;
  const best = gaps.reduce((a, b) => (b.by > a.by ? b : a));
  return <p className="note">{batting ? "Strike rate: runs per 100 balls. " : ""}{best.by > 0 ? `Best in ${words[best.i]}: ${best.by} ${batting ? "more runs than usual" : "runs saved"} from ${best.balls} balls.` : `${batting ? "Scored slower" : "Went for more"} than usual at every stage.`} <a href={link("stages")}>Compare all specialists</a>.</p>;
}

function Impact({ p, color }) {
  const { wins, bat, bowl, rank, of, best, seasons } = p.impact;
  const most = Math.max(...seasons.map((s) => Math.abs(s[1])), 0.1);
  return (
    <section>
      <h2>Winning matches</h2>
      <p className="lead"><strong>{signed(wins, 1)} extra wins</strong>, ranked {rank} of {of}. That is {signed(bat, 1)} with the bat and {signed(bowl, 1)} with the ball. <a href={link("winners")}>What this means</a>.</p>
      <ol className="swing" aria-label="Extra wins each season">{seasons.map(([y, v]) => <li key={y} title={`${y}: ${signed(v, 2)}`}><span><i className={v < 0 ? "down" : ""} style={{ height: `${(50 * Math.abs(v)) / most}%`, background: v < 0 ? "#7b9789" : color }} /></span><small>{String(y).slice(2)}</small></li>)}</ol>
      {best.length > 0 && <p className="note">Biggest single matches: {best.slice(0, 3).map(([v, , other, id, , date], i) => <span key={id}>{i ? ", " : ""}<a href={link("matches", id)}>+{v} against {other}, {shortDate(date)}</a></span>)}.</p>}
    </section>
  );
}

function Alike({ rows, kind, name }) {
  return (
    <section>
      <h2>Who plays most like {name}?</h2>
      <ol className="best-list alike">{rows.map(([other, share]) => <li key={other}><a href={link("players", other)}><b>{fullName(other)}</b></a><span>{alikeText(kind, share)}</span></li>)}</ol>
      <p className="note">Closest first, by when they {kind === "bat" ? "bat, how fast they score, how they score and how long they last" : "bowl, what they go for and how they take wickets"}, compared with others in the same seasons. It is about style, not how good they are.</p>
    </section>
  );
}

function Rivals({ p, batting, color }) {
  const rows = batting ? [...p.faced].sort((a, b) => b[3] - a[3] || a[1] - b[1]).slice(0, 6) : p.top_victims;
  if (!rows.length || !rows[0][3]) return null;
  return (
    <section>
      <h2>{batting ? "Bowlers who get them out" : "Batters they get out"}</h2>
      {rows.filter((r) => r[3]).map(([other, runs, balls, outs]) => <Meter key={other} label={<a href={batting ? link("duels", p.name, other) : link("duels", other, p.name)}>{fullName(other)}</a>} value={outs} max={rows[0][3]} color={color} text={`${outs} (${runs} off ${balls})`} />)}
      <p className="note">Times out, then runs and balls between them. Pick a name for the full contest.</p>
    </section>
  );
}

function Best({ rows, title }) {
  return (
    <section>
      <h2>{title}</h2>
      <ol className="best-list">
        {rows.map(([date, t, score, balls]) => <li key={date + t}><b>{score}</b><span>{balls ? `from ${balls} balls ` : ""}against {t}<br />{shortDate(date)}</span></li>)}
      </ol>
    </section>
  );
}
