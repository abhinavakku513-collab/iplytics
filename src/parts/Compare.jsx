import { useState } from "react";
import Shirt from "./Shirt";
import { fullName } from "../names";
import { teamColors } from "../teams";

const METRICS = {
  batting: [["runs", "Runs"], ["average", "Average"], ["strike_rate", "Strike rate"], ["hundreds", "100s"], ["fifties", "50s"], ["sixes", "Sixes"]],
  bowling: [["wickets", "Wickets"], ["economy", "Economy", true], ["average", "Average", true], ["strike_rate", "Strike rate", true], ["five_wickets", "5 wickets"]],
};

export default function Compare({ kind, players }) {
  const [names, setNames] = useState([players[0].name, players[1].name]);
  const pair = names.map((n) => players.find((p) => p.name === n));
  const main = METRICS[kind][0][0];
  // Choosing the player on the other side swaps the two.
  const pick = (side, name) => setNames(name === names[1 - side] ? [names[1], names[0]] : names.map((n, i) => (i === side ? name : n)));
  return (
    <div className="compare">
      {pair.map((p, side) => (
        <div className="corner" key={side}>
          <Shirt name={p.name} team={p.team} value={p[main]} />
          <select aria-label={`Player ${side + 1}`} value={p.name} onChange={(e) => pick(side, e.target.value)}>
            {[...players].slice(0, 300).map((q) => <option key={q.name} value={q.name}>{fullName(q.name)}</option>)}
          </select>
        </div>
      ))}
      <ul>
        {METRICS[kind].map(([key, label, low]) => {
          const [a, b] = pair.map((p) => p[key]);
          const max = Math.max(a ?? 0, b ?? 0) || 1;
          const better = a === b || a === null || b === null ? null : (a > b) !== Boolean(low) ? 0 : 1;
          return (
            <li key={key}>
              <b className={better === 0 ? "best" : ""}>{a ?? "–"}</b>
              <span className="lane left"><i style={{ width: `${(100 * (a ?? 0)) / max}%`, background: teamColors(pair[0].team).seat }} /></span>
              <span>{label}</span>
              <span className="lane"><i style={{ width: `${(100 * (b ?? 0)) / max}%`, background: teamColors(pair[1].team).seat }} /></span>
              <b className={better === 1 ? "best" : ""}>{b ?? "–"}</b>
            </li>
          );
        })}
      </ul>
      {kind === "bowling" && <p className="note">For economy, average and strike rate, lower is better.</p>}
    </div>
  );
}
