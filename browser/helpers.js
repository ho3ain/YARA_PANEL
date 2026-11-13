/**
 * Shared OPS-112 browser helpers. State comes from the global setup's
 * .actors.json (generated at runtime, gitignored) — nothing is hard-coded.
 */
const fs = require("node:fs");
const path = require("node:path");
const { test: base, expect } = require("@playwright/test");

const ARTIFACT = path.join(__dirname, ".actors.json");

function actors() {
  return JSON.parse(fs.readFileSync(ARTIFACT, "utf8"));
}

/** Real form login against the real backend; the token lands in localStorage. */
async function login(page, actor) {
  await page.goto("/login");
  await page.getByLabel("ایمیل").fill(actor.email);
  await page.getByRole("textbox", { name: "رمز عبور" }).fill(actor.password);
  await page.getByRole("button", { name: "ورود" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

const test = base.extend({
  actors: async ({}, use) => {
    await use(actors());
  },
});

module.exports = { test, expect, login, actors };
