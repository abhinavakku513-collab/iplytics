import { readFileSync } from "node:fs";
import { expect, test as base } from "@playwright/test";

export const data = (name) => JSON.parse(readFileSync(new URL(`../../src/data/${name}.json`, import.meta.url), "utf8"));
export const slug = (name) => name.normalize("NFKD").replace(/[^\x20-\x7e]/g, "").toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Every test fails if the page logs an error.
export const test = base.extend({
  page: async ({ page }, run) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await run(page);
    expect(errors).toEqual([]);
  },
});
export { expect };
