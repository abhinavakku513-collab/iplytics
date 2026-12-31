import grounds from "../data/grounds.json";
import { link, useTitle } from "../route";

export default function Grounds() {
  useTitle("Grounds");
  const all = Object.entries(grounds), most = all[0][1].matches;
  return (
    <div className="wrap page">
      <h1>Grounds</h1>
      <p className="lead">Each oval is sized by how many matches the ground has hosted.</p>
      <ul className="ground-list">
        {all.map(([name, g]) => (
          <li key={name}><a href={link("grounds", name)}>
            <svg viewBox="0 0 120 80" aria-hidden="true"><ellipse cx="60" cy="40" rx={12 + 46 * Math.sqrt(g.matches / most)} ry={8 + 30 * Math.sqrt(g.matches / most)} fill="#36985d" stroke="#f6f8f3" strokeWidth="1.5" /><rect x="57.5" y="33" width="5" height="14" fill="#ead6a3" /></svg>
            <strong>{name}</strong><span>{g.city ? `${g.city}, ` : ""}{g.matches} {g.matches === 1 ? "match" : "matches"}</span>
          </a></li>
        ))}
      </ul>
    </div>
  );
}
