import { useState } from "react";
import Precedents from "./Precedents";
import { battingChance, model } from "../winchance";

const LIMITS = { target: [50, 300], runs: [0, 299], wickets: [0, 9], balls: [0, 119] };

export default function LiveChance() {
  const [s, setS] = useState({ innings: 2, target: 185, runs: 98, wickets: 3, balls: 66 });
  const set = (key) => (e) => setS({ ...s, [key]: Number(e.target.value) });
  const runs = s.innings === 2 ? Math.min(s.runs, s.target - 1) : s.runs;
  const chance = Math.round(100 * battingChance({ innings: s.innings, left: 120 - s.balls, wickets: 10 - s.wickets, runs, target: s.target }));
  const need = s.target - runs, left = 120 - s.balls;
  const over = `${Math.floor(s.balls / 6)}.${s.balls % 6}`;
  const test = model.test;
  const slider = (key, label, value, max = LIMITS[key][1]) => <label key={key}><span>{label}<b>{key === "balls" ? over : value}</b></span><input type="range" min={LIMITS[key][0]} max={max} value={value} onChange={set(key)} /></label>;
  return (
    <section>
      <h2>Win chance from any point in a match</h2>
      <p className="lead">Set the score and see who is on top. This one works: the score and wickets say far more than past results.</p>
      <div className="two live">
        <div className="form">
          <div className="controls">{[[1, "Batting first"], [2, "Chasing"]].map(([n, label]) => <button key={n} aria-pressed={s.innings === n} onClick={() => setS({ ...s, innings: n })}>{label}</button>)}</div>
          {s.innings === 2 && slider("target", "Target", s.target)}
          {slider("runs", "Runs", runs, s.innings === 2 ? s.target - 1 : 299)}
          {slider("wickets", "Wickets lost", s.wickets)}
          {slider("balls", "Overs bowled", s.balls)}
        </div>
        <div className="live-out" aria-live="polite">
          <strong>{chance > 99 ? ">99" : chance < 1 ? "<1" : chance}%</strong>
          <p>chance for the batting side at {runs}/{s.wickets} after {over} overs{s.innings === 2 ? `, needing ${need} from ${left} ${left === 1 ? "ball" : "balls"}` : ""}.</p>
          <span className="lane"><i style={{ width: `${chance}%`, background: "#ead6a3" }} /></span>
        </div>
      </div>
      <Precedents state={{ innings: s.innings, left, wickets: 10 - s.wickets, runs, target: s.target }} />
      {test && <>
        <h3>How often the favourite went on to win</h3>
        <ul className="stages">{test.stages.map((x) => <li key={x.name}><b>{Math.round(x.accuracy)}%</b><span>{x.name}</span></li>)}</ul>
        <p className="note">Tested on {test.seasons[0]} to {test.seasons.at(-1)}, using only earlier seasons each time. It assumes two typical sides: it does not know who is batting or bowling, or the ground.</p>
      </>}
    </section>
  );
}
