import test from "node:test";
import assert from "node:assert/strict";
import { createEnv, loadWorker, call, serial, ADMIN } from "./harness.mjs";
import { farmTabs, freshTabs, rent, TAB, FRESH } from "./fixtures.mjs";

async function setup({ fresh = true } = {}) {
  const ctx = createEnv({ tabs: fresh ? freshTabs() : farmTabs() });
  if (fresh) ctx.env.SHEET_MODEL_VERSION = "2";
  return { ...ctx, worker: await loadWorker() };
}
const admin = (s, path, body) => call(s.worker, s.env, path, body, ADMIN);
const user = (s, path, body) => call(s.worker, s.env, path, body);
const toD1 = async (s) => {
  const r = await admin(s, "/api/data-source", { source: "d1" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body;
};
const stored = (s, title) => JSON.parse(s.env.DB.raw.prepare("SELECT rows FROM sheet_tabs WHERE title=?").get(title).rows);
const dataRows = (rows) => rows.slice(2).filter((r) => r?.[0]);
const pending = (s) => s.env.DB.raw.prepare("SELECT count(*) n FROM mirror").get().n;
const expense = (over = {}) => ({
  requestId: crypto.randomUUID(), id: crypto.randomUUID(), type: "expense", farm: "Tiznit", round: "1",
  notes: "", date: "2026-03-10", category: "Medicine", label: "", quantity: "", amount: "100", ...over,
});

test("only the owner can switch the data source", async () => {
  const s = await setup();
  assert.equal((await user(s, "/api/data-source", { source: "d1" })).status, 403);
  assert.equal((await user(s, "/api/data-source")).status, 403);
});

test("switching copies every tab of the sheet into D1", async () => {
  const s = await setup();
  const status = await toD1(s);
  assert.equal(status.source, "d1");
  assert.equal(s.env.DB.raw.prepare("SELECT count(*) n FROM sheet_tabs").get().n, s.sheet.size);
  const trim = (rows) => dataRows(rows).map((r) => { const c = r.slice(); while (c.length && c.at(-1) === "") c.pop(); return c; });
  assert.deepEqual(trim(stored(s, TAB.Farms)), trim(s.sheet.get(TAB.Farms)));
  assert.equal((await admin(s, "/api/data-source", { source: "d1" })).body.error, "ALREADY_USING_D1");
});

test("with D1 as the source, opening the app does not read Google at all", async () => {
  const s = await setup();
  await toD1(s);
  const before = s.stats.calls;
  for (const path of ["/api/config", "/api/recent", "/api/workspace"]) {
    const r = await user(s, path);
    assert.equal(r.status, 200, path + " " + JSON.stringify(r.body));
  }
  assert.equal(s.stats.calls, before);
});

test("a save lands in D1 and is copied to the Google Sheet", async () => {
  const s = await setup();
  await toD1(s);
  const r = await user(s, "/api/save", rent({ amount: "1234" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(dataRows(stored(s, TAB["Rent Payments"])).map((x) => x[3]), [1234]);
  assert.deepEqual(dataRows(s.sheet.get(TAB["Rent Payments"])).map((x) => x[3]), [1234]);
  assert.equal(pending(s), 0);
  assert.ok((await user(s, "/api/recent")).body.some((x) => x.amount === 1234));
});

test("saving keeps working while Google is down, and the copy catches up later", async () => {
  const s = await setup();
  await toD1(s);
  s.control.googleDown = true;
  const r = await user(s, "/api/save", rent({ amount: "777" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(pending(s), 1);
  const status = (await admin(s, "/api/data-source")).body;
  assert.equal(status.pending, 1);
  assert.equal(status.lastError, "GOOGLE_UNAVAILABLE");
  assert.equal(dataRows(s.sheet.get(TAB["Rent Payments"])).length, 0);
  s.control.googleDown = false;
  await user(s, "/api/config"); // any request copies what is waiting
  assert.equal(pending(s), 0);
  assert.deepEqual(dataRows(s.sheet.get(TAB["Rent Payments"])).map((x) => x[3]), [777]);
});

test("the scheduled job copies waiting writes without anyone using the app", async () => {
  const s = await setup();
  await toD1(s);
  s.control.googleDown = true;
  await user(s, "/api/save", rent());
  s.control.googleDown = false;
  await s.worker.scheduled({}, s.env, { waitUntil() {} });
  assert.equal(pending(s), 0);
  assert.equal(dataRows(s.sheet.get(TAB["Rent Payments"])).length, 1);
});

test("farm setup: D1 keeps the farm row, Google gets the cells on the settings tab", async () => {
  const s = await setup();
  await toD1(s);
  const r = await admin(s, "/api/save", { requestId: crypto.randomUUID(), id: crypto.randomUUID(), type: "farmSetup", farm: "Tiznit", round: "", notes: "", leaseStart: "2026-02-01", leaseEnd: "2027-06-30", annualRent: "48000" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const farm = dataRows(stored(s, TAB.Farms))[0];
  assert.equal(Math.floor(farm[1]), serial("2026-02-01"));
  assert.equal(farm[6], 48000);
  // In the real workbook the farm row is formulas fed by the settings tab.
  const settings = s.sheet.get(FRESH.settings);
  assert.equal(Math.floor(settings[7][1]), serial("2026-02-01"), "lease start in settings!B8");
  assert.equal(Math.floor(settings[8][1]), serial("2027-06-30"), "lease end in settings!B9");
  assert.equal(settings[6][1], 48000, "annual rent in settings!B7");
  assert.equal(Math.floor(dataRows(s.sheet.get(TAB.Farms))[0][1]), serial("2026-03-01"), "farm row in Google left to its formulas");
  const config = (await admin(s, "/api/config")).body;
  assert.equal(config.farms[0].leaseStart, "2026-02-01");
});

test("removing and adding keeps D1 and the Google Sheet row for row the same", async () => {
  const s = await setup({ fresh: false });
  await toD1(s);
  const a = expense({ amount: "10" }), b = expense({ amount: "20" });
  for (const e of [a, b]) assert.equal((await user(s, "/api/save", e)).status, 200);
  const recent = (await user(s, "/api/recent")).body.find((x) => x.id === a.id);
  const removed = await user(s, "/api/remove", { requestId: crypto.randomUUID(), id: a.id, type: "expense", expectedRevision: recent.expectedRevision });
  assert.equal(removed.status, 200, JSON.stringify(removed.body));
  assert.equal((await user(s, "/api/save", expense({ amount: "30" }))).status, 200);
  const amounts = (await user(s, "/api/recent")).body.filter((x) => x.type === "expense").map((x) => x.amount).sort();
  assert.deepEqual(amounts, [20, 30]);
  for (const title of [TAB.Expenses, TAB.Rounds, TAB.Farms]) {
    const google = s.sheet.get(title).slice(2).map((r) => (r || []).map((v) => v ?? ""));
    const d1 = stored(s, title).slice(2);
    const cut = (rows) => rows.map((r) => { const c = r.slice(0, 10); while (c.length && c.at(-1) === "") c.pop(); return c; });
    assert.deepEqual(cut(d1), cut(google), title);
  }
});

test("going back to the sheet waits until Google has every write", async () => {
  const s = await setup();
  await toD1(s);
  s.control.googleDown = true;
  await user(s, "/api/save", rent({ amount: "555" }));
  const refused = await admin(s, "/api/data-source", { source: "sheet" });
  assert.equal(refused.body.error, "MIRROR_NOT_EMPTY");
  s.control.googleDown = false;
  const ok = await admin(s, "/api/data-source", { source: "sheet" });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal(ok.body.source, "sheet");
  const before = s.stats.reads;
  const recent = await user(s, "/api/recent");
  assert.ok(s.stats.reads > before, "reads come from Google again");
  assert.ok(recent.body.some((x) => x.amount === 555), "including what was saved while D1 was the source");
});
