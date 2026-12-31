import { data, expect, slug, test } from "./helpers.js";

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
  expect(html).toContain(`<title>${team} | IPLytics</title>`);
  expect(html).toContain('property="og:image"');
});

test("a wrong address says so", async ({ page }) => {
  await page.goto("/players/nobody-at-all");
  await expect(page.locator("h1")).toHaveText("No player at this address");
});
