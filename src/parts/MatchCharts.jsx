import { useEffect, useRef, useState } from "react";
import { teamColors } from "../teams";
import { calm } from "../route";

const W = 1000, H = 300;
const ordinal = (b) => `${Math.floor(b.legal / 6)}.${b.legal % 6}`;

// Win chance after every ball. Drag, use the arrow keys, or press play to replay the match.
export function ChanceChart({ line, teams }) {
  const [at, setAt] = useState(line.length - 1);
  const [playing, setPlaying] = useState(false);
  const svg = useRef(null);
  const running = playing && at < line.length - 1;
  const now = line[at];
  const colors = teams.map(teamColors);
  const x = (i) => (i / (line.length - 1)) * W, y = (p) => (1 - p) * H;
  const path = line.map((b, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(b.chance).toFixed(1)}`).join("");
  const middle = line.findIndex((b) => b.innings === 2);
  const share = Math.round(now.chance * 100);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setAt(at + 1), calm() ? 0 : 55);
    return () => clearTimeout(t);
  }, [running, at]);

  const scrub = (e) => {
    if (e.type === "pointermove" && e.pointerType !== "mouse" && !e.buttons) return;
    const box = svg.current.getBoundingClientRect();
    setPlaying(false);
    setAt(Math.max(0, Math.min(line.length - 1, Math.round(((e.clientX - box.left) / box.width) * (line.length - 1)))));
  };
  const keys = (e) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    setPlaying(false);
    setAt(Math.max(0, Math.min(line.length - 1, at + by)));
  };

  return (
    <div className="chance">
      <div className="chance-now">
        <p style={{ color: colors[0].seat }}><b>{share}%</b>{teams[0]}</p>
        <p className="middle">{teams[now.innings - 1]}<br /><strong>{now.runs}/{now.wickets}</strong> after {ordinal(now)} overs</p>
        <p style={{ color: colors[1].seat }}><b>{100 - share}%</b>{teams[1]}</p>
      </div>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" tabIndex="0" role="slider" aria-label="Win chance through the match" aria-valuemin="0" aria-valuemax={line.length - 1} aria-valuenow={at}
        aria-valuetext={`${teams[0]} ${share}%, ${ordinal(now)} overs`} onPointerMove={scrub} onPointerDown={scrub} onKeyDown={keys}>
        <rect width={W} height={H} fill={colors[0].kit} />
        <path d={`${path}L${W} 0L0 0Z`} fill={colors[1].kit} />
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="#fff" strokeOpacity=".45" strokeDasharray="6 6" vectorEffect="non-scaling-stroke" />
        {middle > 0 && <line x1={x(middle)} x2={x(middle)} y1="0" y2={H} stroke="#fff" strokeOpacity=".7" vectorEffect="non-scaling-stroke" />}
        <path d={path} fill="none" stroke="#fff" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        <rect x={x(at)} y="0" width={W - x(at)} height={H} fill="#062a1f" opacity=".72" />
        <line x1={x(at)} x2={x(at)} y1="0" y2={H} stroke="#ead6a3" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="controls">
        <button className="ball-button" onClick={() => { if (running) return setPlaying(false); if (at === line.length - 1) setAt(0); setPlaying(true); }}>{running ? "Pause" : "Replay the match"}</button>
        <span className="note">The line in the middle is the innings break. Move along the chart to see any ball.</span>
      </div>
    </div>
  );
}

export function Worm({ line, teams }) {
  const top = Math.ceil(Math.max(...line.map((b) => b.runs)) / 50) * 50 || 50;
  const last = Math.max(120, ...line.map((b) => b.legal));
  const L = 46, R = 12, B = 34, T = 12, w = 1000, h = 420;
  const x = (n) => L + (n / last) * (w - L - R), y = (r) => h - B - (r / top) * (h - B - T);
  return (
    <figure className="worm">
      <figcaption>{teams.map((t) => <span className="team-tag" key={t}><i style={{ background: teamColors(t).seat }} />{t}</span>)}<span>Dots are wickets</span></figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Runs through each innings: ${teams.join(" and ")}`}>
        {Array.from({ length: top / 50 + 1 }, (_, i) => i * 50).map((r) => <g key={r}><line x1={L} x2={w - R} y1={y(r)} y2={y(r)} stroke="#2a6650" /><text x={L - 8} y={y(r) + 6} textAnchor="end">{r}</text></g>)}
        {[0, 5, 10, 15, 20].map((o) => <text key={o} x={x(o * 6)} y={h - 6} textAnchor="middle">{o}</text>)}
        {teams.map((t, k) => {
          const own = line.filter((b) => b.innings === k + 1);
          const c = teamColors(t).seat;
          return <g key={t}>
            <path className="draw" pathLength="1" d={`M${x(0)} ${y(0)}${own.map((b) => `L${x(b.legal).toFixed(1)} ${y(b.runs).toFixed(1)}`).join("")}`} fill="none" stroke={c} strokeWidth="4" strokeLinejoin="round" />
            {own.filter((b) => b.wicket).map((b, i) => <circle key={i} cx={x(b.legal)} cy={y(b.runs)} r="7" fill={c} stroke="#0b3d2e" strokeWidth="2.5" />)}
          </g>;
        })}
      </svg>
    </figure>
  );
}
