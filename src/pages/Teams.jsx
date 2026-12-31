import stats from "../data/stats.json";
import { link, useTitle } from "../route";
import { teamColors } from "../teams";

const all = Object.values(stats.teams);

function List({ teams }) {
  return (
    <ul className="team-list">
      {teams.map((t) => {
        const c = teamColors(t.name);
        return (
          <li key={t.name}>
            <a href={link("teams", t.name)} style={{ background: c.kit, color: c.ink, borderColor: c.trim }}>
              <strong>{t.name}</strong>
              <span>{t.titles.length ? `Champions ${t.titles.join(", ")}` : "No titles yet"}</span>
              <b>{Math.round(t.win_percentage)}%<small>won</small></b>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export default function Teams() {
  useTitle("Teams");
  return (
    <div className="wrap page">
      <h1>Teams</h1>
      <p className="lead">Pick a team for its seasons, records, best players and results against everyone else.</p>
      <List teams={all.filter((t) => t.active)} />
      {all.some((t) => !t.active) && <><h2>No longer playing</h2><List teams={all.filter((t) => !t.active)} /></>}
    </div>
  );
}
