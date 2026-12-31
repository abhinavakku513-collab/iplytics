import { useMemo, useRef, useState } from "react";
import { GAMES, result } from "../games";
import { teamColors, shortDate } from "../teams";
import { go, link } from "../route";

const MATCHES = GAMES;
const SEASONS = [...new Set(MATCHES.map((m) => m.season))];
const W = 1200, H = 760;

// One row of seats per season, the first season nearest the grass.
function seats() {
  return SEASONS.flatMap((season, row) => {
    const list = MATCHES.filter((m) => m.season === season);
    const step = row / Math.max(1, SEASONS.length - 1);
    const rx = 338 + step * 250, ry = 176 + step * 192;
    // Even spacing along the oval, not even angles, so seats do not bunch up at the ends.
    const samples = 720, at = [0];
    const point = (t) => [Math.sin(t) * rx, -Math.cos(t) * ry];
    for (let k = 1; k <= samples; k++) {
      const [x, y] = point((2 * Math.PI * k) / samples), [px, py] = point((2 * Math.PI * (k - 1)) / samples);
      at.push(at[k - 1] + Math.hypot(x - px, y - py));
    }
    let k = 0;
    return list.map((m, n) => {
      const want = (at[samples] * (n + 0.5)) / list.length;
      while (at[k] < want) k++;
      const [x, y] = point((2 * Math.PI * k) / samples);
      return { m, row, x: W / 2 + x, y: H / 2 + y, r: 5.1 + step * 1.7 };
    });
  });
}

export default function Stadium({ teams }) {
  const all = useMemo(() => seats(), []);
  const [team, setTeam] = useState(null);
  const [picked, setPicked] = useState(all.length - 1);
  const svg = useRef(null);
  const m = all[picked].m;

  const nearest = (e) => {
    const box = svg.current.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W, y = ((e.clientY - box.top) / box.height) * H;
    let best = -1, gap = 28 ** 2;
    all.forEach((s, i) => {
      if (team && s.m.winner !== team) return;
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < gap) { gap = d; best = i; }
    });
    if (best >= 0) setPicked(best);
  };

  // A mouse click opens the match. On a phone the first tap only chooses the seat.
  const open = (e) => { if (e.nativeEvent.pointerType === "mouse") go(link("matches", m.id)); };

  const move = (e) => {
    if (e.key === "Enter") return go(link("matches", m.id));
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    let i = picked;
    do i = (i + by + all.length) % all.length; while (team && all[i].m.winner !== team && i !== picked);
    setPicked(i);
  };

  const choose = (t) => {
    const next = t === team ? null : t;
    setTeam(next);
    if (next) setPicked(all.findLastIndex((s) => s.m.winner === next));
  };

  return (
    <div className="stadium">
      <div className="bowl">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} onPointerMove={nearest} onPointerDown={nearest} onClick={open} onKeyDown={move} tabIndex="0" role="application"
          aria-label="Every IPL match as a seat. Use the left and right arrow keys to move between matches and Enter to open one.">
          <defs>
            <pattern id="mown" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" fill="#2f8f55" /><rect width="32" height="64" fill="#36985d" /></pattern>
          </defs>
          <ellipse cx={W / 2} cy={H / 2} rx="600" ry="380" fill="#062a1f" />
          <ellipse cx={W / 2} cy={H / 2} rx="322" ry="162" fill="url(#mown)" stroke="#f6f8f3" strokeWidth="3" />
          <g className={team ? "seats one-team" : "seats"} key={team ?? "all"}>
            {all.map((s, i) => {
              const lit = s.m.winner && (!team || s.m.winner === team);
              return <circle key={i} cx={s.x.toFixed(1)} cy={s.y.toFixed(1)} r={s.r} fill={lit ? teamColors(s.m.winner).seat : "#1c4a3a"} style={lit ? { animationDelay: `${team ? s.row * 25 : s.row * 90 + (s.x / W) * 260}ms` } : { animation: "none" }} />;
            })}
          </g>
          <circle className="ring" cx={all[picked].x} cy={all[picked].y} r="12" />
        </svg>
        <div className="card-on-grass" aria-live="polite">
          <p>{m.stage ? `${m.stage}, ` : ""}{shortDate(m.date)}</p>
          {[[m.team1, m.score1], [m.team2, m.score2]].map(([t, score]) => (
            <p key={t} className={t === m.winner ? "side won" : "side"}><a href={link("teams", t)}>{t}</a><b>{score || "did not bat"}</b></p>
          ))}
          <p>{result(m)}</p>
          {m.best_player && <p>Player of the match: <a href={link("players", m.best_player)}>{m.best_player}</a></p>}
          <p><a href={link("matches", m.id)}>See the full match</a></p>
        </div>
      </div>
      <div className="teams-key" role="group" aria-label="Light up one team's wins">
        {teams.map((t) => (
          <button key={t.name} aria-pressed={team === t.name} onClick={() => choose(t.name)}>
            <i style={{ background: teamColors(t.name).seat }} />{t.name}<b>{t.wins}</b>
          </button>
        ))}
      </div>
    </div>
  );
}
