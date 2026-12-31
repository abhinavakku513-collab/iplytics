import { useMemo } from "react";
import { GAMES, result } from "../games";
import { useCards } from "../load";
import { PlayerLink } from "../parts/Bits";
import WhatIf from "../parts/WhatIf";
import { signed } from "../impact";
import { fullName } from "../names";
import { ChanceChart, Worm } from "../parts/MatchCharts";
import { link, useTitle } from "../route";
import { shortDate, teamColors } from "../teams";
import { timeline, turningPoints } from "../winchance";

const overs = (balls) => `${Math.floor(balls / 6)}${balls % 6 ? `.${balls % 6}` : ""}`;

function HowOut({ out, people }) {
  if (!out) return "not out";
  const [how, bowler, fielder] = out;
  const b = bowler !== null && <>b {people[bowler]}</>;
  if (how === "caught") return <>c {fielder === null ? "a fielder" : people[fielder]} {b}</>;
  if (how === "stumped") return <>st {fielder === null ? "the keeper" : people[fielder]} {b}</>;
  if (how === "caught and bowled") return <>c and {b}</>;
  if (how === "lbw") return <>lbw {b}</>;
  if (how === "bowled") return b;
  if (how === "run out") return <>run out{fielder === null ? "" : ` (${people[fielder]})`}</>;
  return <>{how} {b}</>;
}

function Innings({ inn, people }) {
  const c = teamColors(inn.team);
  return (
    <section className="innings">
      <h2 style={{ background: c.kit, color: c.ink, borderColor: c.trim }}><span>{inn.team}</span><b>{inn.total}</b><small>{inn.overs} overs</small></h2>
      <div className="scroll"><table>
        <thead><tr><th>Batter</th><th /><th className="n">Runs</th><th className="n">Balls</th><th className="n">4s</th><th className="n">6s</th><th className="n">Strike rate</th></tr></thead>
        <tbody>
          {inn.bat.map(([p, r, b, f, s, out]) => <tr key={p}><th scope="row"><PlayerLink name={people[p]} /></th><td className="how"><HowOut out={out} people={people} /></td><td className="n on">{r}</td><td className="n">{b}</td><td className="n">{f}</td><td className="n">{s}</td><td className="n">{b ? ((100 * r) / b).toFixed(0) : "–"}</td></tr>)}
          <tr><th scope="row">Extras</th><td /><td className="n">{inn.extras}</td><td colSpan="4" /></tr>
        </tbody>
      </table></div>
      {inn.falls.length > 0 && <p className="note">Wickets fell at {inn.falls.map(([n, r, o, p]) => `${n}-${r} (${people[p]}, ${o})`).join(", ")}.</p>}
      <div className="scroll"><table>
        <thead><tr><th>Bowler</th><th className="n">Overs</th><th className="n">Maidens</th><th className="n">Runs</th><th className="n">Wickets</th><th className="n">Economy</th><th className="n">Dots</th></tr></thead>
        <tbody>{inn.bowl.map(([p, b, m, r, w, d]) => <tr key={p}><th scope="row"><PlayerLink name={people[p]} /></th><td className="n">{overs(b)}</td><td className="n">{m}</td><td className="n">{r}</td><td className="n on">{w}</td><td className="n">{b ? ((6 * r) / b).toFixed(1) : "–"}</td><td className="n">{d}</td></tr>)}</tbody>
      </table></div>
    </section>
  );
}

