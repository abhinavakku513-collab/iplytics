import photos from "../data/photos.json";
import { teamColors } from "../teams";

// The back of a team-coloured shirt with a player's name and a headline number.
// A photo is shown instead once one is listed in src/data/photos.json (see README).
export default function Shirt({ name, team, value, big = false }) {
  const { kit, trim, ink } = teamColors(team);
  const photo = photos[name];
  if (photo) {
    return (
      <figure className={big ? "photo big" : "photo"} style={{ background: kit }}>
        <img src={photo.src} alt={name} />
        {photo.credit && <figcaption>Photo: {photo.credit}</figcaption>}
      </figure>
    );
  }
  const surname = name.replace(/ \(.*\)/, "").split(" ").slice(-1)[0];
  const text = String(value);
  return (
    <svg className={big ? "shirt big" : "shirt"} viewBox="0 0 200 210" role="img" aria-label={`${name}, ${text}`}>
      <path d="M66 14 L20 34 L4 88 L36 98 L42 78 L42 202 L158 202 L158 78 L164 98 L196 88 L180 34 L134 14 Q100 34 66 14Z" fill={kit} />
      <path d="M4 88 L36 98 L39 88 L7 78Z M196 88 L164 98 L161 88 L193 78Z" fill={trim} />
      <path d="M66 14 Q100 34 134 14 L140 17 Q100 44 60 17Z" fill={trim} />
      <path d="M42 78 L50 202 L42 202Z M158 78 L150 202 L158 202Z" fill="#000" opacity=".16" />
      <text x="100" y="74" textAnchor="middle" fill={ink} fontSize="22" fontWeight="700" {...(surname.length > 9 ? { textLength: 100, lengthAdjust: "spacingAndGlyphs" } : {})}>{surname}</text>
      <text x="100" y="158" textAnchor="middle" fill={ink} fontSize={text.length > 4 ? 72 : 88} fontWeight="800" {...(text.length > 4 ? { textLength: 104, lengthAdjust: "spacingAndGlyphs" } : {})}>{text}</text>
    </svg>
  );
}
