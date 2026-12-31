import { useState } from "react";
import stats from "../data/stats.json";
import model from "../data/model.json";
import { predictMatch } from "../predict";
import LiveChance from "../parts/LiveChance";
import { calm, link, useTitle } from "../route";
import { teamColors } from "../teams";

const TEAMS = Object.values(stats.teams).filter((t) => t.active).map((t) => t.name);
const GROUNDS = stats.venues.filter((v) => v.last_season >= stats.meta.last_season - 2);
const T = model.test;

export default function Predict() {
  useTitle("Predict");
  const [form, setForm] = useState({ team1: TEAMS[0], team2: TEAMS[1], venue: GROUNDS[0].name, toss_winner: TEAMS[0], toss_decision: "field" });
  const [toss, setToss] = useState({ turns: 0, landed: true });
  const result = predictMatch(model, form, stats.h2h, stats.venues);
  const share = result.winner === form.team1 ? result.winner_prob : result.loser_prob;
  const sides = [[form.team1, share], [form.team2, 100 - share]];

  // Choosing the team on the other side swaps the two, and the toss winner is always one of them.
  const pick = (key, team) => setForm((f) => {
    const other = key === "team1" ? "team2" : "team1";
    const next = { ...f, [key]: team, [other]: f[other] === team ? f[key] : f[other] };
    return { ...next, toss_winner: [next.team1, next.team2].includes(f.toss_winner) ? f.toss_winner : team };
  });

  const flip = () => {
    const heads = Math.random() < 0.5;
    // An even number of half turns shows team 1, an odd number shows team 2.
    setToss((t) => ({ landed: false, turns: t.turns + 8 + ((t.turns + (heads ? 0 : 1)) % 2) }));
    setTimeout(() => {
      setForm((f) => ({ ...f, toss_winner: heads ? f.team1 : f.team2 }));
      setToss((t) => ({ ...t, landed: true }));
    }, calm() ? 0 : 1500);
  };

  return (
    <div className="wrap page">
      <h1>Predict a match</h1>
      <div className="face-off">
        {sides.map(([team, chance], i) => {
          const c = teamColors(team);
          return (
            <div key={i} className="half" style={{ background: c.kit, color: c.ink, borderColor: c.trim, flexGrow: chance }}>
              <strong>{chance}%</strong>
              <span>{team}</span>
            </div>
          );
        })}
      </div>
      <p className="lead" aria-live="polite">{result.confidence === "nearly even" ? "Nearly even." : `${result.winner} are ${result.confidence}s.`} {form.toss_winner} won the toss and chose to {form.toss_decision}.</p>

      <div className="two">
        <div className="form">
          {["team1", "team2"].map((key, i) => (
            <label key={key}>Team {i + 1}<select value={form[key]} onChange={(e) => pick(key, e.target.value)}>{TEAMS.map((t) => <option key={t}>{t}</option>)}</select></label>
          ))}
          <label>Ground<select value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })}>{GROUNDS.map((v) => <option key={v.name}>{v.name}</option>)}</select></label>
          <label>The toss winner will<select value={form.toss_decision} onChange={(e) => setForm({ ...form, toss_decision: e.target.value })}><option value="field">field first</option><option value="bat">bat first</option></select></label>
        </div>
        <div className="toss">
          <div className={toss.landed ? "coin" : "coin up"} aria-hidden="true">
            <div style={{ transform: `rotateX(${toss.turns * 180}deg)` }}>
              {[form.team1, form.team2].map((t, i) => <span key={i} style={{ background: teamColors(t).kit, color: teamColors(t).ink, borderColor: teamColors(t).trim }}>{t.split(" ").map((w) => w[0]).join("")}</span>)}
            </div>
          </div>
          <button className="ball-button" onClick={flip} disabled={!toss.landed}>Toss the coin</button>
          <label>Or choose who won it<select value={form.toss_winner} disabled={!toss.landed} onChange={(e) => {
            setForm({ ...form, toss_winner: e.target.value });
            setToss((t) => ({ ...t, turns: t.turns + ((t.turns % 2 === 0) === (e.target.value === form.team1) ? 0 : 1) }));
          }}><option>{form.team1}</option><option>{form.team2}</option></select></label>
        </div>
      </div>
      <ul className="factors">{result.key_factors.map((f) => <li key={f}>{f}</li>)}</ul>
      {T && (
        <p className="honest"><strong>{T.accuracy}%</strong>
          <span>How often it was right on {T.matches} matches from {T.seasons[0]} to {T.seasons.at(-1)}, using only earlier seasons each time. {T.accuracy < 53 ? "That is no better than a coin flip. IPL teams are so evenly matched that past results say little about the next one, so enjoy it, but do not bet on it." : "T20 results are hard to predict, so treat this as a guide."}</span></p>
      )}

      <LiveChance />

      <h2>Who wins the title in {model.next_season}?</h2>
      <p className="lead">Chances from 20,000 simulated seasons. {model.season_started ? "They use each team's current rating, not this season's points table." : "They do not know about auctions or squad changes."}</p>
      <ol className="title-race">
        {model.title_chances.map((t) => {
          const c = teamColors(t.team);
          return (
            <li key={t.team}>
              <a href={link("teams", t.team)}>{t.team}</a>
              <span className="lane"><i style={{ width: `${(100 * t.champion_probability) / model.title_chances[0].champion_probability}%`, background: c.kit, borderColor: c.trim }} /></span>
              <b>{t.champion_probability}%</b>
            </li>
          );
        })}
      </ol>

      <h2>Would it have picked past champions?</h2>
      <p className="lead">Where the model ranked the eventual winner before each season began. It put them first in {model.title_history.filter((h) => h.rank === 1).length} of {model.title_history.length} seasons.</p>
      <div className="scroll"><table>
        <thead><tr><th>Season</th><th>Champions</th><th className="n">Ranked before the season</th><th className="n">Chance given</th></tr></thead>
        <tbody>{[...model.title_history].reverse().map((h) => (
          <tr key={h.season}><th scope="row">{h.season}</th><td><a className="team-tag" href={link("teams", h.champion)}><i style={{ background: teamColors(h.champion).seat }} />{h.champion}</a></td><td className="n">{h.rank} of {h.teams}</td><td className="n">{h.probability}%</td></tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
