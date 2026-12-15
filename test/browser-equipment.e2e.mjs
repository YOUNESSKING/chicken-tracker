// Equipment types are picked from a dropdown, and a new type joins it at once.
// Run: node --no-warnings test/browser-equipment.e2e.mjs [screenshot.png]
import http from "node:http";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createEnv, loadWorker, call, TESTER } from "./harness.mjs";
import { farmTabs, TAB } from "./fixtures.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const realFetch = globalThis.fetch;
const { env, sheet } = createEnv({ tabs: farmTabs() });
const worker = await loadWorker();
const saved = await call(worker, env, "/api/save", { requestId: crypto.randomUUID(), id: crypto.randomUUID(), type: "equipmentType", farm: "Tiznit", equipmentType: "Feeders" });
assert.equal(saved.status, 200, JSON.stringify(saved.body));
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
  await page.selectOption("#farm", "Tiznit");
  await page.dispatchEvent("#farm", "change");
  await page.locator("#types button", { hasText: /معدات/ }).first().click();
  // The saved type is in a dropdown.
  assert.equal(await page.evaluate(() => document.querySelector("#equipmentType").tagName), "SELECT");
  const options = () => page.$$eval("#equipmentType option", (o) => o.map((x) => x.value).filter(Boolean));
  assert.deepEqual(await options(), ["Feeders"]);
  // It looks like a list: the arrow image is allowed to load.
  const arrow = await page.evaluate(async () => { const img = new Image(); img.src = getComputedStyle(document.querySelector("#equipmentType")).backgroundImage.slice(5, -2); return new Promise((r) => { img.onload = () => r(true); img.onerror = () => r(false); }); });
  assert.ok(arrow, "dropdown arrow is drawn");
  // A new type is added once and selected straight away.
  await page.locator("#fields button", { hasText: /＋/ }).click();
  await page.fill("#newEquipmentTypeName", "Heaters");
  await page.locator("#newEquipmentTypeBox button").click();
  await page.waitForFunction(() => document.querySelector("#equipmentType").value === "Heaters");
  assert.deepEqual(await options(), ["Feeders", "Heaters"]);
  // Saving the equipment keeps both types in the list for next time.
  await page.fill("#amount", "1485");
  await page.click("#save");
  await page.waitForFunction(() => /1,485/.test(document.querySelector("#toast")?.textContent));
  const row = sheet.get(TAB.Equipment).slice(2).find((r) => r?.[0]);
  assert.equal(row[6], "Heaters");
  await page.waitForFunction(() => document.querySelectorAll("#equipmentType option").length === 3);
  await page.selectOption("#equipmentType", "Feeders");
  if (process.argv[2]) await page.screenshot({ path: process.argv[2], fullPage: true });
  assert.deepEqual(errors, []);
  console.log("browser equipment check passed");
} finally {
  await browser.close();
  server.close();
  globalThis.fetch = realFetch;
}
