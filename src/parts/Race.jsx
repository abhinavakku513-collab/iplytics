import { useEffect, useMemo, useState } from "react";
import { raceFrames } from "../players";
import { teamColors, num } from "../teams";
import { fullName } from "../names";
import { calm, link } from "../route";

const STEP = 1300;

export default function Race({ seasons }) {
  const [kind, setKind] = useState("batting");
  const [at, setAt] = useState(seasons.length - 1);
  const [playing, setPlaying] = useState(false);
  const frames = useMemo(() => raceFrames(seasons, kind), [seasons, kind]);
  const running = playing && at < seasons.length - 1;
  const { season, top } = frames[at];
  const max = top[0].value;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setAt(at + 1), STEP);
    return () => clearTimeout(t);
  }, [running, at]);

  const play = () => {
    if (running) return setPlaying(false);
    if (at === seasons.length - 1) setAt(0);
    setPlaying(true);
  };

  // Rows keep a fixed order in the page and slide to their place, so overtakes are visible.
  const rows = [...top.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name));
  return (
    <div className="race">
      <div className="controls">
        <button className="ball-button" onClick={play}>{running ? "Pause" : "Play the race"}</button>
        <select aria-label="What to race" value={kind} onChange={(e) => { setKind(e.target.value); setPlaying(false); }}>
          <option value="batting">Career runs</option>
          <option value="bowling">Career wickets</option>
        </select>
        <input type="range" aria-label="Season" min="0" max={seasons.length - 1} value={at} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }} />
        <output>{season}</output>
      </div>
      <ol className="lanes" style={{ "--step": calm() ? "0ms" : `${STEP * 0.8}ms` }}>
        {rows.map(([place, p]) => {
          const c = teamColors(p.team);
          return (
            <li key={p.name} style={{ transform: `translateY(${place * 100}%)` }}>
              <a href={link("players", p.name)}>{fullName(p.name)}</a>
              <span className="lane"><i style={{ width: `${(100 * p.value) / max}%`, background: c.kit, borderColor: c.trim }} /></span>
              <b>{num(p.value)}</b>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
