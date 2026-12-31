import { useMemo, useState } from "react";
import { fullName } from "../names";
import { CHOICES, OUTCOMES, delivered, replay } from "../winchance";
import { shortNote } from "../impact";

const face = (b) => (b.wicket ? "W" : b.scored === 0 ? "." : b.scored);

// Change what happened on any ball. Every other ball stays as it really was.
export default function WhatIf({ card, people, line }) {
  const innings = useMemo(() => card.innings.slice(0, 2).map(delivered), [card]);
  // The three balls that moved the win chance most are offered first.
  const key = useMemo(() => {
    const first = innings[0].length;
    return line.slice(1).map((b, i) => ({ k: i < first ? 0 : 1, i: i < first ? i : i - first, by: Math.abs(b.chance - line[i].chance) }))
      .filter((x) => innings[x.k][x.i] && !innings[x.k][x.i].extra).sort((a, b) => b.by - a.by).slice(0, 3);
  }, [innings, line]);
  const [at, setAt] = useState({ k: key[0]?.k ?? 1, i: key[0]?.i ?? 0 });
  const [edits, setEdits] = useState({});
  const ball = innings[at.k][at.i];
  const over = innings[at.k].filter((b) => b.over === ball.over);
  const overs = [...new Set(innings[at.k].map((b) => b.over))];
  const real = ball.wicket ? "w" : ball.scored === 0 ? "." : String(ball.scored);
  const id = `${at.k}-${at.i}`, now = edits[id] ?? real;
  const changed = Object.keys(edits).length;
  const end = replay(card, edits);
  const set = (value) => setEdits((e) => { const next = { ...e, [id]: value }; if (value === real) delete next[id]; return next; });
  const who = (b) => `${fullName(people[b.bowler])} to ${fullName(people[b.batter])}`;
  const [first] = card.innings.map((i) => i.team);
  const flipped = changed > 0 && end.winner && end.winner !== card.winner;

  return (
    <section className="what-if">
      <h2>What if?</h2>
      <p className="lead">Change any ball and see how the match ends if everything else stays the same.</p>
      <div className="controls" role="group" aria-label="Balls that mattered most">
        {key.map((x) => { const b = innings[x.k][x.i]; return <button key={`${x.k}-${x.i}`} aria-pressed={x.k === at.k && x.i === at.i} onClick={() => setAt({ k: x.k, i: x.i })}>{b.over}.{b.ball}, {who(b)}: {b.wicket ? "wicket" : shortNote(b.scored)}</button>; })}
      </div>
      <div className="controls">
        <select aria-label="Innings" value={at.k} onChange={(e) => setAt({ k: Number(e.target.value), i: 0 })}>{card.innings.slice(0, 2).map((i, k) => <option key={k} value={k}>{i.team} batting</option>)}</select>
        <select aria-label="Over" value={ball.over} onChange={(e) => setAt({ k: at.k, i: innings[at.k].find((b) => b.over === Number(e.target.value)).i })}>{overs.map((o) => <option key={o} value={o}>Over {o + 1}</option>)}</select>
        <span className="over-balls" role="group" aria-label="Ball">{over.map((b) => { const e = edits[`${at.k}-${b.i}`]; return <button key={b.i} className={e ? "changed" : ""} disabled={b.extra} title={b.extra ? "Wide or no-ball" : undefined} aria-label={`Ball ${b.over}.${b.ball}: ${b.extra ? "wide or no-ball" : OUTCOMES[e] ?? face(b)}`} aria-pressed={b.i === at.i} onClick={() => setAt({ k: at.k, i: b.i })}>{b.extra ? `${b.scored}x` : e ? (e === "w" ? "W" : e) : face(b)}</button>; })}</span>
      </div>
      {!ball.extra && <div className="controls outcomes" role="group" aria-label="What happens on this ball">
        <span>{who(ball)}, really {ball.wicket ? "a wicket" : shortNote(ball.scored)}. Make it:</span>
        {CHOICES.map((k) => <button key={k} aria-pressed={now === k} onClick={() => set(k)}>{OUTCOMES[k]}</button>)}
      </div>}
      <p className={flipped ? "ending flipped" : "ending"} aria-live="polite">
        {!changed ? "Pick a different outcome for this ball." : <><strong>{end.text}.</strong>{" "}
          {flipped ? "That turns the result around." : end.winner ? "Same winner." : end.tied ? "" : `Their chance from there would be ${end.chance > .99 ? "over 99" : end.chance < .01 ? "under 1" : Math.round(100 * end.chance)}%.`}
          {" "}{first} {card.innings[0].runs === end.target - 1 ? "still make" : "now make"} {end.target - 1}; the chase reaches {end.runs}/{end.wickets}.</>}
      </p>
      {changed > 0 && <button onClick={() => setEdits({})}>Put {changed === 1 ? "it" : `all ${changed} balls`} back</button>}
    </section>
  );
}
