import test from "node:test";
import assert from "node:assert/strict";
import { createEnv, loadWorker, call, serial } from "./harness.mjs";
import { farmTabs, rent, TAB } from "./fixtures.mjs";

async function setup(opts = {}) {
  const ctx = createEnv({ tabs: farmTabs(opts.lease), ...opts });
  return { ...ctx, worker: await loadWorker() };
}
const rentRows = (sheet) => sheet.get(TAB["Rent Payments"]).slice(2).filter((r) => r?.[0]);
const requestStates = (env) => env.DB.raw.prepare("SELECT state, count(*) n FROM requests GROUP BY state").all();
const expense = (over = {}) => ({
  requestId: crypto.randomUUID(), id: crypto.randomUUID(), type: "expense", farm: "Tiznit", round: "1",
  notes: "", date: "2026-03-10", category: "Medicine", label: "", quantity: "", amount: "100", ...over,
});

test("rent paid before the lease start can be entered", async () => {
  const { env, worker, sheet } = await setup();
  const r = await call(worker, env, "/api/save", rent({ date: "2025-01-10", rentPeriodFrom: "2025-01-01", rentPeriodThrough: "2025-06-30" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const [row] = rentRows(sheet);
  assert.equal(Math.floor(row[2]), serial("2025-01-10"));
  assert.equal(row[3], 3000);
});

test("rent can be entered for a farm whose lease dates are not set", async () => {
  const { env, worker } = await setup({ lease: { leaseStart: "", leaseEnd: "" } });
  const r = await call(worker, env, "/api/save", rent({ date: "2024-11-02" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
});

test("an old rent payment can still be edited", async () => {
  const { env, worker, sheet } = await setup();
  const first = rent({ date: "2025-02-01" });
  assert.equal((await call(worker, env, "/api/save", first)).status, 200);
  const recent = (await call(worker, env, "/api/recent")).body.find((x) => x.id === first.id);
  const r = await call(worker, env, "/api/save", rent({ id: first.id, edit: true, expectedRevision: recent.expectedRevision, date: "2025-02-03", amount: "3500" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(rentRows(sheet)[0][3], 3500);
});

test("rent period still has to be in order", async () => {
  const { env, worker } = await setup();
  const r = await call(worker, env, "/api/save", rent({ rentPeriodFrom: "2026-05-01", rentPeriodThrough: "2026-04-01" }));
  assert.equal(r.status, 400);
});

test("other entries still have to fall inside the lease", async () => {
  const { env, worker } = await setup();
  const r = await call(worker, env, "/api/save", expense({ date: "2025-12-01" }));
  assert.equal(r.status, 400);
  assert.match(r.body.error, /outside lease/);
});

test("a write Google rejects for good does not block later writes", async () => {
  const { env, worker, control } = await setup();
  const bad = rent();
  control.failWrites = () => 400;
  const r1 = await call(worker, env, "/api/save", bad);
  assert.equal(r1.status, 400);
  assert.equal(r1.body.error, "SHEET_REQUEST_FAILED");
  control.failWrites = null;
  const r2 = await call(worker, env, "/api/save", rent());
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  // Sending the failed entry again really saves it, instead of answering "duplicate".
  const r3 = await call(worker, env, "/api/save", bad);
  assert.deepEqual(r3.body, { ok: true });
  assert.deepEqual(requestStates(env).map((x) => [x.state, x.n]), [["complete", 2]]);
});

test("a write that fails for a while is kept and replayed before the next one", async () => {
  const { env, worker, sheet, control } = await setup();
  control.failWrites = () => 503;
  const first = rent({ amount: "1111" });
  const r1 = await call(worker, env, "/api/save", first);
  assert.equal(r1.status, 503, JSON.stringify(r1.body));
  assert.deepEqual(requestStates(env).map((x) => x.state), ["pending"]);
  control.failWrites = null;
  const r2 = await call(worker, env, "/api/save", rent({ amount: "2222" }));
  assert.equal(r2.status, 200);
  assert.deepEqual(rentRows(sheet).map((r) => r[3]).sort(), [1111, 2222]);
  // The phone retries the first entry: it is already in, and not written twice.
  assert.deepEqual((await call(worker, env, "/api/save", first)).body, { ok: true, duplicate: true });
  assert.equal(rentRows(sheet).length, 2);
});

test("hitting Google's rate limit once is retried instead of failing", async () => {
  const { env, worker, control, sheet } = await setup();
  let calls = 0;
  control.failWrites = () => (calls++ === 0 ? 429 : null);
  const r = await call(worker, env, "/api/save", rent());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(rentRows(sheet).length, 1);
});

test("a rate limit that lasts is reported as retryable (429), not as a rejected entry", async () => {
  const { env, worker, control } = await setup();
  control.failWrites = () => 429;
  const r = await call(worker, env, "/api/save", rent());
  assert.equal(r.status, 429);
});
