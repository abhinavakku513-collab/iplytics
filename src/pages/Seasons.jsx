import stats from "../data/stats.json";
import { link, useTitle } from "../route";
import { teamColors } from "../teams";

export default function Seasons() {
  useTitle("Seasons");
  return (
    <div className="wrap page">
      <h1>Seasons</h1>
      <p className="lead">Points tables, playoffs, top players and every scorecard.</p>
      <ul className="season-list">
        {[...stats.seasons].reverse().map((s) => {
          const c = s.champion ? teamColors(s.champion) : { kit: "#062a1f", ink: "#fff", trim: "#2a6650" };
          return <li key={s.season}><a href={link("seasons", s.season)} style={{ background: c.kit, color: c.ink, borderColor: c.trim }}><b>{s.season}</b><span>{s.champion ?? "Still being played"}</span></a></li>;
        })}
      </ul>
    </div>
  );
}
