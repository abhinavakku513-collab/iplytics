import { link } from "../route";
import { result } from "../games";
import { shortDate, teamColors } from "../teams";

export function TeamTag({ name }) {
  return <a className="team-tag" href={link("teams", name)}><i style={{ background: teamColors(name).seat }} />{name}</a>;
}

export const PlayerLink = ({ name }) => <a href={link("players", name)}>{name}</a>;

export function MatchList({ games, venue = false }) {
  return (
    <ul className="match-list">
      {games.map((m) => (
        <li key={m.id}>
          <a href={link("matches", m.id)}>
            <span>{m.stage ? `${m.stage}, ` : ""}{shortDate(m.date)}{venue ? `, ${m.venue}` : ""}</span>
            <strong>{[[m.team1, m.score1], [m.team2, m.score2]].map(([t, s]) => <span key={t} className={t === m.winner ? "won" : ""}><i style={{ background: teamColors(t).seat }} />{t} <b>{s}</b></span>)}</strong>
            <span>{result(m)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
