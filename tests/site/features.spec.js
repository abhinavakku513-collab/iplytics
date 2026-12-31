import { data, expect, slug, test } from "./helpers.js";

const every = (list, n) => list.filter((_, i) => i % n === 0);
const stats = data("stats"), winchance = data("winchance");

test("the site and the model give the same win chance", async ({ page }) => {
  await page.goto("/predict");
  const source = (await import("node:fs")).readFileSync(new URL("../../src/winchance.js", import.meta.url), "utf8")
    .replace(/import model from .*\n/, `const model = ${JSON.stringify(winchance)};\n`);
  const answers = await page.evaluate(async ([code, examples]) => {
    const js = await import(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    return examples.map(([innings, left, wickets, runs, target]) => js.battingChance({ innings, left, wickets, runs, target }));
  }, [source, winchance.examples]);
  answers.forEach((a, i) => expect(a).toBeCloseTo(winchance.examples[i][5], 5));
});

test("clicking a seat opens that match, and Back returns home", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".seats circle")).toHaveCount(stats.meta.matches);
  await page.locator(".seats circle").nth(500).click();
  await expect(page).toHaveURL(/\/matches\/\d+/);
  await expect(page.getByRole("heading", { name: "Run by run" })).toBeVisible();
  await page.goBack();
  await expect(page.locator(".stadium")).toBeVisible();
});

test("search finds a player by first name", async ({ page }) => {
  await page.goto("/players");
  await page.getByLabel("Search by name or team").fill("virat");
  await page.getByRole("link", { name: "Virat Kohli" }).last().click();
  await expect(page.locator("h1")).toHaveText("Virat Kohli");
  await expect(page).toHaveTitle(/Virat Kohli/);
});

test("sorting by strike rate leaves out players with few balls", async ({ page }) => {
  await page.goto("/players");
  await page.getByRole("button", { name: "Strike rate" }).click();
  await expect(page.getByLabel("Fewest balls faced")).toHaveValue("500");
});

test("a batter and bowler can be chosen", async ({ page }) => {
  await page.goto("/duels/v-kohli/jj-bumrah");
  await expect(page.locator(".duel .middle")).toContainText("balls");
  await page.getByRole("combobox", { name: "Bowler" }).fill("Dale Steyn");
  await expect(page).toHaveURL("/duels/v-kohli/dw-steyn");
});

test("replay moves the win chance and can be paused", async ({ page }) => {
  await page.goto(`/matches/${data("matches").rows.at(-1)[0]}`);
  const chart = page.getByRole("slider", { name: "Win chance through the match" });
  test.skip(!(await chart.waitFor({ timeout: 5000 }).then(() => true, () => false)), "rain changed the latest match");
  const end = await chart.getAttribute("aria-valuenow");
  await page.getByRole("button", { name: "Replay the match" }).click();
  await expect.poll(() => chart.getAttribute("aria-valuenow")).not.toBe(end);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Replay the match" })).toBeVisible();
});

test("more runs and more wickets lost move the win chance the right way", async ({ page }) => {
  await page.goto("/predict");
  const chance = async () => Number((await page.locator(".live-out strong").innerText()).replace(/\D/g, ""));
  const start = await chance();
  await page.getByRole("slider", { name: /^Runs/ }).fill("130");
  expect(await chance()).toBeGreaterThan(start);
  await page.getByRole("slider", { name: /^Runs/ }).fill("98");
  await page.getByRole("slider", { name: /^Wickets lost/ }).fill("8");
  expect(await chance()).toBeLessThan(start);
});

test("the two teams in the predictor are never the same", async ({ page }) => {
  await page.goto("/predict");
  const [one, two] = [page.getByLabel("Team 1"), page.getByLabel("Team 2")];
  await one.selectOption(await two.inputValue());
  expect(await one.inputValue()).not.toBe(await two.inputValue());
});

test("shared links have their own title", async ({ request }) => {
  const team = Object.keys(stats.teams)[0];
  const html = await (await request.get(`/teams/${slug(team)}/`)).text();
  expect(html).toContain(`<title>${team}: IPL record, top players and results | IPLytics</title>`);
  expect(html).toContain('property="og:image"');
});

