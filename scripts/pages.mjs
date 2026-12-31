// Writes an HTML file for every page, with its own title, summary and main facts already in it, so search
// engines and shared links can read it without running the site. The site replaces the text once it has loaded.
// Also writes sitemap.xml, robots.txt and the page for wrong addresses.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SITE = (process.env.SITE_URL ?? "https://iplytics.vercel.app").replace(/\/$/, "");
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url), "utf8"));
const template = readFileSync("dist/index.html", "utf8");
const slug = (name) => String(name).normalize("NFKD").replace(/[^\x20-\x7e]/g, "").toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const safe = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const shard = (s) => [...s].reduce((n, c) => n + c.charCodeAt(0), 0) % 48;

const stats = read("stats"), full = read("full_names"), games = read("matches"), grounds = read("grounds"), players = read("players");
const seasons = read("seasons"), details = read("team_details"), records = read("records"), impact = read("impact"), together = read("partnerships"), stages = read("stages");
const { meta } = stats;
const name = (n) => full[n] ?? n;
const date = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const signed = (n, d = 1) => `${n > 0 ? "+" : ""}${Number(n).toFixed(d)}`;

// Small pieces of HTML. Everything passes through safe() unless it is already a link.
const a = (path, text) => ({ html: `<a href="/${path}">${safe(text)}</a>` });
const h = (x) => (x?.html ?? safe(x ?? ""));
const player = (n) => a(`players/${slug(n)}`, name(n)), team = (t) => a(`teams/${slug(t)}`, t), ground = (g) => a(`grounds/${slug(g)}`, g);
const p = (...parts) => `<p class="lead">${parts.map(h).join("")}</p>`;
const h2 = (t) => `<h2>${safe(t)}</h2>`;
const table = (head, rows) => (rows.length ? `<div class="scroll"><table><thead><tr>${head.map((x) => `<th>${h(x)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${h(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "");
const list = (items) => `<ul>${items.map((x) => `<li>${[x].flat().map(h).join("")}</li>`).join("")}</ul>`;

const MENU = [["seasons", "Seasons"], ["playoffs", "Playoff race"], ["teams", "Teams"], ["players", "Players"], ["winners", "Match winners"], ["duels", "Batter v bowler"], ["grounds", "Grounds"], ["records", "Records"], ["predict", "Predict"], ["quiz", "Quiz"]];
const menu = `<header class="top"><a class="brand" href="/"><img src="/favicon.svg" alt="" width="26" height="26" />IPLytics</a><nav aria-label="Main">${MENU.map(([path, label]) => `<a href="/${path}">${label}</a>`).join("")}</nav></header>`;
const map = [];

function page(path, title, text, heading, body, { changed = meta.last_match, trail = [], data = [] } = {}) {
  const url = `${SITE}/${path}`;
  const crumbs = [["", "IPLytics"], ...trail, [path, heading]];
  const facts = [...data, path && { "@type": "BreadcrumbList", itemListElement: crumbs.map(([to, label], i) => ({ "@type": "ListItem", position: i + 1, name: label, item: `${SITE}/${to}` })) }].filter(Boolean);
  const tags = `<title>${safe(title)}</title>
    <meta name="description" content="${safe(text)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="IPLytics" />
    <meta property="og:title" content="${safe(title)}" />
    <meta property="og:description" content="${safe(text)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/share.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": facts }).replace(/</g, "\\u003c")}</script>`;
  const content = `${menu}<main><div class="wrap page"><h1>${safe(heading)}</h1>${body}</div></main>`;
  const html = template.replace(/\s*<meta name="description"[^>]*>/, "").replace(/<title>.*?<\/title>/, () => tags).replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
  if (path) mkdirSync(`dist/${path}`, { recursive: true });
  writeFileSync(`dist/${path ? `${path}/` : ""}index.html`, html);
  map.push([url, changed]);
}

const all = games.rows.map((row) => {
  const m = Object.fromEntries(games.columns.map((c, i) => [c, row[i]]));
  return { ...m, team1: games.teams[m.team1], team2: games.teams[m.team2], winner: m.winner === null ? null : games.teams[m.winner], venue: games.venues[m.venue] };
});
const result = (m) => (m.winner ? `${m.winner} won ${m.margin}` : "No result");
const match = (m) => a(`matches/${m.id}`, `${m.team1} ${m.score1} v ${m.team2} ${m.score2}`);
const matchTable = (rows) => table(["Date", "Match", "Result"], rows.map((m) => [date(m.date), match(m), result(m)]));
const career = (kind, columns, key = "all") => players.tables[key][kind].map((r) => Object.fromEntries(players[columns].map((c, i) => [c, r[i]])));
const batting = career("batting", "bat_columns"), bowling = career("bowling", "bowl_columns");
const bat = new Map(batting.map((r) => [r.name, r])), bowl = new Map(bowling.map((r) => [r.name, r]));
const group = (key) => all.reduce((g, m) => { for (const k of key(m)) (g[k] ??= []).push(m); return g; }, {});
const ofTeam = group((m) => [m.team1, m.team2]), ofGround = group((m) => [m.venue]);

page("", "IPLytics: every IPL match since 2008", `All ${meta.matches} IPL matches, ball by ball: who really wins matches, what if a ball had gone differently, players, teams, records and win chances.`, `${meta.matches.toLocaleString("en-IN")} IPL matches, ball by ball`,
  p(`Statistics, records and win chances from every IPL match from ${meta.first_season} to ${meta.last_season}, updated automatically.`)
  + h2("Champions, season by season") + table(["Season", "Champions", "Most runs", "Most wickets"], [...stats.seasons].reverse().map((s) => [a(`seasons/${s.season}`, s.season), s.champion ? team(s.champion) : "Still being played", { html: `${h(player(s.top_batsman.name))} ${s.top_batsman.runs}` }, { html: `${h(player(s.top_bowler.name))} ${s.top_bowler.wickets}` }]))
  + h2("Teams") + list(Object.keys(stats.teams).map(team))
  + h2("Latest matches") + matchTable([...all].reverse().slice(0, 10)),
  { data: [{ "@type": "WebSite", name: "IPLytics", url: `${SITE}/`, description: "IPL statistics and win chances from every match since 2008." }] });

page("seasons", "All IPL seasons: winners, points tables and scorecards | IPLytics", "Points tables, playoffs, top players and scorecards for every IPL season.", "IPL seasons",
  table(["Season", "Champions", "Matches", "Sixes"], [...stats.seasons].reverse().map((s) => [a(`seasons/${s.season}`, `IPL ${s.season}`), s.champion ? team(s.champion) : "Still being played", s.matches, s.sixes])));
page("teams", "All IPL teams: wins, titles and records | IPLytics", "Seasons, records and results for every IPL team, past and present.", "IPL teams",
  table(["Team", "Matches", "Wins", "Titles"], Object.values(stats.teams).map((t) => [team(t.name), t.total_matches, t.wins, t.titles.join(", ") || "None"])));
page("players", "IPL players: career stats, most runs and most wickets | IPLytics", `Search and compare all ${meta.players} IPL players.`, "IPL players",
  h2("Most runs") + table(["Player", "Matches", "Runs", "Average", "Strike rate"], batting.slice(0, 50).map((r) => [player(r.name), r.matches, r.runs, r.average ?? "–", r.strike_rate]))
  + h2("Most wickets") + table(["Player", "Matches", "Wickets", "Economy", "Best"], bowling.slice(0, 50).map((r) => [player(r.name), r.matches, r.wickets, r.economy, r.best_figures]))
  + h2("Every player") + list(read("player_names").map(player)));
page("duels", "Batter v bowler in the IPL: head-to-head records | IPLytics", "Pick any two IPL players and see every ball between them: runs, balls, dismissals and strike rate.", "Batter v bowler", p("Pick any two players to see every ball between them in the IPL."));
page("grounds", "IPL grounds: average scores and records | IPLytics", "Average scores, records and whether to bat or chase at every IPL ground.", "IPL grounds",
  table(["Ground", "Matches", "Average first innings"], Object.entries(grounds).map(([n, g]) => [ground(n), g.matches, g.average_first ?? "–"])));
const person = (rows) => table(["Record", "Player", "Match"], rows.slice(0, 5).map(([v, who, t, o, id, , d]) => [v, player(who), a(`matches/${id}`, `${t} v ${o}, ${date(d)}`)]));
const side = (rows) => table(["Record", "Team", "Match"], rows.slice(0, 5).map(([v, t, o, id, , d]) => [v, team(t), a(`matches/${id}`, `against ${o}, ${date(d)}`)]));
page("records", "IPL records: fastest fifty, highest total, best bowling | IPLytics", "Fastest fifties, best bowling, highest totals and closest finishes in the IPL.", "IPL records",
  ["batting", "bowling"].flatMap((k) => Object.entries(records[k]).map(([t, rows]) => h2(t) + person(rows))).join("") + ["team", "close"].flatMap((k) => Object.entries(records[k]).map(([t, rows]) => h2(t) + side(rows))).join(""));
page("predict", "IPL win predictor: chance of winning from any score | IPLytics", "Set the score, wickets and overs to see the win chance, and every IPL side that has been in the same position.", "IPL win predictor", p("Set the score, wickets and overs to see the chance of winning, and whether any side in IPL history has won from there."));
page("winners", "The IPL's biggest match winners, by win chance added | IPLytics", "Every ball since 2008, scored by how much it changed the result. The IPL's real match winners, greatest escapes and most dramatic matches.", "Match winners",
  p("Runs and wickets do not all matter equally. This follows the win chance through every ball and gives each change to the batter and the bowler.")
  + table(["Rank", "Player", "Matches", "Batting", "Bowling", "Extra wins"], impact.career.slice(0, 50).map(([n, , m, b, w, x], i) => [i + 1, player(n), m, signed(b), signed(w), signed(x)]))
  + h2("Greatest escapes") + table(["Lowest chance", "Winner", "Match"], impact.comebacks.slice(0, 10).map(([low, w, l, , , , , , id, , d]) => [`${low}%`, team(w), a(`matches/${id}`, `beat ${l}, ${date(d)}`)])));
const best = (kind, part, least = 300) => stages[kind].map(([n, , , ...x]) => [n, ...x.slice(4 * part, 4 * part + 4)]).filter((r) => r[2] >= least).map(([n, runs, balls, wickets, usual]) => ({ n, runs, balls, wickets, extra: kind === "bat" ? runs - usual : usual - runs, rate: (((kind === "bat" ? 100 : 6) * runs) / balls).toFixed(1) })).sort((x, y) => y.extra - x.extra).slice(0, 10);
page("stages", "Best death bowlers and powerplay hitters in the IPL | IPLytics", "The best IPL batters and bowlers in the powerplay, the middle overs and at the death, compared with what was usual at the time.", "IPL specialists",
  [["bowl", 2, "Best death bowlers"], ["bowl", 0, "Best powerplay bowlers"], ["bat", 2, "Best death-over hitters"], ["bat", 0, "Best powerplay batters"]].map(([k, i, t]) => h2(t) + table(["Player", k === "bat" ? "Runs above usual" : "Runs saved", k === "bat" ? "Strike rate" : "Economy", "Balls"], best(k, i).map((r) => [player(r.n), r.extra, r.rate, r.balls]))).join(""));
page("partnerships", "Highest partnerships in the IPL, by wicket and ground | IPLytics", "The biggest stands in IPL history, overall and for every wicket, team, ground and season.", "IPL partnerships",
  table(["Runs", "Pair", "Wicket", "Match"], together.rows.slice(0, 20).map(([x, y, runs, , w, unbroken, t, o, , id, , d]) => [`${runs}${unbroken ? "*" : ""}`, { html: `${h(player(x))} and ${h(player(y))}` }, w, a(`matches/${id}`, `${t} v ${o}, ${date(d)}`)])));
page("playoffs", "IPL playoff race: chances of reaching the top four | IPLytics", "Every team's chance of reaching the IPL playoffs and what it needs, on any day of any season.", "IPL playoff race",
  p("Who gets into the top four, and what each side still needs. The rest of the season is played out thousands of times from the table on any day you choose.") + h2(`IPL ${meta.last_season} points table`) + table(["Team", "Played", "Won", "Points"], seasons[meta.last_season].table.map((r) => [team(r[0]), r[1], r[2], r[5]])));
page("quiz", "Daily IPL quiz: guess the player | IPLytics", "One mystery IPL player a day. Six clues, six guesses.", "Who is it?", p("One IPL player a day, the same for everyone. You have six guesses, and every wrong one gives you another clue."));

for (const s of stats.seasons) {
  const own = all.filter((m) => m.season === s.season);
  page(`seasons/${s.season}`, `IPL ${s.season}: winner, points table and all scorecards | IPLytics`, `${s.champion ? `Won by ${s.champion}. ` : ""}Points table, playoffs, top players and all ${s.matches} scorecards.`, `IPL ${s.season}`,
    (s.champion ? p("Won by ", team(s.champion), ".") : p("Still being played."))
    + h2("Points table") + table(["Team", "Played", "Won", "Lost", "Points", "Net run rate"], seasons[s.season].table.map((r) => [team(r[0]), r[1], r[2], r[3], r[5], signed(r[6], 3)]))
    + h2("Most runs") + table(["Player", "Runs", "Strike rate"], career("batting", "bat_columns", s.season).slice(0, 10).map((r) => [player(r.name), r.runs, r.strike_rate]))
    + h2("Most wickets") + table(["Player", "Wickets", "Economy"], career("bowling", "bowl_columns", s.season).slice(0, 10).map((r) => [player(r.name), r.wickets, r.economy]))
    + h2("Every match") + matchTable([...own].reverse()), { changed: own.at(-1).date, trail: [["seasons", "Seasons"]] });
}
for (const t of Object.values(stats.teams)) {
  const d = details[t.name], own = ofTeam[t.name];
  page(`teams/${slug(t.name)}`, `${t.name}: IPL record, top players and results | IPLytics`, `${t.wins} wins from ${t.total_matches} IPL matches${t.titles.length ? `. Champions in ${t.titles.join(", ")}` : ""}.`, t.name,
    p(`${t.wins} wins from ${t.total_matches} IPL matches. ${t.titles.length ? `Champions in ${t.titles.join(", ")}.` : "No titles yet."}`)
    + h2("Most runs") + table(["Player", "Runs"], d.top_runs.map(([n, v]) => [player(n), v])) + h2("Most wickets") + table(["Player", "Wickets"], d.top_wickets.map(([n, v]) => [player(n), v]))
    + h2("Latest matches") + matchTable([...own].reverse().slice(0, 20)), { changed: own.at(-1).date, trail: [["teams", "Teams"]], data: [{ "@type": "SportsTeam", name: t.name, sport: "Cricket", url: `${SITE}/teams/${slug(t.name)}` }] });
}
for (const [n, g] of Object.entries(grounds)) {
  const own = ofGround[n];
  page(`grounds/${slug(n)}`, `${n}: IPL average score and records | IPLytics`, `${g.matches} IPL ${g.matches === 1 ? "match" : "matches"}${g.average_first ? `. Average first innings: ${g.average_first}` : ""}.`, n,
    p(`${g.matches} IPL ${g.matches === 1 ? "match" : "matches"}${g.city ? ` in ${g.city}` : ""}. ${g.average_first ? `The average first innings is ${g.average_first}. ` : ""}The side batting first has won ${g.bat_first_wins} of ${g.decided}.`)
    + h2("Most runs here") + table(["Player", "Runs"], g.top_runs.map(([x, v]) => [player(x), v])) + h2("Latest matches here") + matchTable([...own].reverse().slice(0, 15)), { changed: own.at(-1).date, trail: [["grounds", "Grounds"]] });
}
const files = Array.from({ length: 48 }, (_, i) => read(`players/${i}`));
for (const n of read("player_names")) {
  const b = bat.get(n), w = bowl.get(n), s = slug(n), own = files[shard(s)][s], who = name(n);
  const facts = [b?.runs && `${b.runs.toLocaleString("en-IN")} runs at a strike rate of ${b.strike_rate}`, w?.wickets && `${w.wickets} wickets, best ${w.best_figures}`].filter(Boolean);
  const other = who !== n ? ` (${n})` : "";
  const alike = [...new Set(Object.values(own.alike).flatMap((rows) => rows.slice(0, 3).map((r) => r[0])))];
  page(`players/${s}`, `${who}: IPL stats, runs, wickets and records | IPLytics`, `${who} in the IPL: ${facts.join("; ") || "career record"}. Season by season, by opponent and by stage of the innings.`, who,
    p(`${who}${other} played ${own.seasons.reduce((x, r) => x + r[2], 0)} IPL matches between ${own.seasons[0][0]} and ${own.seasons.at(-1)[0]}. ${facts.length ? `${facts.join("; ")}.` : ""}`)
    + (b ? h2("Batting") + table(["Runs", "Average", "Strike rate", "Highest", "100s", "50s", "Fours", "Sixes"], [[b.runs, b.average ?? "–", b.strike_rate, b.highest, b.hundreds, b.fifties, b.fours, b.sixes]]) : "")
    + (w ? h2("Bowling") + table(["Wickets", "Economy", "Average", "Best", "5 wickets"], [[w.wickets, w.economy, w.average ?? "–", w.best_figures, w.five_wickets]]) : "")
    + h2("Season by season") + table(["Season", "Team", "Matches", "Runs", "Wickets"], own.seasons.map(([y, t, m, r, k]) => [a(`seasons/${y}`, y), team(t), m, r, k]))
    + (alike.length ? h2(`Who plays most like ${who}?`) + list(alike.map(player)) : ""), { trail: [["players", "Players"]] });
}
const cards = Object.fromEntries(stats.seasons.map((s) => [s.season, read(`cards/${s.season}`)]));
for (const m of all) {
  const { people, matches } = cards[m.season], card = matches[m.id];
  const when = m.stage ? `${m.stage}, IPL ${m.season}` : `IPL ${m.season}`;
  page(`matches/${m.id}`, `${m.team1} v ${m.team2} scorecard, ${date(m.date)} | IPLytics`, `${when}: ${m.team1} ${m.score1}, ${m.team2} ${m.score2}. ${result(m)}. Full scorecard and win chance after every ball.`, `${m.team1} v ${m.team2}`,
    p(a(`seasons/${m.season}`, when), `, ${date(m.date)} at `, ground(m.venue), `. ${result(m)}.${m.best_player ? " Player of the match: " : ""}`, m.best_player ? player(m.best_player) : "")
    + card.innings.map((i) => `${h2(`${i.team} ${i.total} (${i.overs} overs)`)}${table(["Batter", "Runs", "Balls", "4s", "6s"], i.bat.map(([q, r, b, f, x]) => [player(people[q]), r, b, f, x]))}${table(["Bowler", "Overs", "Runs", "Wickets"], i.bowl.map(([q, b, , r, w]) => [player(people[q]), `${Math.floor(b / 6)}${b % 6 ? `.${b % 6}` : ""}`, r, w]))}`).join(""),
    { changed: m.date, trail: [["seasons", "Seasons"], [`seasons/${m.season}`, `IPL ${m.season}`]],
      data: [{ "@type": "SportsEvent", name: `${m.team1} v ${m.team2}, ${when}`, sport: "Cricket", startDate: m.date, url: `${SITE}/matches/${m.id}`, location: { "@type": "Place", name: m.venue, address: grounds[m.venue].city ?? m.venue }, competitor: [m.team1, m.team2].map((t) => ({ "@type": "SportsTeam", name: t })) }] });
}

writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${map.map(([url, changed]) => `<url><loc>${url}</loc><lastmod>${changed}</lastmod></url>`).join("\n")}\n</urlset>\n`);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync("dist/404.html", template.replace(/<title>.*?<\/title>/, '<title>Page not found | IPLytics</title>\n    <meta name="robots" content="noindex" />'));
console.log(`Wrote ${map.length} pages and the sitemap.`);
