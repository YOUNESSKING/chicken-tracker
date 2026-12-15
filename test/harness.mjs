// Runs the real Worker against an in-memory Google Sheet and a SQLite-backed
// stand-in for D1. No network, no real credentials.
import { DatabaseSync } from "node:sqlite";
import { generateKeyPairSync } from "node:crypto";

const serial = (iso) => Date.UTC(...iso.split("-").map((n, i) => (i === 1 ? n - 1 : +n))) / 864e5 + 25569;
export { serial };

function d1() {
  const db = new DatabaseSync(":memory:");
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => db.prepare(sql).run(...args),
    _exec: () => (/RETURNING|^\s*SELECT/i.test(sql) ? db.prepare(sql).all(...args) : db.prepare(sql).run(...args)),
  });
  return {
    raw: db,
    prepare: (sql) => stmt(sql),
    exec: async (sql) => db.exec(sql),
    batch: async (list) => {
      db.exec("BEGIN");
      try { const r = list.map((s) => s._exec()); db.exec("COMMIT"); return r; }
      catch (e) { db.exec("ROLLBACK"); throw e; }
    },
  };
}

const colIndex = (letters) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const parseRange = (range) => {
  const whole = range.match(/^'((?:[^']|'')+)'$/);
  if (whole) return { tab: whole[1].replace(/''/g, "'"), col: 0, row: 1, endRow: Infinity };
  const m = range.match(/^'((?:[^']|'')+)'!([A-Z]+)(\d+)(?::([A-Z]+)(\d*))?$/);
  if (!m) throw Error("bad range " + range);
  return { tab: m[1].replace(/''/g, "'"), col: colIndex(m[2]), row: +m[3], endCol: m[4] ? colIndex(m[4]) : undefined, endRow: m[5] ? +m[5] : m[4] ? Infinity : +m[3] };
};

export function createEnv({ tabs = {}, failWrites = null } = {}) {
  // failWrites(body) may return an HTTP status to fail that write with.
  const sheet = new Map(Object.entries(tabs).map(([k, rows]) => [k, rows.map((r) => r.slice())]));
  const stats = { reads: 0, writes: 0, tokenCalls: 0, calls: 0 };
  const control = { failWrites };
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const env = {
    DB: d1(),
    GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: "test@example.iam", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) }),
    GOOGLE_SHEET_ID: "test-sheet",
    ADMIN_EMAIL: ADMIN,
  };
  addMember(env, TESTER);
  const rowsOf = (tab) => { if (!sheet.has(tab)) sheet.set(tab, [[], []]); return sheet.get(tab); };
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    const ok = (body) => new Response(JSON.stringify(body), { status: 200 });
    if (url.host === "oauth2.googleapis.com") { stats.tokenCalls++; return ok({ access_token: "t", expires_in: 3600 }); }
    if (url.host !== "sheets.googleapis.com") throw Error("unexpected fetch " + url);
    stats.calls++;
    if (control.googleDown) return new Response("{}", { status: 503 });
    if (url.pathname.endsWith(":batchUpdate") && !url.pathname.includes("/values")) {
      const body = JSON.parse(init.body);
      const replies = body.requests.map((r) => {
        if (r.addSheet) { rowsOf(r.addSheet.properties.title); return { addSheet: { properties: { sheetId: sheet.size } } }; }
        return {};
      });
      return ok({ replies });
    }
    if (url.pathname.endsWith("/values:batchUpdate")) {
      stats.writes++;
      const body = JSON.parse(init.body);
      const failStatus = control.failWrites?.(body);
      if (failStatus) return new Response(JSON.stringify({ error: {} }), { status: failStatus });
      for (const { range, values } of body.data) {
        const { tab, col, row } = parseRange(range), rows = rowsOf(tab);
        values.forEach((vals, i) => {
          const r = (rows[row - 1 + i] ??= []);
          vals.forEach((v, j) => (r[col + j] = v));
        });
      }
      return ok({});
    }
    if (url.pathname.endsWith("/values:batchGet")) {
      stats.reads++;
      const valueRanges = url.searchParams.getAll("ranges").map((range) => {
        const { tab, col, row, endCol, endRow } = parseRange(range);
        if (!sheet.has(tab)) throw Error("batchGet of missing tab " + tab);
        const values = sheet.get(tab).slice(row - 1, endRow).map((r) => {
          const cells = (r || []).slice(col, endCol === undefined ? undefined : endCol + 1).map((v) => v ?? "");
          while (cells.length && (cells.at(-1) === "" || cells.at(-1) == null)) cells.pop();
          return cells;
        });
        while (values.length && !values.at(-1).length) values.pop();
        return { range, values };
      });
      return ok({ valueRanges });
    }
    if (url.searchParams.get("fields")) return ok({ sheets: [...sheet.keys()].map((title, i) => ({ properties: { title, sheetId: i } })) });
    throw Error("unhandled sheets call " + url);
  };
  return { env, sheet, stats, control };
}

export const TESTER = "tester@example.com";
export const ADMIN = "admin@example.com";
const SCHEMA = "CREATE TABLE IF NOT EXISTS members(email TEXT PRIMARY KEY,name TEXT NOT NULL,permissions TEXT NOT NULL,disabled INTEGER NOT NULL DEFAULT 0);";
export function addMember(env, email, permissions = { view: true, add: true, edit: true, remove: true }) {
  env.DB.raw.exec(SCHEMA);
  env.DB.raw.prepare("INSERT OR REPLACE INTO members VALUES(?,?,?,0)").run(email, "Tester", JSON.stringify(permissions));
}

export async function loadWorker() {
  return (await import("../src/worker.js?" + Math.random())).default;
}

export function call(worker, env, path, body, email = TESTER) {
  const origin = "https://tracker.test";
  const request = new Request(origin + path, body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body),
  });
  const background = [];
  const ctx = { access: { getIdentity: async () => ({ email, name: "Test" }) }, waitUntil: (p) => background.push(p) };
  return worker.fetch(request, env, ctx).then(async (r) => {
    await Promise.all(background);
    return { status: r.status, body: await r.json() };
  });
}
