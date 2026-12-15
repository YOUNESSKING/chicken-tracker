// The chick arrival form and Recent entries, in a real browser.
// Run: node --no-warnings test/browser-arrival.e2e.mjs [form.png] [recent.png]
import http from "node:http";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createEnv, loadWorker, call, TESTER } from "./harness.mjs";
import { farmTabs, TAB } from "./fixtures.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const realFetch = globalThis.fetch;
const { env, sheet } = createEnv({ tabs: farmTabs() });
const worker = await loadWorker();
const saved = await call(worker, env, "/api/save", { requestId: crypto.randomUUID(), id: crypto.randomUUID(), type: "arrival", farm: "Tiznit", round: "1", notes: "", date: "2026-03-05", chicks: "22000" });
assert.equal(saved.status, 200);
const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request("http://localhost:" + server.address().port + req.url, { method: req.method, headers: req.headers, body });
  const response = await worker.fetch(request, env, { access: { getIdentity: async () => ({ email: TESTER, name: "Tester" }) }, waitUntil() {} });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:" + server.address().port + "/");
  await page.waitForFunction(() => document.querySelector("#farm option[value='Tiznit']"));
  // Rounds > Chicks arrival.
  await page.locator("#groups button").nth(1).click();
  await page.locator("#types button").nth(1).click();
  await page.selectOption("#farm", "Tiznit");
  await page.dispatchEvent("#farm", "change");
  // Round 1 is in the list and the form says its chicks are already recorded.
  assert.ok(await page.$("#round option[value='1']"), "round 1 can be chosen");
  await page.selectOption("#round", "1");
  await page.dispatchEvent("#round", "change");
  await page.waitForSelector("#arrivalNotice:not(.hidden)");
  assert.match(await page.textContent("#arrivalNotice"), /22,000/);
  assert.match(await page.textContent("#arrivalNotice"), /05\/03\/2026/);
  assert.ok(!(await page.isVisible("#save")), "no second arrival can be sent");
  if (process.argv[2]) await page.screenshot({ path: process.argv[2], fullPage: true });
  // Edit corrects it.
  await page.click("#editArrival");
  await page.waitForSelector("#editingBanner:not(.hidden)");
  assert.equal(await page.inputValue("#chicks"), "22000");
  await page.fill("#chicks", "21800");
  await page.click("#save");
  await page.waitForFunction(() => /21,800/.test(document.querySelector("#toast")?.textContent));
  assert.equal(sheet.get(TAB.Rounds).slice(2).find((r) => r?.[2] === 1)[5], 21800);
  // Recent entries lists the arrival and the round start.
  await page.locator("#groups button").nth(3).click();
  await page.waitForFunction(() => /21,800/.test(document.querySelector("#recentItems")?.textContent));
  if (process.argv[3]) await page.screenshot({ path: process.argv[3], fullPage: true });
  assert.deepEqual(errors, []);
  console.log("browser arrival check passed");
} finally {
  await browser.close();
  server.close();
  globalThis.fetch = realFetch;
}