function Turning({ line, teams }) {
  return (
    <section>
      <h2>Overs that turned it</h2>
      <ol className="turning">
        {turningPoints(line).map((o) => {
          const up = o.to > o.from ? 0 : 1;
          const share = (p) => Math.round(100 * (up ? 1 - p : p));
          return (
            <li key={o.order}>
              <b style={{ color: teamColors(teams[up]).seat }}>+{share(o.to) - share(o.from)}</b>
              <span><strong>{teams[up]}</strong>, from {share(o.from)}% to {share(o.to)}%<br />Over {o.over} of {teams[o.innings - 1]}&apos;s innings: {o.runs} runs, {o.wickets} {o.wickets === 1 ? "wicket" : "wickets"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Best({ rows, people }) {
  const most = rows[0][1] + rows[0][2];
  return (
    <section>
      <h2>Who won it</h2>
      <ol className="record-list wide">{rows.slice(0, 5).filter((r) => r[1] + r[2] > 0).map(([p, bat, bowl]) => (
        <li key={p}><b>{signed(bat + bowl)}</b><span><a href={link("players", people[p])}>{fullName(people[p])}</a><span className="lane thin"><i style={{ width: `${(100 * (bat + bowl)) / most}%`, background: "#ead6a3" }} /></span><small>{[Math.round(bat) && `${signed(bat)} batting`, Math.round(bowl) && `${signed(bowl)} bowling`].filter(Boolean).join(", ")}</small></span></li>
      ))}</ol>
      <p className="note">Points of win chance each player added to their own side, ball by ball. <a href={link("winners")}>How this works, and the best ever</a>.</p>
    </section>
  );
}

export default function Match({ id }) {
  const m = GAMES.find((g) => g.id === id);
  const file = useCards(m?.season);
  const card = file?.matches[id];
  const line = useMemo(() => (card?.innings.length ? timeline(card) : []), [card]);
  useTitle(m ? `${m.team1} v ${m.team2}, ${shortDate(m.date)}` : "Match not found");
  if (!m) return <div className="wrap page"><h1>No match at this address</h1><p><a href={link("seasons")}>Browse every season</a></p></div>;
  const near = GAMES.filter((g) => g.season === m.season), at = near.indexOf(m);
  const teams = card ? card.innings.slice(0, 2).map((i) => i.team) : [];
  return (
    <div className="wrap page match">
      <p className="lead"><a href={link("seasons", m.season)}>IPL {m.season}</a>, {m.stage ?? (card?.number ? `match ${card.number}` : "league match")}, {shortDate(m.date)} at <a href={link("grounds", m.venue)}>{m.venue}</a></p>
      <h1 className="score-head">
        {[[m.team1, m.score1], [m.team2, m.score2]].map(([t, s]) => <span key={t} className={t === m.winner ? "won" : ""}><a href={link("teams", t)}>{t}</a> <b>{s || "did not bat"}</b></span>)}
      </h1>
      <p className="outcome">{result(m)}.{card && ` ${card.toss[0]} won the toss and chose to ${card.toss[1]}.`} {m.best_player && <>Player of the match: <PlayerLink name={m.best_player} />.</>}</p>
      {file === undefined && <p className="loading">Loading the scorecard</p>}
      {file === null && <p className="loading">The scorecard could not be loaded. Check your connection and reload the page.</p>}
      {card?.level && line.length > 2 && <>
        <section><h2>Who was winning, ball by ball</h2><ChanceChart line={line} teams={teams} /></section>
        <Turning line={line} teams={teams} />
        {card.impact.length > 0 && <Best rows={card.impact} people={file.people} />}
        <WhatIf card={card} people={file.people} line={line} />
      </>}
      {card && !card.level && <p className="note">There is no win chance for this match because rain changed it or it was not finished.</p>}
      {line.length > 2 && <section><h2>Run by run</h2><Worm line={line} teams={teams} /></section>}
      {card?.innings.map((inn, i) => <Innings key={i} inn={inn} people={file.people} />)}
      <nav className="pager" aria-label="Other matches">
        {near[at - 1] ? <a href={link("matches", near[at - 1].id)}>Previous match<br /><strong>{near[at - 1].team1} v {near[at - 1].team2}</strong></a> : <span />}
        {near[at + 1] && <a href={link("matches", near[at + 1].id)}>Next match<br /><strong>{near[at + 1].team1} v {near[at + 1].team2}</strong></a>}
      </nav>
    </div>
  );
}
