import { lazy, Suspense, useState } from "react";
import stats from "../data/stats.json";
import { GAMES } from "../games";
import Stadium from "../parts/Stadium";
import { link, useTitle } from "../route";
import { num, teamColors } from "../teams";

const Race = lazy(() => import("../parts/Race"));
const { meta, seasons, facts, teams } = stats;
const YEARS = seasons.map((s) => s.season);

const OVER = [
  [`${facts.toss_win_match_pct}%`, "of decided matches are won by the side that wins the toss. A coin flip would be 50%."],
  [`${facts.field_first_pct}%`, "of captains who win the toss choose to field first."],
  [facts.powerplay_rate, "runs an over are scored in the powerplay, overs 1 to 6."],
  [facts.death_rate, "runs an over are scored in the last five overs."],
  [facts.top_venues[0].matches, `matches have been played at ${facts.top_venues[0].name}, the busiest ground. ${facts.top_venues[1].name} is next with ${facts.top_venues[1].matches}.`],
  [num(facts.top_scorer.runs), `runs by ${facts.top_scorer.name} in ${facts.top_scorer.matches} matches. Nobody has more.`],
];

const last = [...GAMES].reverse().find((m) => m.stage === "Final") ?? GAMES.at(-1);
const ONLY = [
  [link("winners"), "Who really wins matches", "Every ball since 2008, scored by how much it changed the result."],
  [link("matches", last.id), "Rewrite a final", `Change one ball of ${last.team1} v ${last.team2} and see who wins.`],
  [link("predict"), "Has anyone won from here?", "Set any score and find every side that was in the same spot."],
  [link("playoffs"), "Replay a playoff race", "Go back to any day of any season and see who was still in it."],
  [link("stages"), "Death-over specialists", "The best with bat and ball in each part of the innings."],
  [link("quiz"), "Today's quiz", "One mystery player a day. Six clues."],
];

function Over() {
  const [ball, setBall] = useState(0);
  return (
    <section className="wrap over">
      <h2>Six things in one over</h2>
      <div className="balls" role="group" aria-label="Choose a ball">
        {OVER.map((_, i) => <button key={i} aria-label={`Ball ${i + 1}`} aria-pressed={ball === i} onClick={() => setBall(i)}><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" /></button>)}
      </div>
      <p className="fact" key={ball} aria-live="polite"><strong>{OVER[ball][0]}</strong><span>{OVER[ball][1]}</span></p>
    </section>
  );
}

export default function Home() {
  useTitle();
  return (
    <>
      <section className="wrap hero">
        <h1>{num(meta.matches)} matches.<br />Every one has a seat.</h1>
        <p>Each seat is an IPL match, coloured by who won. The front row is {meta.first_season} and the back row is {meta.last_season}. Point at a seat to see the match, click to open it, or pick a team to light up its wins.</p>
      </section>
      <Stadium teams={Object.values(teams)} />
      <section className="wrap">
        <h2>The race to the top</h2>
        <p className="lead">Watch the career leaders change, season by season.</p>
        <Suspense fallback={<div className="race loading">Loading the race</div>}><Race seasons={YEARS} /></Suspense>
      </section>
      <Over />
      <section className="wrap">
        <h2>Beyond the scorecard</h2>
        <ul className="only">{ONLY.map(([to, title, text]) => <li key={title}><a href={to}><strong>{title}</strong><span>{text}</span></a></li>)}</ul>
      </section>
      <section className="wrap">
        <h2>Season by season</h2>
        <p className="lead">Matches now average {Math.round(seasons.at(-1).avg_runs_per_match)} runs. In {meta.first_season} it was {Math.round(seasons[0].avg_runs_per_match)}.</p>
        <div className="scroll">
          <table>
            <thead><tr><th>Season</th><th>Champions</th><th>Most runs</th><th>Most wickets</th><th className="n">Runs per match</th><th className="n">Sixes</th></tr></thead>
            <tbody>
              {[...seasons].reverse().map((s) => (
                <tr key={s.season}>
                  <th scope="row"><a href={link("seasons", s.season)}>{s.season}</a></th>
                  <td>{s.champion ? <a className="team-tag" href={link("teams", s.champion)}><i style={{ background: teamColors(s.champion).seat }} />{s.champion}</a> : "Still being played"}</td>
                  <td><a href={link("players", s.top_batsman.name)}>{s.top_batsman.name}</a> {s.top_batsman.runs}</td>
                  <td><a href={link("players", s.top_bowler.name)}>{s.top_bowler.name}</a> {s.top_bowler.wickets}</td>
                  <td className="n">{Math.round(s.avg_runs_per_match)}</td>
                  <td className="n">{num(s.sixes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
