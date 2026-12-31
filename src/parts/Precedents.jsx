import { useState } from "react";
import stats from "../data/stats.json";
import { GAMES } from "../games";
import { useTracks } from "../load";
import { link } from "../route";
import { shortDate, teamColors } from "../teams";
import { precedents } from "../winchance";

// What really happened to sides in nearly the same position.
export default function Precedents({ state }) {
  const [open, setOpen] = useState(false);
  const tracks = useTracks(open);
  if (!open) return <section><h2>Has anyone won from here?</h2><p className="lead">Look through every match for sides in nearly the same position.</p><button className="ball-button" onClick={() => setOpen(true)}>Find them</button></section>;
  if (tracks === undefined) return <section><h2>Has anyone won from here?</h2><p className="note">Looking through every match</p></section>;
  if (!tracks) return <section><h2>Has anyone won from here?</h2><p className="note">The matches could not be loaded. Reload the page to try again.</p></section>;
  const rows = precedents(tracks, state).map((r) => {
    const m = GAMES.find((g) => g.id === r.id);
    const side = state.innings === 1 ? m.team1 : m.team2;
    return { ...r, m, side, other: side === m.team1 ? m.team2 : m.team1, won: m.winner === side };
  });
  const won = rows.filter((r) => r.won).length;
  const recent = rows.filter((r) => r.m.season > stats.meta.last_season - 4), lately = recent.filter((r) => r.won).length;
  const shown = [...rows.filter((r) => r.won).slice(0, 5), ...rows.filter((r) => !r.won).slice(0, 5)];
  return (
    <section aria-live="polite">
      <h2>Has anyone won from here?</h2>
      {!rows.length ? <p className="lead">No side has been in a position like this one. You are on your own.</p> : <>
        <p className="lead"><strong>{won ? `Yes. ${won} of the ${rows.length} sides` : `No. None of the ${rows.length} sides`}</strong> in nearly this position went on to win.{recent.length >= 5 && ` Since ${stats.meta.last_season - 3} it is ${lately} of ${recent.length}.`}</p>
        <span className="split precedent" aria-hidden="true">{rows.length <= 400 && [...rows].sort((a, b) => b.won - a.won).map((r) => <i key={r.id} className={r.won ? "won" : ""} />)}</span>
        <ul className="record-list wide">{shown.map((r) => (
          <li key={r.id}><b>{r.won ? "Won" : "Lost"}</b><span><span className="team-tag"><i style={{ background: teamColors(r.side).seat }} />{r.side}</span><br />
            <small>{state.innings === 2 ? `needed ${r.need} with ${r.wickets} ${r.wickets === 1 ? "wicket" : "wickets"} left` : `were ${r.runs}/${10 - r.wickets} and made ${r.final}`}, against {r.other}, <a href={link("matches", r.id)}>{shortDate(r.m.date)}</a></small></span></li>
        ))}</ul>
        <p className="note">Same number of balls left, {state.innings === 2 ? "runs needed" : "score"} within {Math.max(...rows.map((r) => r.off)) > 5 ? "10" : "5"}, and wickets within one. Scoring is faster than it used to be, so the older results can look worse than the win chance above.</p>
      </>}
    </section>
  );
}
