import { data, expect, slug, test } from "./helpers.js";

const stats = data("stats"), matches = data("matches").rows, names = data("player_names");
const every = (list, n) => list.filter((_, i) => i % n === 0);
const groups = {
  "main pages": ["/", "/seasons", "/teams", "/players", "/duels", "/grounds", "/records", "/predict", "/winners", "/stages", "/partnerships", "/playoffs", "/playoffs/2016", "/quiz"],
  seasons: stats.seasons.map((s) => `/seasons/${s.season}`),
  teams: Object.keys(stats.teams).map((t) => `/teams/${slug(t)}`),
  grounds: Object.keys(data("grounds")).map((g) => `/grounds/${slug(g)}`),
  matches: [...every(matches, 60), matches.at(-1)].map((m) => `/matches/${m[0]}`),
  players: every(names, 30).map((n) => `/players/${slug(n)}`),
};

for (const [name, paths] of Object.entries(groups)) {
  test(`${name} open, show real values and fit the screen`, async ({ page }) => {
    test.setTimeout(120_000);
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator("h1"), path).toBeVisible();
      await expect(page.locator(".loading"), path).toHaveCount(0);
      const text = await page.locator("main").innerText();
      expect(text, path).not.toMatch(/NaN|undefined|Infinity|at this address/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${path} is too wide`).toBeLessThanOrEqual(0);
    }
  });
}
