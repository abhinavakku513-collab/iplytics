// Writes an HTML file for every page, so a shared link shows the right title and summary.
// The pages themselves are the same app; only the text in <head> differs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SITE = process.env.SITE_URL ?? "https://iplytics.vercel.app";
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url), "utf8"));
const template = readFileSync("dist/index.html", "utf8");
const slug = (name) => String(name).normalize("NFKD").replace(/[^\x20-\x7e]/g, "").toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const safe = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
let count = 0;

function page(path, title, text) {
  const tags = `<title>${safe(title)}</title>
    <meta name="description" content="${safe(text)}" />
    <link rel="canonical" href="${SITE}/${path}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="IPLytics" />
    <meta property="og:title" content="${safe(title)}" />
    <meta property="og:description" content="${safe(text)}" />
    <meta property="og:url" content="${SITE}/${path}" />
    <meta property="og:image" content="${SITE}/share.png" />
    <meta name="twitter:card" content="summary_large_image" />`;
  const html = template.replace(/\s*<meta name="description"[^>]*>/, "").replace(/<title>.*?<\/title>/, () => tags);
  if (path) mkdirSync(`dist/${path}`, { recursive: true });
  writeFileSync(`dist/${path ? `${path}/` : ""}index.html`, html);
  count += 1;
}

const stats = read("stats"), full = read("full_names"), games = read("matches"), grounds = read("grounds"), players = read("players");
const { meta } = stats;
const career = (kind, columns) => new Map(players.tables.all[kind].map((r) => [r[0], Object.fromEntries(players[columns].map((c, i) => [c, r[i]]))]));
const bat = career("batting", "bat_columns"), bowl = career("bowling", "bowl_columns");

page("", "IPLytics: every IPL match since 2008", `All ${meta.matches} IPL matches, ball by ball: players, teams, records and win chances.`);
page("seasons", "IPL seasons | IPLytics", "Points tables, playoffs, top players and scorecards for every IPL season.");
page("teams", "IPL teams | IPLytics", "Seasons, records and results for every IPL team, past and present.");
page("players", "IPL players | IPLytics", `Search and compare all ${meta.players} IPL players.`);
page("duels", "Batter v bowler | IPLytics", "Pick any two IPL players and see every ball between them.");
page("grounds", "IPL grounds | IPLytics", "Average scores, records and whether to bat or chase at every IPL ground.");
page("records", "IPL records | IPLytics", "Fastest fifties, best bowling, highest totals and closest finishes in the IPL.");
page("predict", "IPL win chances | IPLytics", "See the win chance from any point in a match.");
for (const s of stats.seasons) page(`seasons/${s.season}`, `IPL ${s.season} | IPLytics`, `${s.champion ? `Won by ${s.champion}. ` : ""}Points table, playoffs, top players and all ${s.matches} scorecards.`);
for (const t of Object.values(stats.teams)) page(`teams/${slug(t.name)}`, `${t.name} | IPLytics`, `${t.wins} wins from ${t.total_matches} IPL matches${t.titles.length ? `. Champions in ${t.titles.join(", ")}` : ""}.`);
for (const [name, g] of Object.entries(grounds)) page(`grounds/${slug(name)}`, `${name} | IPLytics`, `${g.matches} IPL ${g.matches === 1 ? "match" : "matches"}${g.average_first ? `. Average first innings: ${g.average_first}` : ""}.`);
for (const name of read("player_names")) {
  const b = bat.get(name), w = bowl.get(name);
  const parts = [b?.runs && `${b.runs} runs at a strike rate of ${b.strike_rate}`, w?.wickets && `${w.wickets} wickets, best ${w.best_figures}`].filter(Boolean);
  page(`players/${slug(name)}`, `${full[name] ?? name} in the IPL | IPLytics`, `${parts.join("; ") || "IPL career"}. Season by season, by opponent and by stage of the innings.`);
}
for (const row of games.rows) {
  const m = Object.fromEntries(games.columns.map((c, i) => [c, row[i]]));
  const [a, b] = [games.teams[m.team1], games.teams[m.team2]];
  page(`matches/${m.id}`, `${a} v ${b}, IPL ${m.season} | IPLytics`, `${a} ${m.score1}, ${b} ${m.score2}. ${m.winner === null ? "No result" : `${games.teams[m.winner]} won ${m.margin}`}.`);
}
console.log(`Wrote ${count} pages.`);
