import { useId, useState } from "react";
import names from "../data/player_names.json";
import { usePlayer } from "../load";
import Shirt from "../parts/Shirt";
import { fullName } from "../names";
import { POOL, answerFor, figures, today } from "../quiz";
import { link, slug, useTitle } from "../route";
import { num, teamColors } from "../teams";

const KEY = "iplytics-quiz";
const TRIES = 6;
// Private windows can refuse storage. The quiz still works, it just forgets.
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const store = (value) => { try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* nothing to do */ } };

function clues(name, page) {
  const { bat, bowl } = figures(name);
  const years = page.seasons.map((s) => s[0]), teams = [...new Set(page.seasons.map((s) => s[1]))];
  const bowler = (bowl?.wickets ?? 0) * 25 > bat.runs;
  const batting = <>{num(bat.runs)} runs at a strike rate of {Math.round(bat.strike_rate)}, with {bat.sixes} sixes</>;
  const bowling = bowl?.balls >= 60 ? <>{bowl.wickets} wickets, going for {bowl.economy.toFixed(1)} an over</> : <>Has hardly bowled</>;
  return [
    <>{bat.matches} matches, between {years[0]} and {years.at(-1)}</>,
    bowler ? bowling : batting,
    bowler ? batting : bowling,
    <>Best {bowler ? `bowling: ${bowl.best_figures}` : `score: ${bat.highest}`}. Player of the match {page.awards} {page.awards === 1 ? "time" : "times"}</>,
    <span className="clue-teams">{teams.map((t) => <span key={t} className="team-tag"><i style={{ background: teamColors(t).seat }} />{t}</span>)}</span>,
    <>Initials: {fullName(name).replace(/ \(.*\)/, "").split(" ").map((w) => w[0]).join(" ")}</>,
  ];
}

export default function Quiz() {
  useTitle("Daily IPL quiz");
  const day = today();
  const [extra, setExtra] = useState(null);
  const daily = extra === null;
  const key = daily ? `day${day}` : `extra${extra}`;
  return (
    <div className="wrap page">
      <h1>Who is it?</h1>
      <p className="lead">{daily ? `Quiz ${day}. One IPL player a day, the same for everyone.` : "A practice round. It does not change your streak."} You have six guesses, and every wrong one gives you another clue.</p>
      <Round key={key} answer={answerFor(key)} day={daily ? day : null} onMore={() => setExtra(Math.floor(Math.random() * 1e9))} onDaily={daily ? null : () => setExtra(null)} />
    </div>
  );
}

function Round({ answer, day, onMore, onDaily }) {
  const page = usePlayer(slug(answer));
  const id = useId();
  const [record, setRecord] = useState(saved);
  const [guesses, setGuesses] = useState(() => (day && record.day === day ? record.guesses : []));
  const [text, setText] = useState("");
  const [copied, setCopied] = useState("");
  const won = guesses.includes(answer), over = won || guesses.length >= TRIES;
  if (!page) return <p className="loading">{page === null ? "The quiz could not be loaded. Reload the page to try again." : "Choosing a player"}</p>;
  const list = clues(answer, page);

  const guess = (name) => {
    const next = [...guesses, name], right = name === answer;
    setGuesses(next);
    setText("");
    if (!day) return;
    const finished = right || next.length >= TRIES;
    const value = { ...record, day, guesses: next };
    if (finished) {
      value.streak = right ? (record.won === day - 1 ? (record.streak ?? 0) : 0) + 1 : 0;
      value.best = Math.max(record.best ?? 0, value.streak);
      if (right) value.won = day;
    }
    setRecord(value);
    store(value);
  };
  const typed = names.find((n) => fullName(n).toLowerCase() === text.trim().toLowerCase() || n.toLowerCase() === text.trim().toLowerCase());
  const submit = (e) => { e.preventDefault(); if (typed && !guesses.includes(typed)) guess(typed); };
  const share = async () => {
    const line = guesses.map((g) => (g === answer ? "🟢" : "🔴")).join("");
    const words = `IPLytics quiz ${day}: ${won ? `${guesses.length}/${TRIES}` : `X/${TRIES}`}\n${line}\n${window.location.origin}/quiz`;
    try { await navigator.clipboard.writeText(words); setCopied("Copied. Paste it anywhere."); } catch { setCopied(words); }
  };

  return (
    <>
      <div className="quiz">
        <Shirt name={over ? answer : "?"} team={over ? page.seasons.at(-1)[1] : ""} value={over ? page.seasons.reduce((n, s) => n + s[2], 0) : "?"} />
        <ol className="clues" aria-live="polite">
          {list.map((c, i) => <li key={i} className={over || i <= guesses.length ? "" : "hidden"}><b>{i + 1}</b><span>{over || i <= guesses.length ? c : "Another clue after your next guess"}</span></li>)}
        </ol>
      </div>
      {!over && (
        <form className="controls" onSubmit={submit}>
          <input type="search" list={id} aria-label="Your guess" placeholder="Type a player's name" value={text} onChange={(e) => setText(e.target.value)} />
          <datalist id={id}>{names.map((n) => <option key={n} value={fullName(n)} />)}</datalist>
          <button className="ball-button" disabled={!typed || guesses.includes(typed)}>Guess</button>
          <button type="button" onClick={() => guess("")}>Skip for another clue</button>
        </form>
      )}
      {guesses.length > 0 && <ul className="guesses" aria-label="Your guesses">{guesses.map((g, i) => <li key={i} className={g === answer ? "right" : ""}>{g ? fullName(g) : "Skipped"}</li>)}</ul>}
      {over && (
        <section className="quiz-end" aria-live="polite">
          <h2>{won ? `Got it in ${guesses.length}` : "Out of guesses"}</h2>
          <p className="lead">It was <a href={link("players", answer)}>{fullName(answer)}</a>.{day && ` Streak: ${record.streak ?? 0}. Best: ${record.best ?? 0}. A new player arrives at midnight.`}</p>
          <div className="controls">
            {day && <button className="ball-button" onClick={share}>Copy your result</button>}
            <button onClick={onMore}>Practise with another player</button>
            {onDaily && <button onClick={onDaily}>Back to today&apos;s quiz</button>}
            <span className="note" role="status">{copied}</span>
          </div>
        </section>
      )}
      <p className="note">Picked from the {POOL.length} players with at least 50 matches and 1,000 runs or 50 wickets.</p>
    </>
  );
}
