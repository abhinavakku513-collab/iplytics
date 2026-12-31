import { useId, useState } from "react";
import names from "../data/player_names.json";
import { usePlayer } from "../load";
import Shirt from "../parts/Shirt";
import { fullName } from "../names";
import { bySlug, go, link, slug, useTitle } from "../route";

const SORTS = { balls: ["Most balls", (r) => r[2]], outs: ["Most dismissals", (r) => r[3] * 1000 + r[2]], runs: ["Most runs", (r) => r[1]] };

function Picker({ label, value, options, onPick }) {
  const id = useId();
  const [text, setText] = useState(null);
  const change = (e) => {
    const found = options.find((n) => fullName(n) === e.target.value || n === e.target.value);
    if (found) { setText(null); e.target.blur(); onPick(found); } else setText(e.target.value);
  };
  return (
    <label className="picker">{label}
      <input type="search" list={id} value={text ?? fullName(value)} onFocus={() => setText("")} onBlur={() => setText(null)} onChange={change} placeholder="Type a name" />
      <datalist id={id}>{options.map((n) => <option key={n} value={fullName(n)} />)}</datalist>
    </label>
  );
}

function verdict(batter, bowler, runs, balls, outs) {
  const [a, b] = [fullName(batter), fullName(bowler)];
  if (balls < 12) return `Only ${balls} ${balls === 1 ? "ball" : "balls"}, so it is too early to call.`;
  const rate = (100 * runs) / balls, each = outs ? runs / outs : Infinity;
  if (outs >= 3 && each < 22) return `${b} has the better of this one.`;
  if (rate >= 140 && each >= 30) return `${a} has the better of this one.`;
  return "Honours even.";
}

export default function Duels({ first, second }) {
  const batter = bySlug(names, first) ?? "V Kohli";
  const page = usePlayer(slug(batter));
  const [sort, setSort] = useState("balls");
  const [shown, setShown] = useState(12);
  const faced = page?.faced ?? [];
  const wanted = bySlug(names, second) ?? (first ? faced[0]?.[0] : "JJ Bumrah") ?? "JJ Bumrah";
  const other = usePlayer(slug(wanted));
  const pair = faced.find((r) => r[0] === wanted);
  useTitle(`${fullName(batter)} v ${fullName(wanted)}`);
  const open = (a, b) => { setShown(12); go(b ? link("duels", a, b) : link("duels", a)); };
  const lastTeam = (p) => p?.seasons.at(-1)[1];
  const list = [...faced].sort((a, b) => SORTS[sort][1](b) - SORTS[sort][1](a));

  return (
    <div className="wrap page">
      <h1>Batter v bowler</h1>
      <p className="lead">Pick any two players to see every ball between them in the IPL.</p>
      <div className="duel">
        <div className="corner"><Shirt name={batter} team={lastTeam(page)} value={pair?.[1] ?? 0} /><Picker label="Batter" value={batter} options={names} onPick={(n) => open(n, wanted)} /></div>
        <div className="middle" aria-live="polite">
          {page === undefined ? <p>Loading</p> : pair ? <div key={batter + wanted}>
            <p className="big"><b>{pair[1]}</b> runs from <b>{pair[2]}</b> balls</p>
            <p className="outs">{pair[3] ? <>Out <b>{pair[3]}</b> {pair[3] === 1 ? "time" : "times"}</> : "Never out"}</p>
            <p>{verdict(batter, wanted, pair[1], pair[2], pair[3])}</p>
          </div> : <p>{fullName(wanted)} has never bowled to {fullName(batter)} in the IPL.</p>}
        </div>
        <div className="corner"><Shirt name={wanted} team={lastTeam(other)} value={pair?.[3] ?? 0} /><Picker label="Bowler" value={wanted} options={names} onPick={(n) => open(batter, n)} /></div>
      </div>
      <p className="note center">The batter&apos;s shirt shows runs and the bowler&apos;s shows dismissals. Run outs do not count.</p>
      {pair && <dl className="numbers center">
        {[["Strike rate", pair[2] ? ((100 * pair[1]) / pair[2]).toFixed(1) : "–"], ["Runs per dismissal", pair[3] ? (pair[1] / pair[3]).toFixed(1) : "–"], ["Fours", pair[4]], ["Sixes", pair[5]], ["Dot balls", pair[2] ? `${Math.round((100 * pair[6]) / pair[2])}%` : "–"]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>}
      {faced.length > 0 && <section>
        <h2>Everyone who has bowled to {fullName(batter)}</h2>
        <div className="controls">{Object.entries(SORTS).map(([k, [label]]) => <button key={k} aria-pressed={sort === k} onClick={() => setSort(k)}>{label}</button>)}</div>
        <div className="scroll"><table>
          <thead><tr><th>Bowler</th><th className="n">Balls</th><th className="n">Runs</th><th className="n">Out</th><th className="n">Strike rate</th><th className="n">4s</th><th className="n">6s</th></tr></thead>
          <tbody>{list.slice(0, shown).map(([n, r, b, o, f, s]) => <tr key={n} className={n === wanted ? "chosen" : undefined}><th scope="row"><a href={link("duels", batter, n)}>{fullName(n)}</a></th><td className="n">{b}</td><td className="n">{r}</td><td className="n on">{o}</td><td className="n">{b ? ((100 * r) / b).toFixed(1) : "–"}</td><td className="n">{f}</td><td className="n">{s}</td></tr>)}</tbody>
        </table></div>
        {list.length > shown && <button className="more" onClick={() => setShown(shown + 25)}>Show more</button>}
      </section>}
      {page && !faced.length && <p className="lead">{fullName(batter)} has not faced a ball in the IPL.</p>}
      {page && <p className="note"><a href={link("players", batter)}>{fullName(batter)}&apos;s page</a> and <a href={link("players", wanted)}>{fullName(wanted)}&apos;s page</a></p>}
    </div>
  );
}
