// End-to-end check of the phone's offline queue, in a real browser.
// Run: node --no-warnings test/browser-queue.e2e.mjs
import http from "node:http";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createEnv, loadWorker, TESTER } from "./harness.mjs";
import { farmTabs, rent, TAB } from "./fixtures.mjs";

// Playwright is preinstalled globally, which only require() can find.
const { chromium } = createRequire(import.meta.url)("playwright");
const realFetch = globalThis.fetch;
const { env, sheet } = createEnv({ tabs: farmTabs() });
const worker = await loadWorker();
const saves = [];
const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const url = "http://localhost:" + server.address().port + req.url;
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  if (req.url === "/api/save") saves.push(JSON.parse(body).id);
  const request = new Request(url, { method: req.method, headers: req.headers, body });
  const response = await worker.fetch(request, env, { access: { getIdentity: async () => ({ email: TESTER, name: "Tester" }) } });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});
await new Promise((r) => server.listen(0, r));

const bad = { requestId: crypto.randomUUID(), id: crypto.randomUUID(), type: "expense", farm: "Tiznit", round: "1", notes: "", date: "2025-12-01", category: "Medicine", label: "", quantity: "", amount: "100" };
const good = rent({ amount: "4321" });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addInitScript(([k, q]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, q); }, ["tiznit.queue." + TESTER, JSON.stringify([bad, good])]);
  page.on("pageerror", (e) => console.log("page error:", e.message));
  await page.goto("http://localhost:" + server.address().port + "/");
  await page.waitForFunction(() => document.querySelector("#queueLabel")?.textContent.includes("2"));
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await page.waitForFunction(() => document.querySelector("#queueLabel")?.textContent.includes("1"), null, { timeout: 15000 });

  const rows = sheet.get(TAB["Rent Payments"]).slice(2).filter((r) => r?.[0]);
  assert.deepEqual(rows.map((r) => r[3]), [4321], "the good entry behind the bad one reached the sheet");
  const stored = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), "tiznit.queue." + TESTER));
  assert.equal(stored.length, 1);
  assert.equal(stored[0].id, bad.id);
  assert.match(stored[0].rejected, /outside lease/);
  assert.match(await page.textContent("#queueItems"), /outside lease/, "the reason is shown next to the entry");
  // One message says both what was saved and what was not.
  await page.waitForFunction(() => /4,321/.test(document.querySelector("#toast")?.textContent));
  assert.match(await page.textContent("#toast"), /outside lease/);
  assert.ok(await page.isVisible("#toast"));
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });

  // Coming back online again does not resend the rejected entry...
  const before = saves.length;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await page.waitForTimeout(1000);
  assert.equal(saves.length, before);
  // ...but pressing Sync tries it once more (e.g. after the problem was fixed).
  await page.evaluate(() => { document.querySelector("#queueDetails").open = true; });
  await page.click("#sync");
  await page.waitForTimeout(1000);
  assert.equal(saves.length, before + 1);
  // When everything goes through, the message is green and names the entry.
  const page2 = await browser.newPage();
  await page2.addInitScript(([k, q]) => localStorage.setItem(k, q), ["tiznit.queue." + TESTER, JSON.stringify([rent({ amount: "70000" })])]);
  await page2.goto("http://localhost:" + server.address().port + "/");
  await page2.waitForFunction(() => document.querySelector("#queueLabel")?.textContent.includes("1"));
  await page2.evaluate(() => window.dispatchEvent(new Event("online")));
  await page2.waitForFunction(() => /70,000/.test(document.querySelector("#toast")?.textContent), null, { timeout: 15000 });
  assert.match(await page2.getAttribute("#toast", "class"), /toast-ok/);
  if (process.argv[3]) await page2.screenshot({ path: process.argv[3] });
  console.log("browser queue check passed");
} finally {
  await browser.close();
  server.close();
  globalThis.fetch = realFetch;
}
