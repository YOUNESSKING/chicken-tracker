import test from "node:test";
import assert from "node:assert/strict";
import { createEnv, loadWorker, call, serial } from "./harness.mjs";
import { farmTabs, TAB } from "./fixtures.mjs";

async function setup() {
  const ctx = createEnv({ tabs: farmTabs() });
  return { ...ctx, worker: await loadWorker() };
}
const id = () => crypto.randomUUID();
const arrival = (over = {}) => ({ requestId: id(), id: id(), type: "arrival", farm: "Tiznit", round: "1", notes: "", date: "2026-03-05", chicks: "22000", ...over });
const round1 = (sheet) => sheet.get(TAB.Rounds).slice(2).find((r) => r?.[2] === 1);

test("the round start and the chick arrival show in Recent entries", async () => {
  const { env, worker } = await setup();
  assert.equal((await call(worker, env, "/api/save", arrival())).status, 200);
  const recent = (await call(worker, env, "/api/recent")).body;
  const a = recent.find((x) => x.type === "arrival");
  assert.ok(a, "arrival listed");
  assert.equal(a.chicks, 22000);
  assert.equal(a.date, "2026-03-05");
  assert.equal(a.round, 1);
  assert.ok(recent.find((x) => x.type === "start" && x.round === 1), "round start listed");
});

test("a second arrival for the same round is still refused", async () => {
  const { env, worker } = await setup();
  await call(worker, env, "/api/save", arrival());
  const r = await call(worker, env, "/api/save", arrival({ chicks: "100" }));
  assert.equal(r.status, 400);
});

test("the chick arrival can be corrected from Recent entries", async () => {
  const { env, worker, sheet } = await setup();
  await call(worker, env, "/api/save", arrival());
  const a = (await call(worker, env, "/api/recent")).body.find((x) => x.type === "arrival");
  const r = await call(worker, env, "/api/save", arrival({ id: a.id, edit: true, expectedRevision: a.expectedRevision, chicks: "21500", date: "2026-03-06" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const row = round1(sheet);
  assert.equal(row[5], 21500);
  assert.equal(Math.floor(row[7]), serial("2026-03-06"));
  // An edit made from an old copy of the entry is refused.
  const stale = await call(worker, env, "/api/save", arrival({ id: a.id, edit: true, expectedRevision: a.expectedRevision, chicks: "21000" }));
  assert.equal(stale.status, 400);
});

test("the arrival cannot move after deaths already logged", async () => {
  const { env, worker } = await setup();
  await call(worker, env, "/api/save", arrival());
  const dead = await call(worker, env, "/api/save", { requestId: id(), id: id(), type: "mortality", farm: "Tiznit", round: "1", notes: "", date: "2026-03-10", deaths: "50" });
  assert.equal(dead.status, 200, JSON.stringify(dead.body));
  const a = (await call(worker, env, "/api/recent")).body.find((x) => x.type === "arrival");
  const r = await call(worker, env, "/api/save", arrival({ id: a.id, edit: true, expectedRevision: a.expectedRevision, date: "2026-03-12" }));
  assert.equal(r.status, 400);
  const fewer = await call(worker, env, "/api/save", arrival({ id: a.id, edit: true, expectedRevision: a.expectedRevision, chicks: "10" }));
  assert.equal(fewer.status, 400);
});
