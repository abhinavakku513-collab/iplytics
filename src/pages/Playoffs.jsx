import { useEffect, useMemo, useState } from "react";
import league from "../data/league.json";
import { needs, race } from "../playoffs";
import { calm, link, useTitle } from "../route";
import { shortDate, teamColors } from "../teams";

const YEARS = Object.keys(league).reverse();
// A finished season opens with a quarter of it still to play, when the race is at its best.
const opening = (y) => (league[y].over ? Math.round(league[y].games.length * 0.75) : league[y].games.length);
const show = (p) => (p > 0.99 && p < 1 ? ">99" : p < 0.01 && p > 0 ? "<1" : Math.round(100 * p));

export default function Playoffs({ first }) {
  const start = league[first] ? first : YEARS[0];
  const [year, setYear] = useState(start);
  const [count, setCount] = useState(opening(start));
  const [playing, setPlaying] = useState(false);
  const season = league[year], total = season.games.length;
  useTitle(`IPL ${year} playoff race`);
  const table = useMemo(() => race(season, count), [season, count]);
  const running = playing && count < total;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setCount(count + 1), calm() ? 900 : 450);
    return () => clearTimeout(t);
  }, [running, count]);
  const last = season.games[count - 1];
  const done = season.over && count === total;
  return (
    <div className="wrap page">
      <h1>Playoff race</h1>
      <p className="lead">Who gets into the top four, and what each side still needs. The rest of the season is played out 4,000 times from the table on any day you choose.</p>
      <div className="controls">
        <select aria-label="Season" value={year} onChange={(e) => { setYear(e.target.value); setCount(opening(e.target.value)); setPlaying(false); }}>{YEARS.map((y) => <option key={y} value={y}>IPL {y}{league[y].over ? "" : " (now)"}</option>)}</select>
        <button className="ball-button" onClick={() => { if (running) return setPlaying(false); if (count === total) setCount(1); setPlaying(true); }}>{running ? "Pause" : "Play the season"}</button>
        <input type="range" aria-label="League matches played" min="1" max={total} value={count} onChange={(e) => { setPlaying(false); setCount(Number(e.target.value)); }} />
      </div>
      <p className="race-day"><b>{count}</b> of {season.over ? total : Math.max(total, Math.round((season.each * season.teams.length) / 2))} league matches played{last ? `, up to ${shortDate(last[1])}` : ""}</p>
      <ol className="race-table">
        {table.map((t, k) => {
          const c = teamColors(t.team);
          return (
            <li key={t.team} className={k === 3 ? "cut" : undefined}>
              <span className="who"><a href={link("teams", t.team)}>{t.team}</a><small>{t.points} points, {t.left ? `${t.left} to play` : "finished"}</small></span>
              <span className="lane"><i style={{ width: `${100 * t.chance}%`, background: c.kit, borderColor: c.trim }} /></span>
              <b>{show(t.chance)}%</b>
              <span className="need">{needs(t)}</span>
            </li>
          );
        })}
      </ol>
      <p className="note">The line marks the top four now. {done ? "The league stage is over, so these are the sides that went through." : "Every match left is treated as an even contest, because past results say almost nothing about the next one. Ties on points are settled by net run rate."}{!season.over && " The fixtures still to come are not in the data, so opponents are drawn at random, and matches washed out without a ball may be missing until the season ends."}{season.over && season.washed.some(Boolean) && " Matches washed out without a ball count from the start, because the data does not say when they were due."} <a href={link("seasons", year)}>See the full IPL {year} page</a>.</p>
    </div>
  );
}