test("a wrong address says so", async ({ page }) => {
  await page.goto("/players/nobody-at-all");
  await expect(page.locator("h1")).toHaveText("No player at this address");
});

const full = data("tracks").map((t) => t[0]);
const run = async (page, file, body) => {
  const source = (await import("node:fs")).readFileSync(new URL(`../../src/${file}.js`, import.meta.url), "utf8").replace(/import model from .*\n/, `const model = ${JSON.stringify(winchance)};\n`);
  await page.goto("/quiz");
  return page.evaluate(async ([code, body]) => {
    const js = await import(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    return new Function("js", `return (${body})`)(js);
  }, [source, body]);
};

test("replaying every match without changes gives the real result", async ({ page }) => {
  const cards = stats.seasons.flatMap((s) => Object.entries(data(`cards/${s.season}`).matches)).filter(([id]) => full.includes(id))
    .map(([, c]) => ({ level: c.level, winner: c.winner, margin: c.margin, innings: c.innings.map(({ team, runs, bat, bowl, track, who }) => ({ team, runs, bat, bowl, track, who })) }));
  const wrong = await run(page, "winchance", `${JSON.stringify(cards)}.filter((c) => { const r = js.replay(c, {}); return c.margin === "in a super over" ? !r.tied : r.winner !== c.winner || !r.text.endsWith(c.margin); }).length`);
  expect(cards.length).toBe(full.length);
  expect(wrong).toBe(0);
});

test("at the end of every season the playoff race has the sides that went through", async ({ page }) => {
  const league = data("league");
  const wrong = await run(page, "playoffs", `Object.entries(${JSON.stringify(league)}).filter(([, s]) => s.over && js.race(s, s.games.length).some((t) => (t.chance === 1) !== s.through[t.i])).map(([y]) => y)`);
  expect(wrong).toEqual([]);
});

test("changing the last ball can change who wins", async ({ page }) => {
  await page.goto("/matches/1359487"); // Rinku Singh hits the last ball for six to win
  await page.getByLabel("Innings", { exact: true }).selectOption("1");
  await page.getByLabel("Over", { exact: true }).selectOption("19");
  await page.getByRole("button", { name: /^Ball 19\.6/ }).click();
  await page.getByRole("button", { name: "Dot ball" }).click();
  await expect(page.locator(".ending")).toContainText("Gujarat Titans win by 3 runs");
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(page.locator(".ending")).toContainText("Pick a different outcome");
});

test("past sides from the same position are found", async ({ page }) => {
  await page.goto("/predict");
  await page.getByRole("button", { name: "Find them" }).click();
  await expect(page.getByText(/of the \d+ sides/)).toBeVisible();
});

test("the quiz remembers how it went and gives a new clue after a miss", async ({ page }) => {
  await page.goto("/quiz");
  await expect(page.locator(".clues .hidden")).toHaveCount(5);
  await page.getByRole("button", { name: "Skip for another clue" }).click();
  await expect(page.locator(".clues .hidden")).toHaveCount(4);
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Skip for another clue" }).click();
  await expect(page.getByRole("heading", { name: "Out of guesses" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Out of guesses" })).toBeVisible();
});

test("search engines can read every page without running the site", async ({ request }) => {
  const get = async (path) => (await request.get(path)).text();
  expect(await get("/robots.txt")).toContain("Sitemap: https://");
  expect(await get("/google328085ff35fa9814.html")).toBe("google-site-verification: google328085ff35fa9814.html");
  const map = await get("/sitemap.xml");
  const found = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(found.length).toBeGreaterThan(stats.meta.matches + stats.meta.players - 5);
  expect(new Set(found).size).toBe(found.length);
  for (const path of [...every(found, 150), "/players/v-kohli"]) {
    const html = await get(path === "/" ? "/" : `${path}/`);
    expect(html, path).toMatch(/<h1>[^<]+<\/h1>/);
    expect(html, path).toContain(`<link rel="canonical" href="https://iplytics.vercel.app${path}"`);
    expect(html, path).not.toMatch(/>(NaN|undefined|null)/);
    JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  }
  expect(await get("/players/v-kohli/")).toContain("Virat Kohli");
});
