// The owner moves the data to D1 from the admin panel, in a real browser.
// Run: node --no-warnings test/browser-admin.e2e.mjs
import http from "node:http";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createEnv, loadWorker, ADMIN } from "./harness.mjs";
import { freshTabs } from "./fixtures.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const { env } = createEnv({ tabs: freshTabs() });
env.SHEET_MODEL_VERSION = "2";
const worker = await loadWorker();
const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const request = new Request("http://localhost:" + server.address().port + req.url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
  const response = await worker.fetch(request, env, { access: { getIdentity: async () => ({ email: ADMIN, name: "Owner" }) }, waitUntil() {} });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto("http://localhost:" + server.address().port + "/");
  // The owner opens Account > Manage people.
  await page.waitForFunction(() => !document.querySelector("#managePeople").classList.contains("hidden"));
  await page.getByText("الحساب", { exact: true }).first().click();
  await page.click("#managePeople");
  await page.click("#dataSourcePanel summary");
  await page.click("#loadDataSource");
  await page.waitForFunction(() => /Google Sheet/.test(document.querySelector("#dataSourceInfo").textContent));
  await page.click("#useD1");
  await page.waitForFunction(() => /database; the Google Sheet is a copy/.test(document.querySelector("#dataSourceInfo").textContent));
  assert.equal(env.DB.raw.prepare("SELECT value FROM settings WHERE name='data_source'").get().value, "d1");
  assert.ok(await page.isVisible("#useSheet"));
  assert.ok(!(await page.isVisible("#useD1")));
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  assert.deepEqual(errors, []);
  console.log("browser admin check passed");
} finally {
  await browser.close();
  server.close();
}
