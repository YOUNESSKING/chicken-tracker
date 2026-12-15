var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.bundle.mjs
var firebaseKeys = { expires: 0, keys: [] };
var decodeTokenPart = /* @__PURE__ */ __name((s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))), "decodeTokenPart");
async function verifyFirebaseToken(request, env) {
  const raw = request.headers.get("Authorization") || "";
  if (!raw.startsWith("Bearer ") || !env.FIREBASE_PROJECT_ID) throw Error("UNAUTHENTICATED");
  try {
    const token = raw.slice(7);
    if (token.length > 16e3) throw Error();
    const parts = token.split(".");
    if (parts.length !== 3) throw Error();
    const head = decodeTokenPart(parts[0]), claims = decodeTokenPart(parts[1]);
    const now = Math.floor(Date.now() / 1e3), project = env.FIREBASE_PROJECT_ID;
    if (head.alg !== "RS256" || typeof head.kid !== "string" || claims.aud !== project || claims.iss !== "https://securetoken.google.com/" + project || !Number.isFinite(claims.exp) || claims.exp <= now || !Number.isFinite(claims.iat) || claims.iat > now + 60 || !Number.isFinite(claims.auth_time) || claims.auth_time > now + 60 || typeof claims.sub !== "string" || !claims.sub.length || claims.sub.length > 128 || claims.email_verified !== true || typeof claims.email !== "string") throw Error();
    if (firebaseKeys.expires < Date.now()) {
      const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
      if (!r.ok) throw Error();
      const data = await r.json();
      firebaseKeys = { keys: data.keys, expires: Date.now() + 36e5 };
    }
    const jwk = firebaseKeys.keys.find((k) => k.kid === head.kid);
    if (!jwk) throw Error();
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const sig = Uint8Array.from(atob(parts[2].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, new TextEncoder().encode(parts[0] + "." + parts[1]))) throw Error();
    return { email: claims.email, name: claims.name || claims.email, verified: true, uid: claims.sub };
  } catch {
    throw Error("UNAUTHENTICATED");
  }
}
__name(verifyFirebaseToken, "verifyFirebaseToken");
var ACTIONS = Object.freeze(["view", "add", "edit", "remove"]);
var PARTNER_DEFAULTS = Object.freeze({ view: true, add: true, edit: true, remove: false });
var ADMIN_EMAIL = "younessfakiri123@gmail.com";
function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}
__name(normalizeEmail, "normalizeEmail");
// The ADMIN_EMAIL variable, when set in Cloudflare, replaces the built-in owner.
var adminOverride = null;
var ownerEmail = /* @__PURE__ */ __name(() => adminOverride || ADMIN_EMAIL, "ownerEmail");
function authorize(identity, members, action) {
  if (!identity?.verified || !normalizeEmail(identity.email)) throw new Error("UNAUTHENTICATED");
  const email = normalizeEmail(identity.email);
  if (email === ownerEmail()) return { email, name: identity.name || "\u064A\u0648\u0646\u0633", admin: true };
  const member = members.find((m) => normalizeEmail(m.email) === email);
  const allowed = action === "open" ? ACTIONS.some((a) => member?.permissions?.[a] === true) : ACTIONS.includes(action) && member?.permissions?.[action] === true;
  if (!member || member.disabled || !allowed) throw new Error("FORBIDDEN");
  return { email, name: member.name, admin: false };
}
__name(authorize, "authorize");
function changeMember(identity, members, input) {
  const actor2 = authorize(identity, members, "manage");
  if (!actor2.admin) throw new Error("FORBIDDEN");
  const email = normalizeEmail(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("INVALID_EMAIL");
  if (email === ownerEmail()) throw new Error("OWNER_ACCESS_PROTECTED");
  const name = String(input.name || "").trim();
  if (!name || name.length > 100) throw new Error("INVALID_NAME");
  const permissions = Object.fromEntries(ACTIONS.map((a) => [a, input.permissions?.[a] === true]));
  return { email, name, disabled: input.disabled === true, permissions };
}
__name(changeMember, "changeMember");
function createCore(raw, changed) {
  const data = structuredClone(raw);
  const localDate = /* @__PURE__ */ __name((date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Casablanca" }).format(date), "localDate");
  const Utilities = { formatDate: /* @__PURE__ */ __name((date, zone, format) => localDate(date), "formatDate"), getUuid: /* @__PURE__ */ __name(() => crypto.randomUUID(), "getUuid") };
  const LockService = { getScriptLock: /* @__PURE__ */ __name(() => ({ waitLock() {
  }, releaseLock() {
  } }), "getScriptLock") };
  const PropertiesService = { getScriptProperties: /* @__PURE__ */ __name(() => ({ getProperty: /* @__PURE__ */ __name(() => "1rxILtNFhBt8iHbzuyRuDYyWPal-WFaRChhywYnccimY", "getProperty") }), "getScriptProperties") };
  const makeSheet = /* @__PURE__ */ __name((n) => ({
    getName: /* @__PURE__ */ __name(() => TAB_NAMES[n] || n, "getName"),
    getSheetId: /* @__PURE__ */ __name(() => data.__sheetIds?.[n] ?? (n === "Print Report" ? 835109710 : n === "Report Settings" ? 48495415 : 0), "getSheetId"),
    getMaxRows: /* @__PURE__ */ __name(() => 1e3, "getMaxRows"),
    getLastRow: /* @__PURE__ */ __name(() => data[n].length + 2, "getLastRow"),
    getRange: /* @__PURE__ */ __name((r, c, h = 1, w = 1) => ({
      getValue: /* @__PURE__ */ __name(() => r === 2 ? SCHEMA[n][c - 1] : data[n][r - 3]?.[c - 1] ?? "", "getValue"),
      getValues: /* @__PURE__ */ __name(() => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_2, j) => data[n][r + i - 3]?.[c + j - 1] ?? "")), "getValues"),
      setValue(v) {
        data[n][r - 3][c - 1] = v;
        changed.add(n);
      },
      setValues(values) {
        values.forEach((row, i) => {
          data[n][r + i - 3] ??= [];
          row.forEach((v, j) => data[n][r + i - 3][c + j - 1] = v);
        });
        changed.add(n);
      }
    }), "getRange"),
    appendRow(row) {
      data[n].push(row);
      changed.add(n);
    }
  }), "makeSheet");
  const fakeBook = { getUrl: /* @__PURE__ */ __name(() => "https://docs.google.com/spreadsheets/d/" + (data.__sheetId || "1rxILtNFhBt8iHbzuyRuDYyWPal-WFaRChhywYnccimY") + "/edit", "getUrl"), getSheetByName(name) {
    const n = canonical_(name);
    return data[n] ? makeSheet(n) : ["Print Report", "Report Settings"].includes(n) ? { getSheetId: /* @__PURE__ */ __name(() => data.__sheetIds?.[n] ?? (n === "Print Report" ? 835109710 : 48495415), "getSheetId") } : null;
  } };
  const SpreadsheetApp = { openById: /* @__PURE__ */ __name(() => fakeBook, "openById") };
  const CATEGORIES = ["Chicks", "Feed \u2013 Starter", "Feed \u2013 Grower", "Feed \u2013 Finisher", "Medicine", "Gas", "Hay bedding", "Acid", "Diesel", "Utilities", "Worker food & allowances", "Worker bonus", "Intermediary fee \u2013 per round", "Farm trip expenses", "Veterinarian", "Cleaning expenses", "Worker wages", "Other"];
  const SCHEMA = {
    "Worker Payments": ["ID", "Farm", "Round", "Date", "Worker ID", "Amount MAD", "Notes"],
    "Rent Payments": ["ID", "Farm", "Date", "Amount MAD", "From", "Through", "Notes"],
    Farms: ["Farm", "Lease start", "Lease end", "Monthly rent", "Monthly salaries", "Planned rounds", "Annual rent MAD", "Notes"],
    Partners: ["Farm", "Partner", "Share", "Notes"],
    "Overhead Rates": ["ID", "Farm", "Effective date", "Annual rent MAD", "Combined daily salaries MAD", "Notes"],
    "Equipment Types": ["ID", "Equipment type"],
    Workers: ["ID", "Farm", "Worker name", "Notes"],
    "Worker Pay": ["ID", "Farm", "Worker ID", "Effective date", "Daily pay MAD", "Scope", "Recorded at", "Notes"],
    "Worker Bonuses": ["ID", "Farm", "Round", "Date", "Worker ID", "Amount MAD", "Notes"],
    Rounds: ["ID", "Farm", "Round", "Start", "End", "Chicks", "Notes", "Arrival"],
    Expenses: ["ID", "Date", "Farm", "Round", "Category", "Custom label", "Quantity kg", "Amount MAD", "Notes", "Worker ID"],
    Equipment: ["ID", "Farm", "Date", "Item", "Cost MAD", "Notes", "Equipment type"],
    Mortality: ["ID", "Farm", "Round", "Week ending", "Deaths", "Notes"],
    Sales: ["ID", "Date", "Farm", "Round", "Birds", "Live kg", "Amount MAD", "Notes"]
  };
  function book_() {
    return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("BOOK_ID"));
  }
  __name(book_, "book_");
  const CATEGORY_AR = ["\u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A", "\u0639\u0644\u0641 \u0627\u0644\u0628\u062F\u0627\u064A\u0629", "\u0639\u0644\u0641 \u0627\u0644\u0646\u0645\u0648", "\u0639\u0644\u0641 \u0627\u0644\u0646\u0647\u0627\u064A\u0629", "\u0627\u0644\u0623\u062F\u0648\u064A\u0629", "\u0627\u0644\u063A\u0627\u0632", "\u0641\u0631\u0634\u0629 \u0627\u0644\u062A\u0628\u0646", "\u0627\u0644\u062D\u0645\u0636", "\u0627\u0644\u062F\u064A\u0632\u0644", "\u0627\u0644\u0645\u0627\u0621 \u0648\u0627\u0644\u0643\u0647\u0631\u0628\u0627\u0621", "\u0637\u0639\u0627\u0645 \u0648\u062A\u0639\u0648\u064A\u0636\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644", "\u0645\u0643\u0627\u0641\u0623\u0629 \u0627\u0644\u0639\u0645\u0627\u0644", "\u0623\u062C\u0631\u0629 \u0627\u0644\u0648\u0633\u064A\u0637 \u0644\u0644\u062F\u0648\u0631\u0629", "\u0645\u0635\u0627\u0631\u064A\u0641 \u0632\u064A\u0627\u0631\u0629 \u0627\u0644\u0645\u0632\u0631\u0639\u0629", "\u0627\u0644\u0637\u0628\u064A\u0628 \u0627\u0644\u0628\u064A\u0637\u0631\u064A", "\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u062A\u0646\u0638\u064A\u0641", "\u0623\u062C\u0648\u0631 \u0627\u0644\u0639\u0645\u0627\u0644 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629", "\u0623\u062E\u0631\u0649"];
  function categoryAr_(v) {
    return CATEGORY_AR[CATEGORIES.indexOf(v)] || v;
  }
  __name(categoryAr_, "categoryAr_");
  const TAB_NAMES = { "Worker Payments": "\u062F\u0641\u0639\u0627\u062A \u0623\u062C\u0648\u0631 \u0627\u0644\u0639\u0645\u0627\u0644", "Rent Payments": "\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0643\u0631\u0627\u0621", "Equipment Types": "\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A", Farms: "\u0627\u0644\u0645\u0632\u0627\u0631\u0639", Partners: "\u0627\u0644\u0634\u0631\u0643\u0627\u0621", Rounds: "\u0627\u0644\u062F\u0648\u0631\u0627\u062A", Expenses: "\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641", Equipment: "\u0627\u0644\u0645\u0639\u062F\u0627\u062A", Mortality: "\u0627\u0644\u0646\u0641\u0648\u0642", Sales: "\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A", Workers: "\u0627\u0644\u0639\u0645\u0627\u0644", "Worker Pay": "\u0623\u062C\u0648\u0631 \u0627\u0644\u0639\u0645\u0627\u0644", "Worker Bonuses": "\u0645\u0643\u0627\u0641\u0622\u062A \u0627\u0644\u0639\u0645\u0627\u0644", "Overhead Rates": "\u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0623\u062C\u0648\u0631", "Round Summary": "\u0645\u0644\u062E\u0635 \u0627\u0644\u062F\u0648\u0631\u0627\u062A", "Farm Summary": "\u0645\u0644\u062E\u0635 \u0627\u0644\u0645\u0632\u0631\u0639\u0629", "Cost of waiting": "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631", Dashboard: "\u0644\u0648\u062D\u0629 \u0627\u0644\u0646\u062A\u0627\u0626\u062C", "Print Report": "\u062A\u0642\u0631\u064A\u0631 \u0644\u0644\u0637\u0628\u0627\u0639\u0629", "Report Settings": "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A" };
  function sheet_(name, b) {
    b = b || book_();
    return b.getSheetByName(TAB_NAMES[name] || name) || b.getSheetByName(name) || (name === "Report Settings" ? b.getSheetByName("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631") : null);
  }
  __name(sheet_, "sheet_");
  function canonical_(name) {
    return Object.keys(TAB_NAMES).find((k) => TAB_NAMES[k] === name) || name;
  }
  __name(canonical_, "canonical_");
  function partnerName_(name) {
    return { Abodllah: "\u0639\u0628\u062F \u0627\u0644\u0644\u0647", Youness: "\u064A\u0648\u0646\u0633", Yassine: "\u064A\u0627\u0633\u064A\u0646" }[name] || name;
  }
  __name(partnerName_, "partnerName_");
  const HEADER_AR = {
    "Arrival": "\u062A\u0627\u0631\u064A\u062E \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A",
    "Equipment type": "\u0646\u0648\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A",
    "ID": "\u0645\u0639\u0631\u0641",
    "Farm": "\u0627\u0644\u0645\u0632\u0631\u0639\u0629",
    "Lease start": "\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0643\u0631\u0627\u0621",
    "Lease end": "\u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u0643\u0631\u0627\u0621",
    "Monthly rent": "\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A",
    "Monthly salaries": "\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0634\u0647\u0631\u064A\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629",
    "Planned rounds": "\u0639\u062F\u062F \u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0627\u0644\u0645\u062E\u0637\u0637",
    "Notes": "\u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    "Partner": "\u0627\u0644\u0634\u0631\u064A\u0643",
    "Share": "\u0627\u0644\u062D\u0635\u0629",
    "Effective date": "\u062A\u0627\u0631\u064A\u062E \u0628\u062F\u0621 \u0627\u0644\u062A\u0637\u0628\u064A\u0642",
    "Annual rent MAD": "\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \u0628\u0627\u0644\u062F\u0631\u0647\u0645",
    "Combined daily salaries MAD": "\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629",
    "Worker name": "\u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0645\u0644",
    "Worker ID": "\u0645\u0639\u0631\u0641 \u0627\u0644\u0639\u0627\u0645\u0644",
    "Daily pay MAD": "\u0627\u0644\u0623\u062C\u0631\u0629 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u0644\u062A\u0642\u062F\u064A\u0631\u0627\u062A",
    "Scope": "\u0646\u0637\u0627\u0642 \u0627\u0644\u062A\u063A\u064A\u064A\u0631",
    "Recorded at": "\u0648\u0642\u062A \u0627\u0644\u062A\u0633\u062C\u064A\u0644",
    "Round": "\u0627\u0644\u062F\u0648\u0631\u0629",
    "Date": "\u0627\u0644\u062A\u0627\u0631\u064A\u062E",
    "Amount MAD": "\u0627\u0644\u0645\u0628\u0644\u063A \u0628\u0627\u0644\u062F\u0631\u0647\u0645",
    "Start": "\u0627\u0644\u0628\u062F\u0627\u064A\u0629",
    "End": "\u0627\u0644\u0646\u0647\u0627\u064A\u0629",
    "Chicks": "\u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A",
    "Category": "\u0627\u0644\u0641\u0626\u0629",
    "Custom label": "\u0627\u0644\u0648\u0635\u0641 \u0623\u0648 \u0627\u0644\u0639\u0627\u0645\u0644",
    "Quantity kg": "\u0627\u0644\u0643\u0645\u064A\u0629 (\u0639\u062F\u062F/\u0643\u063A)",
    "Item": "\u0646\u0648\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A",
    "Cost MAD": "\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0628\u0627\u0644\u062F\u0631\u0647\u0645",
    "Week ending": "\u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639",
    "Deaths": "\u0627\u0644\u0646\u0641\u0648\u0642",
    "Birds": "\u0639\u062F\u062F \u0627\u0644\u062F\u062C\u0627\u062C",
    "Live kg": "\u0627\u0644\u0648\u0632\u0646 \u0627\u0644\u062D\u064A \u0628\u0627\u0644\u0643\u064A\u0644\u0648\u063A\u0631\u0627\u0645",
    "Status": "\u0627\u0644\u062D\u0627\u0644\u0629",
    "Days": "\u0639\u062F\u062F \u0627\u0644\u0623\u064A\u0627\u0645",
    "Direct MAD": "\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629",
    "Starter MAD": "\u062A\u0643\u0644\u0641\u0629 \u0639\u0644\u0641 \u0627\u0644\u0628\u062F\u0627\u064A\u0629",
    "Grower MAD": "\u062A\u0643\u0644\u0641\u0629 \u0639\u0644\u0641 \u0627\u0644\u0646\u0645\u0648",
    "Finisher MAD": "\u062A\u0643\u0644\u0641\u0629 \u0639\u0644\u0641 \u0627\u0644\u0646\u0647\u0627\u064A\u0629",
    "Time overhead MAD": "\u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0623\u062C\u0648\u0631",
    "Equipment MAD": "\u062D\u0635\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A",
    "Total cost MAD": "\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A\u0629",
    "Revenue MAD": "\u0627\u0644\u0645\u062F\u0627\u062E\u064A\u0644",
    "Profit MAD": "\u0627\u0644\u0631\u0628\u062D \u0628\u0627\u0644\u062F\u0631\u0647\u0645",
    "Placed": "\u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0627\u0644\u0645\u0648\u0636\u0648\u0639\u0629",
    "Survivors": "\u0627\u0644\u062F\u062C\u0627\u062C \u0627\u0644\u0628\u0627\u0642\u064A",
    "Livability": "\u0646\u0633\u0628\u0629 \u0627\u0644\u0628\u0642\u0627\u0621",
    "Sold": "\u0627\u0644\u062F\u062C\u0627\u062C \u0627\u0644\u0645\u0628\u0627\u0639",
    "Average kg": "\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0648\u0632\u0646",
    "Feed kg": "\u0643\u0645\u064A\u0629 \u0627\u0644\u0639\u0644\u0641 \u0628\u0627\u0644\u0643\u064A\u0644\u0648\u063A\u0631\u0627\u0645",
    "FCR": "\u0645\u0639\u0627\u0645\u0644 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u063A\u0630\u0627\u0626\u064A",
    "Cost / bird MAD": "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062F\u062C\u0627\u062C\u0629 \u0627\u0644\u0645\u0628\u0627\u0639\u0629",
    "From": "\u0645\u0646",
    "Through": "\u0625\u0644\u0649",
    "Idle days": "\u0623\u064A\u0627\u0645 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631",
    "Daily overhead MAD": "\u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629",
    "Cost of waiting MAD": "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631",
    "Round costs MAD": "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062F\u0648\u0631\u0627\u062A",
    "Waiting MAD": "\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631",
    "Allocated profit MAD": "\u0627\u0644\u0631\u0628\u062D \u0628\u0639\u062F \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641 \u0627\u0644\u0645\u0648\u0632\u0639\u0629",
    "Equipment purchased MAD": "\u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0627\u0644\u0645\u0634\u062A\u0631\u0627\u0629",
    "Equipment allocated MAD": "\u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0627\u0644\u0645\u0648\u0632\u0639\u0629",
    "Unallocated equipment MAD": "\u0627\u0644\u0645\u0639\u062F\u0627\u062A \u063A\u064A\u0631 \u0627\u0644\u0645\u0648\u0632\u0639\u0629",
    "Profit after full equipment MAD": "\u0627\u0644\u0631\u0628\u062D \u0628\u0639\u062F \u0643\u0627\u0645\u0644 \u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A",
    "Setup status": "\u062D\u0627\u0644\u0629 \u0627\u0644\u0625\u0639\u062F\u0627\u062F",
    "Cost MAD": "\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0628\u0627\u0644\u062F\u0631\u0647\u0645"
  };
  function headers_(labels) {
    return labels.map((v) => v + "\n" + (HEADER_AR[v] || (/allocated profit MAD$/.test(v) ? "\u0631\u0628\u062D " + partnerName_(v.replace(/ allocated profit MAD$/, "")) : /profit MAD$/.test(v) ? "\u0631\u0628\u062D " + partnerName_(v.replace(/ profit MAD$/, "")) : v)));
  }
  __name(headers_, "headers_");
  function styleSheet_(s, labels) {
    const width = labels.length, height = Math.min(s.getMaxRows(), Math.max(s.getLastRow() + 20, 50));
    s.setRightToLeft(true);
    s.setFrozenRows(2);
    s.setHiddenGridlines(true);
    s.setTabColor(SCHEMA[canonical_(s.getName())] ? "#91ac96" : "#194e3e");
    s.getRange(1, 1, height, width).setFontFamily("Arial").setFontSize(12).setFontColor("#214638").setVerticalAlignment("middle");
    s.getRange(1, 1, 1, width).setValues([headers_(labels).map((v) => v.split("\n").slice(1).join("\n"))]).setBackground("#194e3e").setFontColor("#ffffff").setFontSize(14).setFontWeight("bold").setWrap(true).setHorizontalAlignment("center");
    s.getRange(2, 1, 1, width).setValues([labels]).setBackground("#e8eee2").setFontColor("#536a50").setFontSize(10).setFontWeight("normal").setWrap(true).setHorizontalAlignment("center");
    s.hideRows(2);
    s.setRowHeight(1, 54);
    s.setRowHeight(2, 42);
    s.setRowHeights(3, height - 2, 34);
    s.setColumnWidths(1, width, 170);
    const backgrounds = Array.from({ length: height - 2 }, (_, i) => labels.map((l) => l === "Notes" ? "#faf5e7" : i % 2 ? "#f1f5ee" : "#ffffff"));
    s.getRange(3, 1, height - 2, width).setBackgrounds(backgrounds).setWrap(true).setHorizontalAlignment("right");
    s.getRange(1, 1, height, width).setBorder(true, true, true, true, true, true, "#d7dfd0", SpreadsheetApp.BorderStyle.SOLID);
    s.getRange(2, 1, 1, width).setBorder(null, null, true, null, null, null, "#91ac80", SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
    labels.forEach((l, i) => {
      const c = i + 1;
      if (l === "Notes") s.setColumnWidth(c, 150);
      if (["Category", "Custom label", "Item", "Worker name", "Setup status"].includes(l)) s.setColumnWidth(c, 215);
      if (["Total cost MAD", "Profit MAD", "Allocated profit MAD"].includes(l)) {
        s.getRange(1, c, 1, 1).setBackground("#a88a36");
        s.getRange(3, c, height - 2, 1).setFontWeight("bold");
      }
      if (["Lease start", "Lease end", "Effective date", "Start", "End", "Date", "Week ending", "From", "Through"].includes(l)) s.getRange(3, c, s.getMaxRows() - 2).setNumberFormat("dd/MM/yyyy");
      if (/MAD$/.test(l) || ["Monthly rent", "Monthly salaries"].includes(l)) s.getRange(3, c, s.getMaxRows() - 2).setNumberFormat("#,##0.00;[Red]-#,##0.00;0.00");
    });
    if (labels[0] === "ID") s.hideColumns(1);
  }
  __name(styleSheet_, "styleSheet_");
  function onOpen() {
    SpreadsheetApp.getUi().createMenu("\u062A\u062A\u0628\u0639 \u0627\u0644\u062F\u062C\u0627\u062C").addItem("\u062A\u0647\u064A\u0626\u0629 \u0627\u0644\u062C\u062F\u0648\u0644", "setup").addItem("\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0646\u062A\u0627\u0626\u062C", "refresh").addToUi();
  }
  __name(onOpen, "onOpen");
  function setup() {
    const b = SpreadsheetApp.getActiveSpreadsheet();
    PropertiesService.getScriptProperties().setProperty("BOOK_ID", b.getId());
    b.setSpreadsheetTimeZone("Africa/Casablanca");
    Object.keys(SCHEMA).forEach((n) => {
      let s = sheet_(n, b) || b.insertSheet(TAB_NAMES[n] || n);
      if (TAB_NAMES[n] && s.getName() !== TAB_NAMES[n]) s.setName(TAB_NAMES[n]);
      if (n === "Farms" && s.getLastRow() && [s.getRange(1, 7).getValue(), s.getRange(2, 7).getValue()].some((v) => String(v).split("\n")[0] === "Notes" || v === "\u0645\u0644\u0627\u062D\u0638\u0627\u062A")) s.insertColumnBefore(7);
      if (n === "Worker Pay" && s.getLastRow() && String(s.getRange(1, 6).getValue()).split("\n")[0] === "Notes") {
        s.insertColumnBefore(6);
        s.getRange(1, 6).setValue("Scope");
      }
      if (n === "Worker Pay" && s.getLastRow() && String(s.getRange(1, 7).getValue()).split("\n")[0] === "Notes") {
        s.insertColumnBefore(7);
        s.getRange(1, 7).setValue("Recorded at");
      }
      if (s.getLastRow() && s.getRange(2, 1).getValue() !== SCHEMA[n][0]) s.insertRowAfter(1);
      styleSheet_(s, SCHEMA[n]);
    });
    const e = sheet_("Expenses", b);
    e.getRange(3, 5, e.getMaxRows() - 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(CATEGORY_AR.filter((v, i) => CATEGORIES[i] !== "Feed \u2013 Finisher"), true).setAllowInvalid(false).build());
    sheet_("Partners", b).getRange("C3:C").setNumberFormat("0%");
    const roundSheet = sheet_("Rounds");
    if (roundSheet.getLastRow() >= 3) {
      const v = roundSheet.getRange(3, 1, roundSheet.getLastRow() - 2, 8).getValues();
      v.forEach((r) => {
        if (!r[7] && Number(r[5]) > 0) r[7] = r[3];
      });
      roundSheet.getRange(3, 1, v.length, 8).setValues(v);
    }
    localizeInputs_();
    e.getRange(3, 5, e.getMaxRows() - 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(CATEGORY_AR.filter((v, i) => CATEGORIES[i] !== "Feed \u2013 Finisher"), true).setAllowInvalid(false).build());
    provisionWorkers_();
    const tiznit = rows_("Farms").findIndex((f) => f[0] === "Tiznit");
    if (tiznit >= 0 && rows_("Farms")[tiznit][6] === "") sheet_("Farms").getRange(dataStart_("Farms") + tiznit, 7).setValue(8e4);
    if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === "refresh")) ScriptApp.newTrigger("refresh").timeBased().everyDays(1).atHour(2).create();
    if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === "edited")) ScriptApp.newTrigger("edited").forSpreadsheet(b).onEdit().create();
    refresh();
  }
  __name(setup, "setup");
  function edited(e) {
    if (e && unifiedSettingEdit_(e)) {
      refresh();
      return;
    }
    if (e && (SCHEMA[canonical_(e.range.getSheet().getName())] || canonical_(e.range.getSheet().getName()) === "Report Settings" && e.range.getColumn() <= 2 && e.range.getLastColumn() >= 2 && e.range.getRow() <= 17 && e.range.getLastRow() >= 4)) refresh();
  }
  __name(edited, "edited");
  function doGet() {
    return HtmlService.createHtmlOutputFromFile("Index").setTitle("Broiler \u2022 \u062A\u062A\u0628\u0639 \u0627\u0644\u062F\u0648\u0631\u0627\u062A").addMetaTag("viewport", "width=device-width, initial-scale=1");
  }
  __name(doGet, "doGet");
  function dataStart_(n) {
    return sheet_(n).getRange(2, 1).getValue() === SCHEMA[n][0] ? 3 : 2;
  }
  __name(dataStart_, "dataStart_");
  function rows_(n) {
    const s = sheet_(n), start = dataStart_(n);
    const values = s.getLastRow() < start ? [] : s.getRange(start, 1, s.getLastRow() - start + 1, SCHEMA[n].length).getValues().filter((r) => r.some((v) => v !== ""));
    return values.map((r) => {
      if (n === "Expenses" && CATEGORY_AR.includes(r[4])) r[4] = CATEGORIES[CATEGORY_AR.indexOf(r[4])];
      if (n === "Worker Pay") r[5] = { "\u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F": "onward", "\u0643\u0644 \u0627\u0644\u0623\u064A\u0627\u0645": "all" }[r[5]] || r[5];
      return r;
    });
  }
  __name(rows_, "rows_");
  function localizeInputs_() {
    const ex = sheet_("Expenses");
    if (ex.getLastRow() >= 3) {
      const v = ex.getRange(3, 5, ex.getLastRow() - 2, 1).getValues();
      ex.getRange(3, 5, v.length, 1).clearDataValidations().setValues(v.map((r) => [categoryAr_(r[0])]));
    }
    const p = sheet_("Partners");
    if (p.getLastRow() >= 3) {
      const v = p.getRange(3, 2, p.getLastRow() - 2, 1).getValues();
      p.getRange(3, 2, v.length, 1).setValues(v.map((r) => [partnerName_(r[0])]));
    }
    const w = sheet_("Workers");
    if (w.getLastRow() >= 3) {
      const v = w.getRange(3, 3, w.getLastRow() - 2, 1).getValues();
      w.getRange(3, 3, v.length, 1).setValues(v.map((r) => [{ "Worker A": "\u0627\u0644\u0639\u0627\u0645\u0644 \u0623", "Worker B": "\u0627\u0644\u0639\u0627\u0645\u0644 \u0628" }[r[0]] || r[0]]));
    }
    const wp = sheet_("Worker Pay");
    if (wp.getLastRow() >= 3) {
      const v = wp.getRange(3, 6, wp.getLastRow() - 2, 1).getValues();
      wp.getRange(3, 6, v.length, 1).setValues(v.map((r) => [{ "onward": "\u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F", "all": "\u0643\u0644 \u0627\u0644\u0623\u064A\u0627\u0645" }[r[0]] || r[0]]));
    }
  }
  __name(localizeInputs_, "localizeInputs_");
  function idRow_(n, id) {
    const s = sheet_(n), start = dataStart_(n), index = s.getRange(start, 1, s.getLastRow() - start + 1, 1).getValues().findIndex((r) => r[0] === id);
    if (index < 0) throw Error("Record missing");
    return start + index;
  }
  __name(idRow_, "idRow_");
  function dateKey_(d) {
    return d instanceof Date ? Utilities.formatDate(d, "Africa/Casablanca", "yyyy-MM-dd") : String(d).slice(0, 10);
  }
  __name(dateKey_, "dateKey_");
  function day_(v) {
    const k = dateKey_(v);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) throw Error("Invalid date / \u062A\u0627\u0631\u064A\u062E \u063A\u064A\u0631 \u0635\u0627\u0644\u062D");
    const a = k.split("-").map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2]));
    if (d.toISOString().slice(0, 10) !== k) throw Error("Invalid date");
    return d.getTime() / 864e5;
  }
  __name(day_, "day_");
  function date_(v) {
    day_(v);
    return /* @__PURE__ */ new Date(v + "T12:00:00Z");
  }
  __name(date_, "date_");
  function num_(v, min, integer) {
    if (v === "" || v === null || v === void 0 || !Number.isFinite(Number(v)) || Number(v) < min || integer && !Number.isInteger(Number(v))) throw Error("Check numbers / \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0623\u0631\u0642\u0627\u0645");
    return Number(v);
  }
  __name(num_, "num_");
  function str_(v) {
    const s = String(v || "").trim();
    if (s.length > 1e3) throw Error("Text too long");
    return /^[=+@-]/.test(s) ? "'" + s : s;
  }
  __name(str_, "str_");
  function provisionWorkers_() {
    rows_("Farms").forEach((f) => {
      if (!rows_("Workers").some((w) => w[1] === f[0])) ["\u0627\u0644\u0639\u0627\u0645\u0644 \u0623", "\u0627\u0644\u0639\u0627\u0645\u0644 \u0628"].forEach((name) => sheet_("Workers").appendRow([Utilities.getUuid(), f[0], name, ""]));
    });
  }
  __name(provisionWorkers_, "provisionWorkers_");
  function configureTiznit() {
    if (!rows_("Farms").some((f) => f[0] === "Tiznit")) sheet_("Farms").appendRow(["Tiznit", "", "", 0, 0, 5, 8e4, "Worker A and B: 200 MAD/day each. Lease/pay dates awaiting confirmation."]);
    if (!rows_("Partners").some((p) => p[0] === "Tiznit")) [["Abodllah", 0.5], ["Youness", 0.25], ["Yassine", 0.25]].forEach((p) => sheet_("Partners").appendRow(["Tiznit", p[0], p[1], ""]));
    provisionWorkers_();
    refresh();
  }
  __name(configureTiznit, "configureTiznit");
  function getConfig() {
    const b = book_(), report = sheet_("Print Report", b), settings = sheet_("Report Settings", b);
    return { farms: rows_("Farms").map((r) => ({ name: r[0], annualRent: Number(r[6]) || 0, wageStart: [...rows_("Expenses").filter((p) => p[2] === r[0] && p[4] === "Worker wages").map((p) => dateKey_(p[1])), ...rows_("Worker Payments").filter((p) => p[1] === r[0]).map((p) => dateKey_(p[3]))].sort()[0] || "", leaseStart: r[1] ? dateKey_(r[1]) : "", leaseEnd: r[2] ? dateKey_(r[2]) : "" })), equipmentTypes: rows_("Equipment Types").map((r) => r[1]), workers: rows_("Workers").map((r) => ({ id: r[0], farm: r[1], name: r[2] })), rounds: rows_("Rounds").map((r) => ({ farm: r[1], number: r[2], start: dateKey_(r[3]), arrival: r[7] ? dateKey_(r[7]) : "", chicks: Number(r[5]), end: r[4] ? dateKey_(r[4]) : "" })), categories: CATEGORIES.filter((c) => c !== "Feed \u2013 Finisher"), sheetUrl: b.getUrl(), reportUrl: report ? b.getUrl() + "#gid=" + report.getSheetId() : b.getUrl(), reportSettingsUrl: settings ? b.getUrl() + "#gid=" + settings.getSheetId() : b.getUrl() };
  }
  __name(getConfig, "getConfig");
  const ENTRY_SHEETS = { workerPayment: "Worker Payments", rentPayment: "Rent Payments", expense: "Expenses", mortality: "Mortality", sale: "Sales", equipment: "Equipment", workerBonus: "Worker Bonuses", overhead: "Overhead Rates", workerPay: "Worker Pay" };
  function revision_(row) {
    return JSON.stringify(row);
  }
  __name(revision_, "revision_");
  function getRecent(all = false) {
    const entries = [];
    Object.keys(ENTRY_SHEETS).forEach((type) => rows_(ENTRY_SHEETS[type]).filter((r) => !["workerPayment", "workerBonus"].includes(type) || !rows_("Expenses").some((x) => x[0] === r[0])).slice(all ? 0 : -30).reverse().forEach((r) => {
      let p = { id: r[0], type, expectedRevision: revision_(r), notes: r[type === "equipment" ? 5 : r.length - 1] || "" };
      if (type === "expense") Object.assign(p, { date: dateKey_(r[1]), farm: r[2], round: r[3], category: r[4], label: r[5], quantity: r[6], amount: r[7], worker: r[9] || "", notes: r[8] || "" });
      if (type === "sale") Object.assign(p, { date: dateKey_(r[1]), farm: r[2], round: r[3], birds: r[4], weight: r[5], amount: r[6] });
      if (type === "mortality") Object.assign(p, { farm: r[1], round: r[2], date: dateKey_(r[3]), deaths: r[4] });
      if (type === "equipment") Object.assign(p, { farm: r[1], date: dateKey_(r[2]), item: r[3], amount: r[4], equipmentType: r[6] || "" });
      if (type === "workerBonus" || type === "workerPayment") Object.assign(p, { farm: r[1], round: r[2], date: dateKey_(r[3]), worker: r[4], amount: r[5] });
      if (type === "rentPayment") Object.assign(p, { farm: r[1], date: dateKey_(r[2]), amount: r[3], rentPeriodFrom: dateKey_(r[4]), rentPeriodThrough: dateKey_(r[5]) });
      if (type === "overhead") Object.assign(p, { farm: r[1], date: dateKey_(r[2]), annualRent: r[3] });
      if (type === "workerPay") Object.assign(p, { farm: r[1], worker: r[2], date: dateKey_(r[3]), dailyPay: r[4], payScope: r[5] || "onward" });
      entries.push(p);
    }));
    // Round events live on the round itself: when it started, when the
    // chicks arrived and when it closed. Only the arrival can be edited.
    rows_("Rounds").slice(all ? 0 : -30).forEach((r) => {
      const base = { id: r[0], farm: r[1], round: r[2], notes: "" };
      if (r[3]) entries.push({ ...base, type: "start", date: dateKey_(r[3]) });
      if (r[7]) entries.push({ ...base, type: "arrival", date: dateKey_(r[7]), chicks: r[5], expectedRevision: revision_(r) });
      if (r[4]) entries.push({ ...base, type: "close", date: dateKey_(r[4]) });
    });
    return entries.sort((a, b) => b.date.localeCompare(a.date)).slice(0, all ? void 0 : 50);
  }
  __name(getRecent, "getRecent");
  function saveEntry(p) {
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      if (!p || !/^[a-zA-Z0-9-]{16,80}$/.test(p.id || "")) throw Error("Invalid entry ID");
      const target = ENTRY_SHEETS[p.type] || (p.type === "arrival" ? "Rounds" : void 0), original = p.edit && target ? rows_(target).find((r2) => r2[0] === p.id) : null;
      if (p.edit && !original) throw Error("Entry no longer exists / \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
      if (!p.edit) {
        for (const n2 of ["Rounds", "Expenses", "Equipment", "Mortality", "Sales", "Overhead Rates", "Worker Pay", "Worker Bonuses", "Worker Payments", "Rent Payments"]) if (rows_(n2).some((r2) => r2[0] === p.id)) return { ok: true, duplicate: true };
      }
      const getRows = /* @__PURE__ */ __name((n2) => rows_(n2).filter((r2) => !(p.edit && n2 === target && r2[0] === p.id)), "getRows");
      const f = rows_("Farms").find((r2) => r2[0] === p.farm);
      if (!f) throw Error("Choose a farm / \u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629");
      const worker = rows_("Workers").find((r2) => r2[0] === p.worker && r2[1] === p.farm);
      if (p.type === "farmSetup") {
        const from = date_(p.leaseStart), through = date_(p.leaseEnd);
        if (day_(through) < day_(from)) throw Error("Check lease dates");
        const dates = [...rows_("Expenses").filter((x) => x[2] === p.farm).map((x) => x[1]), ...rows_("Rounds").filter((x) => x[1] === p.farm).flatMap((x) => [x[3], x[4]].filter(Boolean)), ...rows_("Worker Pay").filter((x) => x[1] === p.farm).map((x) => x[3])];
        if (dates.some((v) => day_(v) < day_(from) || day_(v) > day_(through))) throw Error("Lease must cover existing records / \u064A\u062C\u0628 \u0623\u0646 \u064A\u0634\u0645\u0644 \u0627\u0644\u0639\u0642\u062F \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u0648\u062C\u0648\u062F\u0629");
        const row2 = f.slice();
        row2[1] = from;
        row2[2] = through;
        row2[6] = num_(p.annualRent, 0);
        sheet_("Farms").getRange(idRow_("Farms", f[0]), 1, 1, row2.length).setValues([row2]);
        return { ok: true };
      }
      if (p.type === "equipmentType") {
        const name = str_(p.equipmentType);
        if (!name) throw Error("\u0623\u062F\u062E\u0644 \u0646\u0648\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A");
        if (!rows_("Equipment Types").some((r2) => r2[1] === name)) sheet_("Equipment Types").appendRow([p.id, name]);
        return { ok: true };
      }
      if (p.type === "workerName") {
        if (!worker) throw Error("Choose a worker");
        const name = str_(p.workerName);
        if (!name) throw Error("Worker name required");
        sheet_("Workers").getRange(idRow_("Workers", worker[0]), 3).setValue(name);
        return { ok: true };
      }
      if (p.type === "workerPay") {
        if (!worker) throw Error("Choose a worker");
        const effective = date_(p.date || Utilities.formatDate(/* @__PURE__ */ new Date(), "Africa/Casablanca", "yyyy-MM-dd")), scope = p.payScope || "onward";
        if (!["onward", "all"].includes(scope)) throw Error("Choose pay scope");
        const row2 = [p.id, p.farm, p.worker, effective, num_(p.dailyPay, 0), scope === "all" ? "\u0643\u0644 \u0627\u0644\u0623\u064A\u0627\u0645" : "\u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F", original ? original[6] : /* @__PURE__ */ new Date(), str_(p.notes) || "\u0633\u0639\u0631 \u0644\u0644\u062A\u0642\u062F\u064A\u0631\u0627\u062A \u0641\u0642\u0637\u060C \u0644\u064A\u0633 \u0623\u062F\u0627\u0621 \u0623\u062C\u0631\u0629"];
        if (p.edit) {
          if (p.expectedRevision !== revision_(original)) throw Error("Entry changed; reload Recent entries");
          sheet_("Worker Pay").getRange(idRow_("Worker Pay", p.id), 1, 1, row2.length).setValues([row2]);
        } else sheet_("Worker Pay").appendRow(row2);
        refresh_();
        return { ok: true };
      }
      // Rent is often paid before the lease dates in the app, or entered long
      // after the fact, so a rent payment only needs valid dates of its own.
      const leaseFree = p.type === "rentPayment";
      if (!leaseFree) {
        num_(f[3], 0);
        num_(f[4], 0);
        num_(f[5], 1, true);
        if (day_(f[2]) < day_(f[1])) throw Error("Check lease dates");
        const partners = rows_("Partners").filter((r2) => r2[0] === p.farm);
        if (Math.abs(partners.reduce((s, r2) => s + Number(r2[2]), 0) - 1) > 1e-6) throw Error("Partner shares must total 100%");
      }
      const date = date_(p.date), d = day_(p.date);
      if (!leaseFree && (d < day_(f[1]) || d > day_(f[2]))) throw Error("Date outside lease");
      const rounds = rows_("Rounds").filter((r2) => r2[1] === p.farm);
      const r = rounds.find((r2) => String(r2[2]) === String(p.round));
      let n, row;
      if (p.type === "rentPayment") {
        const from = date_(p.rentPeriodFrom), through = date_(p.rentPeriodThrough);
        if (day_(through) < day_(from)) throw Error("\u062A\u062D\u0642\u0642 \u0645\u0646 \u0641\u062A\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 / Check rental period");
        n = "Rent Payments";
        row = [p.id, p.farm, date, num_(p.amount, 0.01), from, through, str_(p.notes)];
      } else if (p.type === "workerPayment") {
        if (!worker) throw Error("Choose a worker / \u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u0627\u0645\u0644");
        if (!r) throw Error("Choose a round / \u0627\u062E\u062A\u0631 \u0627\u0644\u062F\u0648\u0631\u0629");
        n = "Worker Payments";
        row = [p.id, p.farm, Number(p.round), date, p.worker, num_(p.amount, 0.01), str_(p.notes)];
      } else if (p.type === "workerPay") {
        if (!worker) throw Error("Choose a worker");
        if (!["onward", "all"].includes(p.payScope)) throw Error("Choose pay scope");
        n = "Worker Pay";
        row = [p.id, p.farm, p.worker, date, num_(p.dailyPay, 0), p.payScope, original ? original[6] : /* @__PURE__ */ new Date(), str_(p.notes)];
      } else if (p.type === "overhead") {
        if (getRows("Overhead Rates").some((x) => x[1] === p.farm && day_(x[2]) === d)) throw Error("A rate exists for that date; use Recent entries to correct it");
        n = "Overhead Rates";
        row = [p.id, p.farm, date, num_(p.annualRent, 0), 0, str_(p.notes)];
      } else if (p.type === "start") {
        if (rounds.some((r2) => !r2[4])) throw Error("\u0623\u063A\u0644\u0642 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u062C\u0627\u0631\u064A\u0629 \u0623\u0648\u0644\u0627\u064B");
        const last = rounds.slice().sort((a, b) => Number(a[2]) - Number(b[2])).pop();
        const start = last ? day_(last[4]) + 1 : d;
        if (start > day_(f[2])) throw Error("\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u062F\u0648\u0631\u0629 \u062E\u0627\u0631\u062C \u0639\u0642\u062F \u0627\u0644\u0643\u0631\u0627\u0621");
        n = "Rounds";
        row = [p.id, p.farm, Math.max(0, ...rounds.map((r2) => Number(r2[2]))) + 1, new Date(start * 864e5), "", 0, str_(p.notes), ""];
      } else if (p.type === "equipment") {
        n = "Equipment";
        row = [p.id, p.farm, date, str_(p.item), num_(p.amount, 0), str_(p.notes), str_(p.equipmentType)];
        if (!row[3] || !row[6]) throw Error("\u0627\u0633\u0645 \u0627\u0644\u0645\u0639\u062F\u0629 \u0648\u0646\u0648\u0639\u0647\u0627 \u0645\u0637\u0644\u0648\u0628\u0627\u0646");
        if (!rows_("Equipment Types").some((x) => x[1] === row[6])) sheet_("Equipment Types").appendRow([Utilities.getUuid(), row[6]]);
      } else {
        if (!r) throw Error("Choose a round");
        if (!(p.type === "expense" && p.category === "Worker wages") && (d < day_(r[3]) || r[4] && d > day_(r[4]))) throw Error("Date outside round");
        if (p.type === "arrival") {
          if (p.edit) {
            // Correcting the chick arrival of a round, from Recent entries.
            if (original[0] !== r[0]) throw Error("Entry type cannot change");
            if (p.expectedRevision !== revision_(original)) throw Error("This entry changed. Reload Recent entries before editing. / تغير التسجيل، أعد تحميل التسجيلات الأخيرة");
            const chicks = num_(p.chicks, 1, true);
            if (r[4] && d > day_(r[4])) throw Error("Date outside round");
            const later = [...rows_("Sales").filter((x) => x[2] === p.farm && String(x[3]) === String(p.round)).map((x) => x[1]), ...rows_("Mortality").filter((x) => x[1] === p.farm && String(x[2]) === String(p.round)).map((x) => x[3])];
            if (later.some((x) => day_(x) < d)) throw Error("يوجد بيع أو نفوق قبل هذا التاريخ / Sales or deaths are logged before this date");
            const dead = rows_("Mortality").filter((x) => x[1] === p.farm && String(x[2]) === String(p.round)).reduce((s, x) => s + Number(x[4]), 0);
            const sold = rows_("Sales").filter((x) => x[2] === p.farm && String(x[3]) === String(p.round)).reduce((s, x) => s + Number(x[4]), 0);
            if (dead + sold > chicks) throw Error("Deaths + sales exceed chicks placed");
            const sh = sheet_("Rounds"), idx = idRow_("Rounds", r[0]);
            sh.getRange(idx, 6).setValue(chicks);
            sh.getRange(idx, 8).setValue(date);
            refresh_();
            return { ok: true };
          }
          if (r[7]) {
            if (day_(r[7]) === d && Number(r[5]) === num_(p.chicks, 1, true)) return { ok: true, duplicate: true };
            throw Error("\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0644\u0647\u0630\u0647 \u0627\u0644\u062F\u0648\u0631\u0629");
          }
          const sh = sheet_("Rounds"), idx = idRow_("Rounds", r[0]);
          sh.getRange(idx, 6).setValue(num_(p.chicks, 1, true));
          sh.getRange(idx, 8).setValue(date);
          refresh_();
          return { ok: true };
        }
        if (["sale", "mortality"].includes(p.type) && !r[7]) throw Error("\u0633\u062C\u0644 \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0623\u0648\u0644\u0627\u064B");
        if (["sale", "mortality", "close"].includes(p.type) && r[7] && d < day_(r[7])) throw Error("\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0642\u0628\u0644 \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A");
        if (p.type === "close") {
          if (r[4]) {
            if (day_(r[4]) === d) return { ok: true, duplicate: true };
            throw Error("Round already closed");
          }
          const dates = [...rows_("Expenses").filter((x) => x[4] !== "Worker wages" && x[2] === p.farm && String(x[3]) === String(p.round)).map((x) => x[1]), ...rows_("Sales").filter((x) => x[2] === p.farm && String(x[3]) === String(p.round)).map((x) => x[1]), ...rows_("Mortality").filter((x) => x[1] === p.farm && String(x[2]) === String(p.round)).map((x) => x[3])];
          if (dates.some((x) => day_(x) > d)) throw Error("End date precedes logged entries");
          const s = sheet_("Rounds");
          s.getRange(idRow_("Rounds", r[0]), 5).setValue(date);
          if (d < day_(f[2])) s.appendRow([Utilities.getUuid(), p.farm, Number(r[2]) + 1, new Date((d + 1) * 864e5), "", 0, "", ""]);
          refresh_();
          return { ok: true };
        }
        if (p.type === "workerBonus") {
          if (!worker) throw Error("Choose a worker");
          n = "Worker Bonuses";
          row = [p.id, p.farm, Number(p.round), date, p.worker, num_(p.amount, 0), str_(p.notes)];
        } else if (p.type === "expense") {
          if (["Worker wages", "Worker bonus"].includes(p.category) && !worker) throw Error("\u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u0627\u0645\u0644 / Choose a worker");
          if (!CATEGORIES.includes(p.category) || p.category === "Feed \u2013 Finisher" && !(p.edit && original?.[4] === p.category)) throw Error("\u0641\u0626\u0629 \u0627\u0644\u0645\u0635\u0631\u0648\u0641 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629");
          const q = p.category.startsWith("Feed") ? num_(p.quantity, 1e-3) : p.category === "Chicks" ? num_(p.quantity, 1, true) : "";
          if (p.category === "Other" && !String(p.label || "").trim()) throw Error("Custom label required");
          n = "Expenses";
          row = [p.id, date, p.farm, Number(p.round), p.category, p.category === "Other" ? str_(p.label) : worker ? worker[2] : "", q, num_(p.amount, ["Worker wages", "Worker bonus"].includes(p.category) ? 0.01 : 0), str_(p.notes), worker?.[0] || ""];
        } else if (p.type === "mortality") {
          const deaths = num_(p.deaths, 0, true);
          if (getRows("Mortality").some((x) => x[1] === p.farm && String(x[2]) === String(p.round) && day_(x[3]) === d)) throw Error("This week already has a mortality entry; use Recent entries to correct it");
          n = "Mortality";
          row = [p.id, p.farm, Number(p.round), date, deaths, str_(p.notes)];
        } else if (p.type === "sale") {
          n = "Sales";
          row = [p.id, date, p.farm, Number(p.round), num_(p.birds, 1, true), num_(p.weight, 1e-3), num_(p.amount, 0), str_(p.notes)];
        } else throw Error("Invalid type");
        if (n === "Sales" || n === "Mortality") {
          const dead = getRows("Mortality").filter((x) => x[1] === p.farm && String(x[2]) === String(p.round)).reduce((s, x) => s + Number(x[4]), 0) + (n === "Mortality" ? row[4] : 0);
          const sold = getRows("Sales").filter((x) => x[2] === p.farm && String(x[3]) === String(p.round)).reduce((s, x) => s + Number(x[4]), 0) + (n === "Sales" ? row[4] : 0);
          if (dead + sold > Number(r[5])) throw Error("Deaths + sales exceed chicks placed");
        }
      }
      const stored = row.slice();
      if (n === "Expenses") stored[4] = categoryAr_(stored[4]);
      if (n === "Worker Pay") stored[5] = stored[5] === "all" ? "\u0643\u0644 \u0627\u0644\u0623\u064A\u0627\u0645" : "\u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F";
      if (p.edit) {
        if (n !== target) throw Error("Entry type cannot change");
        if (p.expectedRevision !== revision_(original)) {
          if (revision_(row) === revision_(original)) return { ok: true, duplicate: true };
          throw Error("This entry changed. Reload Recent entries before editing. / \u062A\u063A\u064A\u0631 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u060C \u0623\u0639\u062F \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0623\u062E\u064A\u0631\u0629");
        }
        sheet_(n).getRange(idRow_(n, p.id), 1, 1, row.length).setValues([stored]);
      } else sheet_(n).appendRow(stored);
      refresh_();
      return { ok: true };
    } finally {
      lock.releaseLock();
    }
  }
  __name(saveEntry, "saveEntry");
  function refresh() {
    const l = LockService.getScriptLock();
    l.waitLock(3e4);
    try {
      refresh_();
    } finally {
      l.releaseLock();
    }
  }
  __name(refresh, "refresh");
  function calculate_(data2, today) {
    const sum = /* @__PURE__ */ __name((a, i) => a.reduce((s, r) => s + (Number(r[i]) || 0), 0), "sum"), out = [], waiting = [], farms = [], breakdown = [];
    const names = [...new Set(data2.Partners.map((r) => String(r[1])))];
    for (const f of data2.Farms) {
      if (!f[1] || !f[2]) {
        farms.push([f[0], ...Array(8 + names.length).fill(""), "\u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u0643\u0631\u0627\u0621 \u0645\u0637\u0644\u0648\u0628\u0629"]);
        continue;
      }
      num_(f[3], 0);
      num_(f[4], 0);
      num_(f[5], 1, true);
      if (day_(f[2]) < day_(f[1])) throw Error("Check lease dates for " + f[0]);
      const rs = data2.Rounds.filter((r) => r[1] === f[0]).sort((a, b) => day_(a[3]) - day_(b[3]));
      const daily = (Number(f[3]) + Number(f[4])) * 12 / 365, eq = sum(data2.Equipment.filter((r) => r[1] === f[0]), 4) / Number(f[5]);
      const rates = (data2["Overhead Rates"] || []).filter((r) => r[1] === f[0]).map((r) => ({ day: day_(r[2]), rent: num_(r[3], 0) / (day_(f[2]) - day_(f[1]) + 1), wages: num_(r[4], 0) })).sort((a, b) => a.day - b.day);
      if (rates.some((r, i) => i && r.day === rates[i - 1].day)) throw Error("Duplicate overhead effective dates for " + f[0]);
      const fallbackRent = typeof f[6] === "number" ? num_(f[6], 0) / (day_(f[2]) - day_(f[1]) + 1) : Number(f[3]) * 12 / 365;
      const segments = /* @__PURE__ */ __name((a, b) => {
        if (b < a) return [];
        const cuts = [a, ...rates.filter((r) => r.day > a && r.day <= b).map((r) => r.day), b + 1];
        return cuts.slice(0, -1).map((start, i) => {
          const previous = rates.filter((r) => r.day <= start).pop();
          return { start, end: cuts[i + 1] - 1, rent: previous ? previous.rent : fallbackRent, wages: previous ? previous.wages : Number(f[4]) * 12 / 365 };
        });
      }, "segments");
      let workerRates = [];
      (data2["Worker Pay"] || []).filter((r) => r[1] === f[0]).slice().sort((a, b) => (a[6] instanceof Date ? a[6].getTime() : 0) - (b[6] instanceof Date ? b[6].getTime() : 0)).forEach((r) => {
        let start = day_(r[3]);
        const previous = workerRates.filter((x) => x.worker === r[2]);
        if (r[5] === "all") {
          start = Math.min(start, ...previous.map((x) => x.day));
          workerRates = workerRates.filter((x) => x.worker !== r[2]);
        } else workerRates = workerRates.filter((x) => !(x.worker === r[2] && x.day === start));
        workerRates.push({ worker: r[2], day: start, pay: num_(r[4], 0) });
      });
      const workers = [...new Set(workerRates.map((r) => r.worker))];
      const payAt = /* @__PURE__ */ __name((d) => workers.reduce((s, w) => {
        const rate = workerRates.filter((r) => r.worker === w && r.day <= d).sort((a, b) => a.day - b.day).pop();
        return s + (rate ? rate.pay : 0);
      }, 0), "payAt");
      const allSegments = /* @__PURE__ */ __name((a, b) => {
        if (b < a) return [];
        const cuts = [.../* @__PURE__ */ new Set([a, ...rates.filter((r) => r.day > a && r.day <= b).map((r) => r.day), ...workerRates.filter((r) => r.day > a && r.day <= b).map((r) => r.day), b + 1])].sort((a2, b2) => a2 - b2);
        return cuts.slice(0, -1).map((start, i) => {
          const base = segments(start, start)[0];
          return { start, end: cuts[i + 1] - 1, rent: base.rent, wages: base.wages + payAt(start), rate: base.rent + base.wages + payAt(start) };
        });
      }, "allSegments");
      const details = /* @__PURE__ */ __name((a, b) => allSegments(a, b).reduce((s, x) => ({ rent: s.rent + (x.end - x.start + 1) * x.rent, wages: s.wages + (x.end - x.start + 1) * x.wages }), { rent: 0, wages: 0 }), "details");
      let cursor = day_(f[1]), waitCost = 0, total = 0, revenue = 0, allocated = 0, waitRent = 0, waitWages = 0, roundDetails = [], idlePeriods = [];
      const cutoff = Math.min(today, day_(f[2]));
      const gap = /* @__PURE__ */ __name((a, b, round) => {
        allSegments(a, b).forEach((x) => {
          const days = x.end - x.start + 1, cost = days * x.rate;
          waiting.push([f[0], new Date(x.start * 864e5), new Date(x.end * 864e5), days, x.rate, cost]);
          idlePeriods.push({ ...x, round: round || "" });
          waitCost += cost;
          waitRent += days * x.rent;
          waitWages += days * x.wages;
        });
      }, "gap");
      for (const r of rs) {
        const index = rs.indexOf(r), prior = index ? rs[index - 1] : null;
        const start = prior && prior[4] ? day_(prior[4]) + 1 : day_(r[3]);
        if (start > cutoff) continue;
        const end = Math.min(r[4] ? day_(r[4]) : cutoff, cutoff), days = Math.max(0, end - start + 1);
        cursor = Math.max(cursor, end + 1);
        const match = /* @__PURE__ */ __name((x, fi, ri) => x[fi] === f[0] && String(x[ri]) === String(r[2]), "match");
        const ex = data2.Expenses.filter((x) => match(x, 2, 3) && x[4] !== "Worker wages"), sales = data2.Sales.filter((x) => match(x, 2, 3)), mort = data2.Mortality.filter((x) => match(x, 1, 2));
        const bonus = sum(legacyBonuses_(data2).filter((x) => match(x, 1, 2)), 5);
        const arrival = r[7] || (Number(r[5]) > 0 ? r[3] : null), productionDays = arrival ? Math.max(0, end - day_(arrival) + 1) : 0;
        const d = details(start, end), paidWages = sum(workerPayments_(data2).filter((x) => match(x, 1, 2) && day_(x[3]) <= today), 5);
        roundDetails.push({ round: r[2], rent: d.rent, wages: paidWages, equipment: eq });
        const direct = sum(ex, 7) + bonus, over = d.rent + paidWages, cost = direct + over + eq, rev = sum(sales, 6), profit2 = rev - cost, dead = sum(mort, 4), birds = sum(sales, 4), kg = sum(sales, 5), feed = sum(ex.filter((x) => x[4].startsWith("Feed")), 6);
        out.push([f[0], r[2], r[4] ? profit2 >= 0 ? "\u0631\u0628\u062D" : "\u062E\u0633\u0627\u0631\u0629" : arrival ? "\u062C\u0627\u0631\u064A\u0629 \u2014 \u0646\u062A\u064A\u062C\u0629 \u0645\u0624\u0642\u062A\u0629" : "\u062A\u062C\u0647\u064A\u0632 \u0648\u062A\u0646\u0638\u064A\u0641 \u2014 \u0646\u062A\u064A\u062C\u0629 \u0645\u0624\u0642\u062A\u0629", productionDays, direct, ...CATEGORIES.slice(1, 4).map((c) => sum(ex.filter((x) => x[4] === c), 7)), over, eq, cost, rev, profit2, Number(r[5]), dead, Number(r[5]) - dead, Number(r[5]) ? (Number(r[5]) - dead) / Number(r[5]) : "", birds, kg, birds ? kg / birds : "", feed, kg ? feed / kg : "", birds ? cost / birds : "", ...names.map((n) => profit2 * sum(data2.Partners.filter((x) => x[0] === f[0] && x[1] === n), 2))]);
        total += cost;
        revenue += rev;
        allocated += eq;
      }
      const equipment = sum(data2.Equipment.filter((r) => r[1] === f[0]), 4), unallocated = equipment - allocated;
      const profit = revenue - total - waitCost;
      farms.push([f[0], revenue, total, waitCost, profit, equipment, allocated, unallocated, profit - unallocated, ...names.map((n) => profit * sum(data2.Partners.filter((x) => x[0] === f[0] && x[1] === n), 2)), "\u062C\u0627\u0647\u0632"]);
      breakdown.push({ farm: f[0], rounds: roundDetails, waitingRent: waitRent, waitingWages: waitWages, periods: allSegments(day_(f[1]), cutoff), idlePeriods });
    }
    return { out, waiting, farms, names, breakdown };
  }
  __name(calculate_, "calculate_");
  function write_(name, headers, values) {
    const b = book_(), s = sheet_(name, b) || b.insertSheet(TAB_NAMES[name] || name);
    if (TAB_NAMES[name] && s.getName() !== TAB_NAMES[name]) s.setName(TAB_NAMES[name]);
    s.clearContents();
    if (values.length) s.getRange(3, 1, values.length, headers.length).setValues(values);
    styleSheet_(s, headers);
    return s;
  }
  __name(write_, "write_");
  function refresh_() {
    const data2 = {};
    Object.keys(SCHEMA).forEach((n) => data2[n] = rows_(n));
    const a = calculate_(data2, day_(Utilities.formatDate(/* @__PURE__ */ new Date(), "Africa/Casablanca", "yyyy-MM-dd")));
    const s = write_("Round Summary", ["Farm", "Round", "Status", "Days", "Direct MAD", "Starter MAD", "Grower MAD", "Finisher MAD", "Time overhead MAD", "Equipment MAD", "Total cost MAD", "Revenue MAD", "Profit MAD", "Placed", "Deaths", "Survivors", "Livability", "Sold", "Live kg", "Average kg", "Feed kg", "FCR", "Cost / bird MAD", ...a.names.map((n) => n + " profit MAD")], a.out);
    s.hideColumns(8);
    s.getRange("Q3:Q").setNumberFormat("0.0%");
    s.getRange("E3:M").setNumberFormat("#,##0.00;[Red]-#,##0.00;0.00");
    s.getRange("S3:W").setNumberFormat("0.00");
    const w = write_("Cost of waiting", ["Farm", "From", "Through", "Idle days", "Daily overhead MAD", "Cost of waiting MAD"], a.waiting);
    w.getRange("B3:C").setNumberFormat("dd/MM/yyyy");
    w.getRange("E3:F").setNumberFormat("#,##0.00;[Red]-#,##0.00;0.00");
    w.hideSheet();
    write_("Farm Summary", ["Farm", "Revenue MAD", "Round costs MAD", "Waiting MAD", "Allocated profit MAD", "Equipment purchased MAD", "Equipment allocated MAD", "Unallocated equipment MAD", "Profit after full equipment MAD", ...a.names.map((n) => n + " allocated profit MAD"), "Setup status"], a.farms);
    sheet_("Farm Summary").hideColumns(4);
    const cats = CATEGORIES.filter((c) => c !== "Feed \u2013 Finisher").map((c) => [categoryAr_(c), data2.Expenses.filter((r) => r[4] === c).reduce((s2, r) => s2 + Number(r[7]), 0) + (c === "Worker wages" ? (data2["Worker Payments"] || []).filter((r) => !data2.Expenses.some((x) => x[0] === r[0])).reduce((s2, r) => s2 + Number(r[5]), 0) : 0) + (c === "Worker bonus" ? legacyBonuses_(data2).reduce((s2, r) => s2 + Number(r[5]), 0) : 0)]);
    cats.push(["\u0627\u0644\u0643\u0631\u0627\u0621", a.breakdown.reduce((s2, f) => s2 + f.rounds.reduce((t, r) => t + r.rent, 0), 0)], ["\u062D\u0635\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A", a.out.reduce((s2, r) => s2 + r[9], 0)]);
    const dash = write_("Dashboard", ["Round", "Profit MAD", "Category", "Cost MAD"], []);
    if (a.out.length) dash.getRange(3, 1, a.out.length, 2).setValues(a.out.map((r) => [r[0] + " / " + r[1], r[12]]));
    dash.getRange(3, 3, cats.length, 2).setValues(cats);
    dash.getCharts().forEach((c) => dash.removeChart(c));
    if (a.out.length) dash.insertChart(dash.newChart().asColumnChart().addRange(dash.getRange(2, 1, a.out.length + 1, 2)).setOption("title", "\u0627\u0644\u0631\u0628\u062D \u062D\u0633\u0628 \u0627\u0644\u062F\u0648\u0631\u0629").setPosition(3, 6, 0, 0).build());
    if (cats.some((r) => r[1] > 0)) dash.insertChart(dash.newChart().asPieChart().addRange(dash.getRange(2, 3, cats.length + 1, 2)).setOption("title", "\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641").setPosition(21, 6, 0, 0).build());
    const fs = sheet_("Farms"), rule = SpreadsheetApp.newDataValidation().requireValueInRange(fs.getRange(dataStart_("Farms"), 1, fs.getMaxRows() - dataStart_("Farms") + 1), true).setAllowInvalid(false).build();
    [["Partners", 1], ["Rounds", 2], ["Expenses", 3], ["Equipment", 2], ["Mortality", 2], ["Sales", 3], ["Overhead Rates", 2], ["Workers", 2], ["Worker Pay", 2], ["Worker Bonuses", 2]].forEach(([n, c]) => {
      const sh = sheet_(n), start = dataStart_(n);
      sh.getRange(start, c, sh.getMaxRows() - start + 1).setDataValidation(rule);
    });
    printReport_(data2, a);
    unifiedSettings_(data2);
  }
  __name(refresh_, "refresh_");
  function reportNumbers_(a, farm, include) {
    const f = a.farms.find((r) => r[0] === farm), d = a.breakdown.find((r) => r.farm === farm) || { rounds: [], waitingRent: 0, waitingWages: 0 };
    const roundRent = d.rounds.reduce((s, r) => s + r.rent, 0), roundWages = d.rounds.reduce((s, r) => s + r.wages, 0), equipment = Number(f[6]) || 0;
    const rent = roundRent + d.waitingRent, wages = roundWages + d.waitingWages, excluded = (include.rent ? 0 : rent) + (include.wages ? 0 : wages) + (include.equipment ? 0 : equipment);
    return { rent, wages, equipment, profit: (Number(f[4]) || 0) + excluded, fullEquipmentProfit: (Number(f[8]) || 0) + excluded + (include.equipment ? 0 : Number(f[7]) || 0), roundCosts: (Number(f[2]) || 0) - (include.rent ? 0 : roundRent) - (include.wages ? 0 : roundWages) - (include.equipment ? 0 : equipment), waiting: (include.rent ? d.waitingRent : 0) + (include.wages ? d.waitingWages : 0), rounds: a.out.filter((r) => r[0] === farm).map((r) => {
      const cost = d.rounds.find((x) => String(x.round) === String(r[1]));
      return [r[1], r[2], r[12] + (include.rent ? 0 : cost.rent) + (include.wages ? 0 : cost.wages) + (include.equipment ? 0 : cost.equipment)];
    }) };
  }
  __name(reportNumbers_, "reportNumbers_");
  function reportControls_(data2) {
    const b = book_(), s = sheet_("Report Settings", b) || b.insertSheet(TAB_NAMES["Report Settings"]);
    if (s.getName() !== TAB_NAMES["Report Settings"]) s.setName(TAB_NAMES["Report Settings"]);
    s.showRows(1, s.getMaxRows());
    const version = "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A";
    if (![version, "\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u2022 \u0627\u0644\u0625\u0635\u062F\u0627\u0631 \u0627\u0644\u0645\u0628\u0633\u0637"].includes(s.getRange("A1").getValue())) {
      const oldFarm = s.getRange("B4").getValue(), oldScope = s.getRange("B5").getValue();
      s.getRange("A1:C30").breakApart();
      s.getRange("A1:C30").clearContent().clearDataValidations();
      s.getRange("B4:B17").setValues([[oldFarm || data2.Farms[0]?.[0] || ""], [oldScope || "\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629"], [true], ["\u0645\u0646 \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0625\u0644\u0649 \u0627\u0644\u064A\u0648\u0645"], [""], [""], [1], [true], ["\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B"], [1], [true], ["\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629 \u0627\u0644\u0645\u0633\u062C\u0644\u0629"], [""], [""]]);
    }
    s.setRightToLeft(true);
    s.setHiddenGridlines(true);
    s.setFrozenRows(1);
    s.setColumnWidth(1, 215);
    s.setColumnWidth(2, 215);
    s.hideColumns(3, s.getMaxColumns() - 2);
    s.setRowHeights(1, 24, 38);
    s.getRange("A1:B1").merge().setValue(version).setBackground("#194e3e").setFontColor("white").setFontSize(18).setFontWeight("bold");
    s.getRange("A2:B2").merge().setValue("\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0628\u0627\u0644\u0623\u0639\u0644\u0649\u060C \u0648\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0628\u0627\u0644\u0623\u0633\u0641\u0644.").setFontSize(12);
    const labels = ["\u0627\u0644\u0645\u0632\u0631\u0639\u0629", "\u0627\u0644\u0646\u0637\u0627\u0642", "\u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0643\u0631\u0627\u0621", "\u062D\u0633\u0627\u0628 \u0627\u0644\u0643\u0631\u0627\u0621", "\u0627\u0644\u0643\u0631\u0627\u0621: \u0645\u0646", "\u0627\u0644\u0643\u0631\u0627\u0621: \u0625\u0644\u0649", "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \u0639\u0644\u0649", "\u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0645\u0639\u062F\u0627\u062A", "\u062D\u0633\u0627\u0628 \u0627\u0644\u0645\u0639\u062F\u0627\u062A", "\u0642\u0633\u0645\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0639\u0644\u0649", "\u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0623\u062C\u0648\u0631", "\u062D\u0633\u0627\u0628 \u0627\u0644\u0623\u062C\u0648\u0631", "\u0627\u0644\u0623\u062F\u0627\u0621\u0627\u062A: \u0645\u0646", "\u0627\u0644\u0623\u062F\u0627\u0621\u0627\u062A: \u0625\u0644\u0649"];
    s.getRange("A4:A17").setValues(labels.map((x) => [x]));
    s.getRange("A4:B17").setFontFamily("Arial").setFontSize(12).setVerticalAlignment("middle").setWrap(true);
    s.getRange("B4:B17").setBackground("#edf2e8");
    s.getRange("A4:A17").setFontWeight("bold");
    const list = /* @__PURE__ */ __name((cell, items) => s.getRange(cell).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(items, true).setAllowInvalid(false).build()), "list");
    const farm = data2.Farms.find((f) => f[0] === s.getRange("B4").getValue()) || data2.Farms[0];
    if (farm) s.getRange("B4").setValue(farm[0]);
    if (data2.Farms.length) list("B4", data2.Farms.map((f) => f[0]));
    const scopes = ["\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629", ...data2.Rounds.filter((r) => r[1] === farm?.[0]).map((r) => "\u0627\u0644\u062F\u0648\u0631\u0629 " + r[2])];
    list("B5", scopes);
    if (!scopes.includes(s.getRange("B5").getValue())) s.getRange("B5").setValue(scopes[0]);
    const rentChoices = ["\u0645\u0646 \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0625\u0644\u0649 \u0627\u0644\u064A\u0648\u0645", "\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646", "\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646 \u0648\u0646\u0635\u0641", "\u0642\u064A\u0645\u0629 \u062B\u0644\u0627\u062B\u0629 \u0623\u0634\u0647\u0631", "\u0642\u064A\u0645\u0629 \u0623\u0631\u0628\u0639\u0629 \u0623\u0634\u0647\u0631", "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A", "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E"];
    const wageChoices = ["\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629 \u0627\u0644\u0645\u0633\u062C\u0644\u0629", "\u062A\u0642\u062F\u064A\u0631 \u0634\u0647\u0631\u064A\u0646", "\u062A\u0642\u062F\u064A\u0631 \u0634\u0647\u0631\u064A\u0646 \u0648\u0646\u0635\u0641", "\u062A\u0642\u062F\u064A\u0631 \u062B\u0644\u0627\u062B\u0629 \u0623\u0634\u0647\u0631", "\u062A\u0642\u062F\u064A\u0631 \u0623\u0631\u0628\u0639\u0629 \u0623\u0634\u0647\u0631", "\u0627\u062E\u062A\u064A\u0627\u0631 \u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u062F\u0627\u0621\u0627\u062A"];
    list("B7", rentChoices);
    list("B15", wageChoices);
    list("B12", ["\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B", "\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 \u0639\u062F\u062F"]);
    ["B6", "B11", "B14"].forEach((c) => s.getRange(c).setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build()));
    ["B10", "B13"].forEach((c) => s.getRange(c).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(1).setAllowInvalid(false).build()));
    ["B8", "B9", "B16", "B17"].forEach((c) => s.getRange(c).setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build()).setNumberFormat("dd/MM/yyyy"));
    s.showRows(4, 14);
    const rentPreset = s.getRange("B7").getValue(), wagePreset = s.getRange("B15").getValue();
    if (rentPreset !== "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E") s.hideRows(8, 2);
    if (rentPreset !== "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A") s.hideRows(10);
    if (s.getRange("B12").getValue() !== "\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 \u0639\u062F\u062F") s.hideRows(13);
    if (wagePreset !== "\u0627\u062E\u062A\u064A\u0627\u0631 \u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u062F\u0627\u0621\u0627\u062A") s.hideRows(16, 2);
    s.getRange("A20:B22").merge().setValue("\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0641\u0639\u0644\u064A\u0629 \u0647\u064A \u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0645\u0633\u062C\u0644\u0629 \u0641\u0642\u0637. \u062A\u0642\u062F\u064A\u0631\u0627\u062A \u0627\u0644\u0623\u0634\u0647\u0631 \u062A\u0633\u062A\u0628\u062F\u0644\u0647\u0627 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u062A\u0642\u0631\u064A\u0631\u060C \u0648\u0644\u0627 \u062A\u0636\u0627\u0641 \u0625\u0644\u064A\u0647\u0627. \u0627\u0644\u0634\u0647\u0631 \u0641\u064A \u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0623\u062C\u0648\u0631 = 30 \u064A\u0648\u0645\u0627\u064B. \u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0648\u0627\u0644\u062A\u0646\u0638\u064A\u0641 \u062C\u0632\u0621 \u0645\u0646 \u0627\u0644\u062F\u0648\u0631\u0629.").setWrap(true).setFontSize(12).setFontColor("#526456");
    const months = [2, 2.5, 3, 4], today = new Date(day_(Utilities.formatDate(/* @__PURE__ */ new Date(), "Africa/Casablanca", "yyyy-MM-dd")) * 864e5);
    return { farm: farm?.[0] || "", scope: s.getRange("B5").getValue(), includeRent: s.getRange("B6").getValue() !== false, rentFrom: rentPreset === "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E" ? s.getRange("B8").getValue() : farm?.[1] || "", rentThrough: rentPreset === "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E" ? s.getRange("B9").getValue() : farm?.[2] ? new Date(Math.min(day_(today), day_(farm[2])) * 864e5) : "", rentMonths: months[rentChoices.indexOf(rentPreset) - 1], rentMode: rentPreset === "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A" ? "divide" : "", rentDivisor: rentPreset === "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A" ? s.getRange("B10").getValue() : 1, includeEquipment: s.getRange("B11").getValue() !== false, equipmentMode: s.getRange("B12").getValue(), equipmentDivisor: s.getRange("B13").getValue(), includeWages: s.getRange("B14").getValue() !== false, wageMonths: months[wageChoices.indexOf(wagePreset) - 1], wageMode: wagePreset === "\u0627\u062E\u062A\u064A\u0627\u0631 \u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u062F\u0627\u0621\u0627\u062A" ? "custom" : "recorded", wageFrom: s.getRange("B16").getValue(), wageThrough: s.getRange("B17").getValue(), includeWaiting: true };
  }
  __name(reportControls_, "reportControls_");
  function legacyBonuses_(data2) {
    const ids = new Set(data2.Expenses.map((x) => x[0]));
    return (data2["Worker Bonuses"] || []).filter((x) => !ids.has(x[0]));
  }
  __name(legacyBonuses_, "legacyBonuses_");
  function workerPayments_(data2) {
    const paid = (data2.Expenses || []).filter((x) => x[4] === "Worker wages").map((x) => [x[0], x[2], x[3], x[1], x[9], x[7], x[8]]), ids = new Set(paid.map((x) => x[0]));
    return paid.concat((data2["Worker Payments"] || []).filter((x) => !ids.has(x[0])));
  }
  __name(workerPayments_, "workerPayments_");
  function currentWorkerWages_(data2, farm, today) {
    let rates = [];
    (data2["Worker Pay"] || []).filter((r) => r[1] === farm[0]).slice().sort((a, b) => (a[6] instanceof Date ? a[6].getTime() : 0) - (b[6] instanceof Date ? b[6].getTime() : 0)).forEach((r) => {
      let start = day_(r[3]);
      if (r[5] === "all") {
        start = Math.min(start, ...rates.filter((x) => x.worker === r[2]).map((x) => x.day));
        rates = rates.filter((x) => x.worker !== r[2]);
      } else rates = rates.filter((x) => !(x.worker === r[2] && x.day === start));
      rates.push({ worker: r[2], day: start, pay: num_(r[4], 0) });
    });
    const workers = [...new Set(rates.map((r) => r.worker))];
    return workers.reduce((sum, w) => {
      const latest = rates.filter((x) => x.worker === w && x.day <= today).sort((a, b) => a.day - b.day).pop();
      return sum + (latest ? latest.pay : 0);
    }, 0);
  }
  __name(currentWorkerWages_, "currentWorkerWages_");
  function customReport_(data2, a, o, today) {
    const farm = data2.Farms.find((f) => f[0] === o.farm);
    if (!farm) throw Error("\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 / Choose a farm");
    const roundNumber = o.scope === "\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629" ? "" : String(o.scope).replace("\u0627\u0644\u062F\u0648\u0631\u0629 ", "");
    const sourceRows = a.out.filter((r) => r[0] === o.farm && (!roundNumber || String(r[1]) === roundNumber));
    const allRounds = data2.Rounds.filter((r) => r[1] === o.farm), selectedRound = roundNumber ? allRounds.find((r) => String(r[2]) === roundNumber) : null;
    const issues = [];
    if (roundNumber && !sourceRows.length) issues.push("\u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u0644\u0645 \u062A\u0628\u062F\u0623 \u0628\u0639\u062F.");
    const annualRows = (data2["Overhead Rates"] || []).filter((r) => r[1] === o.farm && day_(r[2]) <= today).sort((a2, b) => day_(a2[2]) - day_(b[2]));
    const annualRent = annualRows.length ? Number(annualRows[annualRows.length - 1][3]) : typeof farm[6] === "number" ? num_(farm[6], 0) : Number(farm[3]) * 12;
    const equipmentTotal = data2.Equipment.filter((r) => r[1] === o.farm).reduce((s, r) => s + Number(r[4]), 0);
    const d = a.breakdown.find((r) => r.farm === o.farm) || { rounds: [], idlePeriods: [], periods: [] };
    const roundCosts = d.rounds.filter((r) => !roundNumber || String(r.round) === roundNumber), trackedRent = roundCosts.reduce((s, r) => s + r.rent, 0), trackedEquipment = roundCosts.reduce((s, r) => s + r.equipment, 0);
    const equipmentDivisor = !o.includeEquipment ? 1 : o.equipmentMode === "\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B" ? 1 : o.equipmentMode === "\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 \u0639\u062F\u062F" ? num_(o.equipmentDivisor, 1, true) : null;
    const equipmentBase = equipmentDivisor === null ? trackedEquipment : equipmentTotal / equipmentDivisor;
    const periodSum = /* @__PURE__ */ __name((periods, start, end, key) => periods.reduce((sum, p) => sum + Math.max(0, Math.min(end, p.end) - Math.max(start, p.start) + 1) * p[key], 0), "periodSum");
    let activeWages = 0, waitingWages = 0, fullWages = 0, projected = false, rentBase = 0, rentWaitingBase = 0, fullRent = 0;
    const rentMonths = o.includeRent && o.rentMonths !== void 0 && o.rentMonths !== "" ? Number(o.rentMonths) : null;
    if (rentMonths !== null && ![2, 2.5, 3, 4].includes(rentMonths)) throw Error("Invalid rent months");
    if (o.includeRent && o.rentMode === "divide") {
      fullRent = annualRent;
      rentBase = fullRent;
    } else if (o.includeRent && rentMonths !== null) {
      fullRent = annualRent / 12 * rentMonths;
      rentBase = fullRent;
    } else if (o.includeRent) {
      if (!farm[1] || !farm[2] || !o.rentFrom || !o.rentThrough) {
        if (o.includeRent) issues.push("\u062D\u062F\u062F \u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u0639\u0642\u062F \u0648\u0628\u062F\u0627\u064A\u0629 \u0648\u0646\u0647\u0627\u064A\u0629 \u0641\u062A\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621.");
      } else {
        const from = day_(o.rentFrom), through = day_(o.rentThrough);
        if (through < from || from < day_(farm[1]) || through > day_(farm[2])) throw Error("\u0641\u062A\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u0631\u062A\u0628\u0629 \u0648\u062F\u0627\u062E\u0644 \u0639\u0642\u062F \u0627\u0644\u0643\u0631\u0627\u0621 / Rent dates must be ordered and inside the lease.");
        const rentData = calculate_(data2, through).breakdown.find((r) => r.farm === o.farm);
        fullRent = periodSum(rentData.periods, from, through, "rent");
        rentBase = fullRent - periodSum(rentData.idlePeriods, from, through, "rent");
        rentWaitingBase = periodSum(rentData.idlePeriods.filter((p) => !roundNumber || String(p.round) === roundNumber), from, through, "rent");
        projected = through > today;
      }
    }
    const wageMonths = o.includeWages && o.wageMonths !== void 0 && o.wageMonths !== "" ? Number(o.wageMonths) : null;
    if (wageMonths !== null && ![2, 2.5, 3, 4].includes(wageMonths)) throw Error("Invalid wage months");
    const currentDailyWages = currentWorkerWages_(data2, farm, today);
    if (o.includeWages && wageMonths !== null) {
      fullWages = currentDailyWages * 30 * wageMonths;
      activeWages = fullWages;
    } else if (o.includeWages) {
      const payments = workerPayments_(data2).filter((x) => x[1] === o.farm && (!roundNumber || String(x[2]) === roundNumber) && day_(x[3]) <= today);
      let selected = payments;
      if (o.wageMode === "custom") {
        if (!o.wageFrom || !o.wageThrough) issues.push("\u062D\u062F\u062F \u0628\u062F\u0627\u064A\u0629 \u0648\u0646\u0647\u0627\u064A\u0629 \u0641\u062A\u0631\u0629 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629.");
        else {
          const from = day_(o.wageFrom), through = day_(o.wageThrough);
          if (through < from) throw Error("Check wage payment dates");
          selected = payments.filter((x) => day_(x[3]) >= from && day_(x[3]) <= through);
        }
      }
      fullWages = selected.reduce((sum, x) => sum + Number(x[5] || 0), 0);
      activeWages = fullWages;
    }
    const rentDivisor = !o.includeRent ? 1 : o.rentDivisor === void 0 || o.rentDivisor === "" ? 1 : num_(o.rentDivisor, 1, true);
    rentBase /= rentDivisor;
    rentWaitingBase /= rentDivisor;
    const waitingRent = o.includeRent && o.includeWaiting ? rentWaitingBase : 0;
    const selectedWages = o.includeWages ? activeWages + (o.includeWaiting ? waitingWages : 0) : 0;
    const revenue = sourceRows.reduce((s, r) => s + r[11], 0), direct = sourceRows.reduce((s, r) => s + r[4], 0), rent = o.includeRent ? rentBase : 0, equipment = o.includeEquipment ? equipmentBase : 0, waiting = waitingRent + (o.includeWages && o.includeWaiting ? waitingWages : 0), cost = direct + rent + equipment + (o.includeWages ? activeWages : 0) + waiting;
    const categoryTotals = /* @__PURE__ */ new Map();
    data2.Expenses.filter((x) => x[4] !== "Worker wages" && x[2] === o.farm && sourceRows.some((r) => String(r[1]) === String(x[3]))).forEach((x) => categoryTotals.set(x[4], (categoryTotals.get(x[4]) || 0) + Number(x[7] || 0)));
    const bonuses = legacyBonuses_(data2).filter((x) => x[1] === o.farm && sourceRows.some((r) => String(r[1]) === String(x[2]))).reduce((sum, x) => sum + Number(x[5] || 0), 0);
    if (bonuses) categoryTotals.set("Worker bonus", (categoryTotals.get("Worker bonus") || 0) + bonuses);
    const expenseCategories = [...categoryTotals].map(([category, amount]) => ({ category, arabic: categoryAr_(category), amount }));
    return { wageMonths, currentDailyWages, rentMonths, rentDivisor, expenseCategories, valid: !issues.length, issues, scope: o.scope, revenue, direct, rent, equipment, activeWages: o.includeWages ? activeWages : 0, waiting, cost, profit: revenue - cost, annualRent, equipmentTotal, rentBase, fullRent, selectedRent: rent + waitingRent, rentPotential: rentBase + (o.includeWaiting ? rentWaitingBase : 0), equipmentBase, equipmentDivisor, fullWages, selectedWages, wagePotential: activeWages + (o.includeWaiting ? waitingWages : 0), waitingWages, waitingRent, projected, sourceRows, selectedRound };
  }
  __name(customReport_, "customReport_");
  function printReport_(data2, a) {
    const b = book_(), o = reportControls_(data2), s = sheet_("Print Report", b) || b.insertSheet(TAB_NAMES["Print Report"]);
    if (s.getName() !== TAB_NAMES["Print Report"]) s.setName(TAB_NAMES["Print Report"]);
    let r;
    try {
      r = customReport_(data2, a, o, day_(Utilities.formatDate(/* @__PURE__ */ new Date(), "Africa/Casablanca", "yyyy-MM-dd")));
    } catch (e) {
      r = { valid: false, issues: [e.message], sourceRows: [] };
    }
    s.getRange("A1:C120").breakApart();
    s.clearContents();
    s.getRange("A1:C120").clearFormat().clearDataValidations();
    s.setRightToLeft(true);
    s.setHiddenGridlines(true);
    s.setTabColor("#194e3e");
    s.setFrozenRows(0);
    s.setColumnWidth(1, 230);
    s.setColumnWidth(2, 55);
    s.setColumnWidth(3, 145);
    s.hideColumns(4, s.getMaxColumns() - 3);
    s.setRowHeights(1, 120, 34);
    const area = s.getRange("A1:C120");
    area.setFontFamily("Arial").setFontSize(12).setFontColor("#214638").setVerticalAlignment("middle").setWrap(true);
    s.getRange("A1:C1").merge().setValue("\u062A\u0642\u0631\u064A\u0631 \u0623\u062F\u0627\u0621 \u0627\u0644\u0645\u0632\u0631\u0639\u0629").setBackground("#194e3e").setFontColor("white").setFontSize(23).setFontWeight("bold");
    s.setRowHeight(1, 40);
    s.getRange("A2:C2").merge().setValue("\u0623\u062F\u0627\u0621 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u2022 " + (o.farm || "") + " \u2022 " + Utilities.formatDate(/* @__PURE__ */ new Date(), "Africa/Casablanca", "dd/MM/yyyy")).setFontSize(10).setFontColor("#728167");
    s.getRange("A3:C3").merge().setRichTextValue(SpreadsheetApp.newRichTextValue().setText("\u2699 \u062A\u0639\u062F\u064A\u0644 \u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631").setLinkUrl(b.getUrl() + "#gid=" + sheet_("Report Settings").getSheetId()).build()).setFontSize(10);
    s.getRange("A5:C5").merge().setValue((o.farm || "") + "   |   " + o.scope).setBackground("#e8eee2").setFontSize(15).setFontWeight("bold");
    s.setRowHeight(5, 34);
    const note = !r.valid ? r.issues.join("\n") : r.projected ? "\u064A\u062A\u0636\u0645\u0646 \u062A\u0643\u0627\u0644\u064A\u0641 \u0645\u0633\u062A\u0642\u0628\u0644\u064A\u0629 \u062D\u0633\u0628 \u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0627\u0644\u0645\u0633\u062C\u0644\u0629" : "\u0639\u0631\u0636 \u0645\u062E\u0635\u0635 \u062D\u0633\u0628 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A\u060C \u0645\u0633\u062A\u0642\u0644 \u0639\u0646 \u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629.";
    s.getRange("A6:C6").merge().setValue(note).setBackground(r.valid ? "#f3f6ef" : "#faf1d7").setFontSize(10);
    s.setRowHeight(6, 70);
    const heading = /* @__PURE__ */ __name((row, text) => {
      s.getRange(row, 1, 1, 3).merge().setValue(text).setBackground("#194e3e").setFontColor("white").setFontWeight("bold");
      s.setRowHeight(row, 28);
    }, "heading");
    heading(8, "\u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 \u062D\u0633\u0628 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A");
    const lines = [["\u0627\u0644\u0645\u062F\u0627\u062E\u064A\u0644", "Revenue", r.revenue], ["\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629", "Direct expenses", r.direct], ["\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0645\u062E\u062A\u0627\u0631", "Selected rent", r.selectedRent], ["\u062D\u0635\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629", "Selected equipment", r.equipment], ["\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629", "Selected wages", r.selectedWages], ["\u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0648\u0627\u0644\u062A\u0646\u0638\u064A\u0641", "", "\u0645\u062F\u0631\u062C\u0627\u0646 \u0636\u0645\u0646 \u0627\u0644\u062F\u0648\u0631\u0629"], ["\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A\u0629", "Total selected cost", r.cost], ["\u0627\u0644\u0631\u0628\u062D \u062D\u0633\u0628 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A", "Profit with selected costs", r.profit]];
    s.getRange(9, 1, 8, 3).setValues(lines.map((x, i) => [x[0], x[1], r.valid || [0, 1, 3, 4].includes(i) ? x[2] ?? "\u2014" : "\u2014"]));
    s.getRange("C9:C16").setNumberFormat("#,##0.00;[Red]-#,##0.00;0.00");
    s.getRange("A9:C16").setBorder(true, true, true, true, true, true, "#d7dfd0", SpreadsheetApp.BorderStyle.SOLID);
    s.getRange("A15:C15").setBackground("#edf2e8").setFontWeight("bold");
    s.getRange("A16:C16").setBackground("#dfeada").setFontWeight("bold").setFontSize(14);
    s.setRowHeight(16, 32);
    s.getRange("B9:B16").setValues(Array.from({ length: 8 }, () => ["\u062F\u0631\u0647\u0645"]));
    s.getRange("B14").setValue("");
    s.hideRows(14);
    s.getRange("B9:B16").setFontColor("#728167").setFontSize(10);
    heading(18, "\u062D\u0635\u0635 \u0627\u0644\u0634\u0631\u0643\u0627\u0621 \u0645\u0646 \u0646\u062A\u064A\u062C\u0629 \u0647\u0630\u0627 \u0627\u0644\u062A\u0642\u0631\u064A\u0631");
    s.getRange("A19:C19").setValues([["\u0627\u0644\u0634\u0631\u064A\u0643", "\u0627\u0644\u062D\u0635\u0629", "\u0627\u0644\u0631\u0628\u062D \u0628\u0627\u0644\u062F\u0631\u0647\u0645"]]).setBackground("#edf2e8").setFontWeight("bold");
    const partners = data2.Partners.filter((p) => p[0] === o.farm);
    if (partners.length) s.getRange(20, 1, partners.length, 3).setValues(partners.map((p) => [partnerName_(p[1]), p[2], r.valid ? r.profit * Number(p[2]) : "\u2014"]));
    s.getRange(20, 2, Math.max(1, partners.length), 1).setNumberFormat("0%");
    s.getRange(20, 3, Math.max(1, partners.length), 1).setNumberFormat("#,##0.00;[Red]-#,##0.00;0.00");
    s.getRange(19, 1, partners.length + 1, 3).setBorder(true, true, true, true, true, true, "#d7dfd0", SpreadsheetApp.BorderStyle.SOLID);
    const details = 21 + partners.length;
    heading(details, "\u0623\u0633\u0627\u0633 \u0627\u0644\u062D\u0633\u0627\u0628 \u0648\u0627\u0644\u0645\u0628\u0627\u0644\u063A \u0627\u0644\u0645\u062F\u0631\u062C\u0629 \u0623\u0648 \u0627\u0644\u0645\u0633\u062A\u0628\u0639\u062F\u0629");
    const rentMethod = o.rentMode === "divide" ? "\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \xF7 " + o.rentDivisor : o.rentMonths ? o.rentMonths + " \u0634\u0647\u0631" : o.rentFrom && o.rentThrough ? dateKey_(o.rentFrom) + " \u2192 " + dateKey_(o.rentThrough) : "\u0641\u062A\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u063A\u064A\u0631 \u0645\u062D\u062F\u062F\u0629";
    const equipmentMethod = o.equipmentMode === "\u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0623\u0633\u0627\u0633\u064A" ? "\u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0623\u0633\u0627\u0633\u064A" : (r.equipmentTotal ?? "\u2014") + " \xF7 " + (r.equipmentDivisor ?? o.equipmentDivisor);
    const wageDates = o.wageMonths ? "\u062A\u0642\u062F\u064A\u0631 " + o.wageMonths + " \u0634\u0647\u0631 (30 \u064A\u0648\u0645\u0627\u064B \u0644\u0644\u0634\u0647\u0631)" : o.wageMode === "custom" ? dateKey_(o.wageFrom) + " \u2192 " + dateKey_(o.wageThrough) : "\u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0645\u0633\u062C\u0644\u0629";
    const rows = [["\u0627\u0644\u0643\u0631\u0627\u0621: " + (o.includeRent ? "\u0645\u062F\u0631\u062C" : "\u0645\u0633\u062A\u0628\u0639\u062F"), rentMethod, r.valid && o.rentFrom && o.rentThrough ? r.rentPotential : "\u2014"], ["\u0627\u0644\u0645\u0639\u062F\u0627\u062A: " + (o.includeEquipment ? "\u0645\u062F\u0631\u062C\u0629" : "\u0645\u0633\u062A\u0628\u0639\u062F\u0629"), equipmentMethod, r.equipmentBase ?? "\u2014"], ["\u0627\u0644\u0623\u062C\u0648\u0631: " + (o.includeWages ? "\u0645\u062F\u0631\u062C\u0629" : "\u0645\u0633\u062A\u0628\u0639\u062F\u0629"), wageDates, r.valid && o.wageFrom && o.wageThrough ? r.wagePotential : "\u2014"], ["\u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0648\u0627\u0644\u062A\u0646\u0638\u064A\u0641", "\u062C\u0632\u0621 \u0645\u0646 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629", ""]];
    s.getRange(details + 1, 1, 4, 3).setValues(rows).setFontSize(12).setBackground("#f3f6ef").setBorder(true, true, true, true, true, true, "#d7dfd0", SpreadsheetApp.BorderStyle.SOLID);
    s.getRange(details + 1, 3, 4, 1).setNumberFormat("#,##0.00;[Red]-#,##0.00;0.00");
    s.setRowHeights(details + 1, 4, 34);
    s.getRange(details + 6, 1, 1, 3).merge().setValue("\u0627\u0644\u0623\u062C\u0648\u0631: \u062F\u0641\u0639\u0627\u062A \u0641\u0639\u0644\u064A\u0629 \u0623\u0648 \u062A\u0642\u062F\u064A\u0631 \u0628\u062F\u064A\u0644\u060C \u062F\u0648\u0646 \u062C\u0645\u0639\u0647\u0645\u0627. \u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0636\u0645\u0646 \u0627\u0644\u062F\u0648\u0631\u0629. \u0627\u0644\u0645\u0643\u0627\u0641\u0622\u062A \u0648\u0627\u0644\u062A\u0646\u0638\u064A\u0641 \u0636\u0645\u0646 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641.").setFontSize(12).setFontColor("#728167");
    s.setRowHeight(details + 6, 66);
    s.getRange(details + 7, 1, 1, 3).merge().setValue("\u062F\u0631\u0647\u0645 \u2022 \u0646\u062A\u0627\u0626\u062C \u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0627\u0644\u062C\u0627\u0631\u064A\u0629 \u0645\u0624\u0642\u062A\u0629").setFontSize(12).setFontColor("#728167");
    if (s.getIndex() !== 1) {
      const active = b.getActiveSheet();
      b.setActiveSheet(s);
      b.moveActiveSheet(1);
      b.setActiveSheet(active);
    }
    const blank = b.getSheetByName("Sheet1");
    if (blank && blank.getLastRow() === 0 && blank.getLastColumn() === 0) b.deleteSheet(blank);
  }
  __name(printReport_, "printReport_");
  function unifiedSettings_(data2) {
    const s = sheet_("Report Settings"), farm = data2.Farms.find((f) => f[0] === s.getRange("B4").getValue());
    if (!farm) return;
    s.getRange("A25:C100").breakApart().clearContent().clearFormat().clearDataValidations();
    s.getRange("A25:B100").setFontFamily("Arial").setFontSize(12).setVerticalAlignment("middle").setHorizontalAlignment("center").setWrap(true);
    s.setRowHeights(25, 76, 36);
    s.hideColumns(3);
    s.setTabColor("#194e3e");
    const heading = /* @__PURE__ */ __name((row, text) => s.getRange(row, 1, 1, 2).merge().setValue(text).setBackground("#194e3e").setFontColor("white").setFontWeight("bold").setFontSize(15), "heading");
    const ref = /* @__PURE__ */ __name((name, row, col) => "='" + TAB_NAMES[name].replace(/'/g, "''") + "'!" + col + row, "ref");
    heading(25, "\u0627\u0644\u0639\u0645\u0627\u0644 \u2022 \u0627\u0644\u0623\u0633\u0645\u0627\u0621 \u0648\u062A\u0642\u062F\u064A\u0631\u0627\u062A \u0627\u0644\u0623\u062C\u0648\u0631");
    s.getRange("A26:B26").setValues([["\u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0645\u0644", "\u0627\u0644\u0623\u062C\u0631\u0629 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u0644\u062A\u0642\u062F\u064A\u0631"]]).setFontWeight("bold").setBackground("#e8eee2");
    let at = 27;
    for (const w of data2.Workers.filter((w2) => w2[1] === farm[0])) {
      const r = idRow_("Workers", w[0]);
      s.getRange(at, 1).setFormula(ref("Workers", r, "C"));
      const pay = "'" + TAB_NAMES["Worker Pay"] + "'";
      const id = String(w[0]).replace(/"/g, '""');
      s.getRange(at, 2).setFormula("=IFERROR(INDEX(SORT(FILTER({" + pay + "!D3:D," + pay + "!G3:G," + pay + "!E3:E}," + pay + '!C3:C="' + id + '",' + pay + '!D3:D<=TODAY()),1,FALSE,2,FALSE),1,3),"")');
      s.getRange(at, 3).setValue(JSON.stringify({ kind: "worker", id: w[0], farm: farm[0] }));
      s.getRange(at, 1, 1, 2).setBackground("#edf2e8");
      at++;
    }
    s.getRange(at + 1, 1, 1, 2).merge().setValue("\u063A\u064A\u0651\u0631 \u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0633\u0639\u0631 \u0627\u0644\u062A\u0642\u062F\u064A\u0631 \u0647\u0646\u0627. \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629 \u0648\u0627\u0644\u0645\u0643\u0627\u0641\u0622\u062A \u062A\u064F\u0633\u062C\u0644 \u0641\u064A \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641.").setFontColor("#526456");
    s.setRowHeight(at + 1, 62);
    at += 4;
    heading(at, "\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A");
    s.getRange(at + 1, 1, 2, 2).merge().setFormula(`=IFERROR(TEXTJOIN(" \u2022 ",TRUE,'` + TAB_NAMES["Equipment Types"] + `'!B3:B),"\u0644\u0645 \u062A\u0636\u0641 \u0623\u0646\u0648\u0627\u0639 \u0645\u0639\u062F\u0627\u062A \u0628\u0639\u062F")`).setBackground("#f1f5ee");
    s.setRowHeights(at + 1, 2, 32);
    s.getRange(at + 3, 1).setValue("\u0625\u0636\u0627\u0641\u0629 \u0646\u0648\u0639 \u062C\u062F\u064A\u062F \u2190").setFontWeight("bold");
    s.getRange(at + 3, 2).setBackground("#edf2e8");
    s.getRange(at + 3, 3).setValue(JSON.stringify({ kind: "equipmentType" }));
    at += 6;
    heading(at, "\u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0648\u0627\u0644\u0643\u0631\u0627\u0621");
    const fr = idRow_("Farms", farm[0]);
    for (const [i, label, col, source] of [[1, "\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \u0628\u0627\u0644\u062F\u0631\u0647\u0645", "G", 7], [2, "\u0628\u062F\u0627\u064A\u0629 \u0639\u0642\u062F \u0627\u0644\u0643\u0631\u0627\u0621", "B", 2], [3, "\u0646\u0647\u0627\u064A\u0629 \u0639\u0642\u062F \u0627\u0644\u0643\u0631\u0627\u0621", "C", 3]]) {
      const cell = ref("Farms", fr, col).slice(1), rates = "'" + TAB_NAMES["Overhead Rates"] + "'", farmName = String(farm[0]).replace(/"/g, '""');
      const formula = i === 1 ? "=IFERROR(INDEX(SORT(FILTER({" + rates + "!C3:C," + rates + "!D3:D}," + rates + '!B3:B="' + farmName + '",' + rates + "!C3:C<=TODAY()),1,FALSE),1,2)," + cell + ")" : "=IF(" + cell + '="","",' + cell + ")";
      s.getRange(at + i, 1).setValue(label).setFontWeight("bold");
      s.getRange(at + i, 2).setFormula(formula).setBackground("#edf2e8").setNumberFormat(i === 1 ? "#,##0.00" : "dd/MM/yyyy");
      s.getRange(at + i, 3).setValue(JSON.stringify({ kind: "farm", id: farm[0], column: source }));
    }
    s.getRange(at + 5, 1, 2, 2).merge().setValue("\u0627\u0644\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u062E\u0636\u0631\u0627\u0621 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u062A\u0639\u062F\u064A\u0644. \u0647\u0630\u0647 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0644\u064A\u0633\u062A \u0645\u0635\u0627\u0631\u064A\u0641 \u0645\u062F\u0641\u0648\u0639\u0629. \u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0643\u0631\u0627\u0621 \u062A\u0628\u0642\u0649 \u0641\u064A \u0633\u062C\u0644\u0647\u0627\u060C \u0648\u0644\u0627 \u062A\u064F\u0636\u0627\u0641 \u0645\u0631\u0629 \u062B\u0627\u0646\u064A\u0629 \u0625\u0644\u0649 \u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062A\u0642\u0631\u064A\u0631.").setFontColor("#526456");
    at += 9;
    heading(at, "\u062D\u0635\u0635 \u0627\u0644\u0634\u0631\u0643\u0627\u0621");
    const partners = data2.Partners.filter((p) => p[0] === farm[0]);
    for (let i = 0; i < partners.length; i++) {
      s.getRange(at + 1 + i, 1, 1, 2).setValues([[partnerName_(partners[i][1]), partners[i][2]]]);
      s.getRange(at + 1 + i, 2).setNumberFormat("0%");
    }
    s.hideRows(at + partners.length + 3, Math.max(1, s.getMaxRows() - at - partners.length - 2));
    for (const name of ["Workers", "Equipment Types", "Farms", "Worker Pay", "Partners", "Worker Payments", "Worker Bonuses", "Overhead Rates"]) sheet_(name)?.hideSheet();
  }
  __name(unifiedSettings_, "unifiedSettings_");
  function unifiedSettingEdit_(e) {
    const s = e.range.getSheet(), row = e.range.getRow(), col = e.range.getColumn();
    if (canonical_(s.getName()) !== "Report Settings" || row < 25 || col > 2) return false;
    if (e.range.getNumRows() !== 1 || e.range.getNumColumns() !== 1) return true;
    const encoded = s.getRange(row, 3).getValue();
    if (!encoded) return true;
    const m = JSON.parse(encoded), value = e.range.getValue();
    try {
      if (m.kind === "worker") {
        if (col === 1) {
          if (!String(value).trim()) throw Error("\u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0645\u0644 \u0645\u0637\u0644\u0648\u0628");
          sheet_("Workers").getRange(idRow_("Workers", m.id), 3).setValue(str_(value));
        } else sheet_("Worker Pay").appendRow([Utilities.getUuid(), m.farm, m.id, new Date(day_(Utilities.formatDate(/* @__PURE__ */ new Date(), "Africa/Casablanca", "yyyy-MM-dd")) * 864e5), num_(value, 0), "\u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F", /* @__PURE__ */ new Date(), "\u0633\u0639\u0631 \u0644\u0644\u062A\u0642\u062F\u064A\u0631\u0627\u062A \u0641\u0642\u0637\u060C \u0644\u064A\u0633 \u0623\u062F\u0627\u0621 \u0623\u062C\u0631\u0629"]);
      } else if (m.kind === "equipmentType" && col === 2) {
        const name = str_(value);
        if (name && !rows_("Equipment Types").some((x) => x[1] === name)) sheet_("Equipment Types").appendRow([Utilities.getUuid(), name]);
      } else if (m.kind === "farm" && col === 2) {
        const f = rows_("Farms").find((x) => x[0] === m.id), next = f.slice();
        next[m.column - 1] = m.column === 7 ? num_(value, 0) : date_(value);
        if (next[1] && next[2] && day_(next[2]) < day_(next[1])) throw Error("\u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u0639\u0642\u062F \u0642\u0628\u0644 \u0628\u062F\u0627\u064A\u062A\u0647");
        const dates = [...rows_("Expenses").filter((x) => x[2] === m.id).map((x) => x[1]), ...rows_("Rounds").filter((x) => x[1] === m.id).flatMap((x) => [x[3], x[4]].filter(Boolean))];
        if (dates.some((x) => next[1] && day_(x) < day_(next[1]) || next[2] && day_(x) > day_(next[2]))) throw Error("\u0627\u0644\u0639\u0642\u062F \u064A\u062C\u0628 \u0623\u0646 \u064A\u0634\u0645\u0644 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u0648\u062C\u0648\u062F\u0629");
        sheet_("Farms").getRange(idRow_("Farms", m.id), m.column).setValue(next[m.column - 1]);
        if (m.column === 7 && rows_("Overhead Rates").some((x) => x[1] === m.id)) sheet_("Overhead Rates").appendRow([Utilities.getUuid(), m.id, /* @__PURE__ */ new Date(), next[6], 0, "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0643\u0631\u0627\u0621 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A"]);
      }
    } catch (error) {
      book_().toast(error.message, "\u0644\u0645 \u064A\u064F\u062D\u0641\u0638 \u0627\u0644\u062A\u063A\u064A\u064A\u0631", 8);
    }
    return true;
  }
  __name(unifiedSettingEdit_, "unifiedSettingEdit_");
  refresh_ = /* @__PURE__ */ __name(() => {
  }, "refresh_");
  if (data.__freshWorkbook) currentWorkerWages_ = /* @__PURE__ */ __name((_rows, farm) => {
    const workers = data.Workers.filter((w) => w[1] === farm[0]);
    return workers.reduce((sum, w) => {
      const rate = data.__currentWorkerRates?.[w[0]];
      return sum + (typeof rate === "number" && rate >= 0 ? rate : 0);
    }, 0);
  }, "currentWorkerWages_");
  const normalizedData = /* @__PURE__ */ __name(() => Object.fromEntries(Object.keys(SCHEMA).map((n) => [n, rows_(n)])), "normalizedData");
  const config = /* @__PURE__ */ __name(() => {
    const value = getConfig();
    if (data.__freshWorkbook) value.farms.forEach((f) => {
      if (data.Farms.find((r) => r[0] === f.name)?.[6] === "") f.annualRent = null;
    });
    return value;
  }, "config");
  const save = /* @__PURE__ */ __name((p) => {
    const history = data["Worker Pay"];
    if (data.__freshWorkbook && p.type === "farmSetup") data["Worker Pay"] = [];
    let value;
    try {
      value = saveEntry(p);
    } finally {
      if (data.__freshWorkbook && p.type === "farmSetup") data["Worker Pay"] = history;
    }
    if (data.__freshWorkbook && p.type === "workerPay") data.__currentWorkerRates[p.worker] = Number(p.dailyPay);
    return value;
  }, "save");
  return { data, schema: SCHEMA, tabs: TAB_NAMES, getConfig: config, getRecent, saveEntry: save, calculate: /* @__PURE__ */ __name(() => calculate_(normalizedData(), day_(localDate(/* @__PURE__ */ new Date()))), "calculate"), customReport: /* @__PURE__ */ __name((options) => {
    const normalized = normalizedData(), today = day_(localDate(/* @__PURE__ */ new Date()));
    const result = customReport_(normalized, calculate_(normalized, today), options, today);
    if (data.__freshWorkbook) {
      const farm = data.Farms.find((f) => f[0] === options.farm);
      if (options.includeRent && farm?.[6] === "" && !data["Overhead Rates"].some((r) => r[1] === options.farm)) result.issues.push("\u0623\u062F\u062E\u0644 \u0642\u064A\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0623\u0648 \u0627\u0633\u062A\u0628\u0639\u062F\u0647 \u0645\u0646 \u0627\u0644\u062A\u0642\u0631\u064A\u0631");
      if (options.includeWages && options.wageMonths && data.Workers.some((w) => w[1] === options.farm && !(typeof data.__currentWorkerRates?.[w[0]] === "number" && data.__currentWorkerRates[w[0]] >= 0))) result.issues.push("\u062D\u062F\u062F \u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0643\u0644 \u0639\u0627\u0645\u0644 \u0642\u0628\u0644 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u0627\u0644\u062A\u0642\u062F\u064A\u0631");
      result.valid = !result.issues.length;
    }
    return result;
  }, "customReport"), headers: /* @__PURE__ */ __name((labels) => headers_(labels).map((v) => v.split("\n").slice(1).join("\n")), "headers") };
}
__name(createCore, "createCore");
var SHEET = "1rxILtNFhBt8iHbzuyRuDYyWPal-WFaRChhywYnccimY";
var encoder = new TextEncoder();
var cachedToken = null;
function base64url(v) {
  return btoa(typeof v === "string" ? v : String.fromCharCode(...new Uint8Array(v))).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
__name(base64url, "base64url");
async function googleToken(env) {
  if (cachedToken?.until > Date.now() + 6e4) return cachedToken.token;
  if (!env.GOOGLE_SERVICE_ACCOUNT) throw Error("GOOGLE_CONNECTION_REQUIRED");
  const sa = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT), now = Math.floor(Date.now() / 1e3);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/spreadsheets", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s/g, "");
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(header + "." + claims));
  const response = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: header + "." + claims + "." + base64url(signed) }) });
  const result = await response.json();
  if (!response.ok || !result.access_token) throw Error("GOOGLE_AUTH_FAILED");
  cachedToken = { token: result.access_token, until: Date.now() + result.expires_in * 1e3 };
  return cachedToken.token;
}
__name(googleToken, "googleToken");
var sleep = /* @__PURE__ */ __name((ms) => new Promise((resolve) => setTimeout(resolve, ms)), "sleep");
// ---------------------------------------------------------------------------
// Data store. With the D1 setting data_source = 'd1', the app reads and writes
// its farm data in the D1 table sheet_tabs (one row per tab, the same cells the
// Google Sheet holds), and every write is queued in the table mirror and copied
// to the Google Sheet in the background. The Sheet is then a copy for viewing,
// printing and formulas. With 'sheet' (the default) everything goes to Google
// as before. The rest of the app does not know which one is in use.
// ---------------------------------------------------------------------------
async function dataSource(env) {
  if (!env.DB) return "sheet";
  const r = await env.DB.prepare("SELECT value FROM settings WHERE name='data_source'").first();
  return r?.value || "sheet";
}
__name(dataSource, "dataSource");
var A1_RANGE = /^'((?:[^']|'')+)'!([A-Z]+)(\d+)(?::([A-Z]+)(\d+)?)?$/;
function parseA1(range) {
  const m = range.match(A1_RANGE);
  if (!m) throw Error("SHEET_REQUEST_FAILED");
  const col = /* @__PURE__ */ __name((s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1, "col");
  const row = +m[3] - 1;
  return { title: m[1].replace(/''/g, "'"), row, col: col(m[2]), endCol: m[4] ? col(m[4]) : col(m[2]), endRow: m[5] ? +m[5] - 1 : m[4] ? Infinity : row };
}
__name(parseA1, "parseA1");
async function storeTabs(env) {
  const rows = (await env.DB.prepare("SELECT title, sheet_id, rows FROM sheet_tabs").all()).results;
  return new Map(rows.map((r) => [r.title, { sheetId: r.sheet_id, rows: JSON.parse(r.rows) }]));
}
__name(storeTabs, "storeTabs");
var blank = /* @__PURE__ */ __name((v) => v === "" || v === null || v === void 0, "blank");
// Answers a values:batchGet the way Google does: trailing empty cells and rows
// are left out, empty rows in the middle stay (row positions matter).
async function storeGet(env, params) {
  const all = await storeTabs(env);
  const valueRanges = params.getAll("ranges").map((range) => {
    const r = parseA1(range), tab = all.get(r.title);
    if (!tab) throw Error("SHEET_REQUEST_FAILED");
    const values = tab.rows.slice(r.row, r.endRow + 1).map((row) => {
      const cells = (row || []).slice(r.col, r.endCol + 1).map((v) => v ?? "");
      while (cells.length && blank(cells[cells.length - 1])) cells.pop();
      return cells;
    });
    while (values.length && !values[values.length - 1].length) values.pop();
    return { range, values };
  });
  return { valueRanges };
}
__name(storeGet, "storeGet");
async function storeMeta(env) {
  const all = await storeTabs(env);
  return { sheets: [...all].map(([title, t]) => ({ properties: { title, sheetId: t.sheetId } })) };
}
__name(storeMeta, "storeMeta");
// Saves the cells the app wrote (before any layout routing) in D1, and queues
// what Google should receive, in one D1 transaction.
async function storeWrite(env, ranges, googleData) {
  const all = await storeTabs(env), touched = /* @__PURE__ */ new Set();
  for (const { range, values } of ranges) {
    const r = parseA1(range), tab = all.get(r.title);
    if (!tab) throw Error("SHEET_REQUEST_FAILED");
    values.forEach((vals, i) => {
      const row = tab.rows[r.row + i] ??= [];
      vals.forEach((v, j) => row[r.col + j] = v ?? "");
    });
    touched.add(r.title);
  }
  // Fill any gaps the writes left, so the stored tab has no null cells.
  for (const t of [...touched].map((title) => all.get(title))) for (let i = 0; i < t.rows.length; i++) {
    t.rows[i] ??= [];
    for (let j = 0; j < t.rows[i].length; j++) t.rows[i][j] ??= "";
  }
  const statements = [...touched].map((title) => env.DB.prepare("UPDATE sheet_tabs SET rows=? WHERE title=?").bind(JSON.stringify(all.get(title).rows), title));
  statements.push(env.DB.prepare("INSERT INTO mirror(spreadsheet,body,at) VALUES(?,?,?)").bind(env.GOOGLE_SHEET_ID || SHEET, JSON.stringify(googleData), (/* @__PURE__ */ new Date()).toISOString()));
  await env.DB.batch(statements);
}
__name(storeWrite, "storeWrite");
async function sheets(env, path, method = "GET", body) {
  if (env.__google || await dataSource(env) !== "d1") return googleSheets(env, path, method, body);
  if (method === "GET" && (path === "?fields=sheets.properties.title" || path === "?fields=sheets.properties(title,sheetId)")) return storeMeta(env);
  if (method === "GET" && path.startsWith("/values:batchGet?")) return storeGet(env, new URLSearchParams(path.slice("/values:batchGet?".length)));
  if (path === "/values:batchUpdate") throw Error("STORE_WRITE_BYPASS");
  // Layout and formatting changes (new tabs, the exported report) go to Google.
  const result = await googleSheets(env, path, method, body);
  for (const reply of result.replies || []) {
    const p = reply.addSheet?.properties;
    if (p) await env.DB.prepare("INSERT OR IGNORE INTO sheet_tabs(title,sheet_id,rows) VALUES(?,?,'[]')").bind(p.title, p.sheetId).run();
  }
  return result;
}
__name(sheets, "sheets");
// One-time copy of the whole Google Sheet into D1, then D1 becomes the source.
async function importSheetToStore(env) {
  const google = { ...env, __google: true };
  const meta = await sheets(google, "?fields=sheets.properties(title,sheetId)");
  const props = meta.sheets.map((s) => s.properties);
  const params = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", dateTimeRenderOption: "SERIAL_NUMBER" });
  props.forEach((p) => params.append("ranges", quoted(p.title)));
  const result = await sheets(google, "/values:batchGet?" + params);
  const now = (/* @__PURE__ */ new Date()).toISOString(), statements = [env.DB.prepare("DELETE FROM sheet_tabs")];
  let rows = 0;
  props.forEach((p, i) => {
    const values = result.valueRanges[i]?.values || [];
    rows += values.length;
    statements.push(env.DB.prepare("INSERT INTO sheet_tabs(title,sheet_id,rows) VALUES(?,?,?)").bind(p.title, p.sheetId, JSON.stringify(values)));
  });
  statements.push(env.DB.prepare("INSERT INTO settings VALUES('data_source','d1') ON CONFLICT(name) DO UPDATE SET value=excluded.value"));
  statements.push(env.DB.prepare("INSERT INTO settings VALUES('imported_at',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value").bind(now));
  await env.DB.batch(statements);
  return { tabs: props.length, rows };
}
__name(importSheetToStore, "importSheetToStore");
// Copies queued writes to Google, oldest first. Safe to call often: it does
// nothing when the queue is empty or another copy is already running.
async function flushMirror(env) {
  if (!await env.DB.prepare("SELECT seq FROM mirror WHERE state='pending' LIMIT 1").first()) return;
  let token;
  try {
    token = await acquire(env.DB, "mirror");
  } catch {
    return;
  }
  try {
    const rows = (await env.DB.prepare("SELECT * FROM mirror WHERE state='pending' ORDER BY seq LIMIT 10").all()).results;
    for (const row of rows) {
      try {
        await googleSheets({ ...env, GOOGLE_SHEET_ID: row.spreadsheet }, "/values:batchUpdate", "POST", { valueInputOption: "RAW", data: JSON.parse(row.body) });
        await env.DB.prepare("DELETE FROM mirror WHERE seq=?").bind(row.seq).run();
      } catch (e) {
        const message = String(e.message || e), permanent = PERMANENT_ERRORS.has(message);
        await env.DB.prepare("UPDATE mirror SET attempts=attempts+1,last_error=?,state=? WHERE seq=?").bind(message, permanent ? "failed" : "pending", row.seq).run();
        if (!permanent) return;
      }
    }
  } finally {
    await release(env.DB, token, "mirror");
  }
}
__name(flushMirror, "flushMirror");
async function dataSourceStatus(env) {
  const get = /* @__PURE__ */ __name(async (sql) => await env.DB.prepare(sql).first(), "get");
  const counts = await get("SELECT sum(state='pending') AS pending, sum(state='failed') AS failed FROM mirror");
  const problem = await get("SELECT last_error, at FROM mirror WHERE last_error IS NOT NULL ORDER BY seq DESC LIMIT 1");
  const imported = await get("SELECT value FROM settings WHERE name='imported_at'");
  return { source: await dataSource(env), pending: counts?.pending || 0, failed: counts?.failed || 0, lastError: problem?.last_error || null, importedAt: imported?.value || null };
}
__name(dataSourceStatus, "dataSourceStatus");
async function googleSheets(env, path, method = "GET", body) {
  const token = await googleToken(env);
  // Google's per-minute quota and brief outages clear up on their own, so
  // retry those a couple of times before giving up.
  for (let attempt = 0; ; attempt++) {
    const r = await fetch("https://sheets.googleapis.com/v4/spreadsheets/" + (env.GOOGLE_SHEET_ID || SHEET) + path, { method, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : void 0 });
    if ((r.status === 429 || r.status >= 500) && attempt < 2) {
      await sleep(1e3 * (attempt + 1));
      continue;
    }
    const result = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(r.status === 403 ? "SHEET_ACCESS_REQUIRED" : r.status === 429 ? "GOOGLE_RATE_LIMIT" : r.status >= 500 ? "GOOGLE_UNAVAILABLE" : "SHEET_REQUEST_FAILED");
    return result;
  }
}
__name(googleSheets, "googleSheets");
function dateColumns(labels) {
  return labels.map((l, i) => ["Lease start", "Lease end", "Effective date", "Start", "End", "Date", "Week ending", "Arrival", "Recorded at", "From", "Through"].includes(l) ? i : -1).filter((i) => i >= 0);
}
__name(dateColumns, "dateColumns");
function parseRows(values, labels) {
  return values.map((row) => {
    row = Array.from({ length: labels.length }, (_, i) => row[i] ?? "");
    dateColumns(labels).forEach((i) => {
      if (typeof row[i] === "number") row[i] = new Date(Math.round((row[i] - 25569) * 864e5));
    });
    return row;
  });
}
__name(parseRows, "parseRows");
function serialize(row) {
  return row.map((v) => v instanceof Date ? v.getTime() / 864e5 + 25569 : v ?? "");
}
__name(serialize, "serialize");
function quoted(name) {
  return "'" + name.replace(/'/g, "''") + "'";
}
__name(quoted, "quoted");
async function loadSheet(env, schema2, tabs2) {
  if (env.SHEET_MODEL_VERSION === "2") return loadFreshSheet(env, schema2, tabs2);
  const meta = await sheets(env, "?fields=sheets.properties.title");
  for (const name of ["Rent Payments", "Worker Payments"]) {
    if (!schema2[name]) continue;
    const title = tabs2[name];
    if (meta.sheets?.some((s) => s.properties.title === title)) continue;
    const added = await sheets(env, ":batchUpdate", "POST", { requests: [{ addSheet: { properties: { title, rightToLeft: true, gridProperties: { frozenRowCount: 2 } } } }] });
    const id = added.replies[0].addSheet.properties.sheetId;
    const arabic = name === "Rent Payments" ? ["\u0645\u0639\u0631\u0641", "\u0627\u0644\u0645\u0632\u0631\u0639\u0629", "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u062F\u0627\u0621", "\u0627\u0644\u0645\u0628\u0644\u063A \u0628\u0627\u0644\u062F\u0631\u0647\u0645", "\u0645\u0646", "\u0625\u0644\u0649", "\u0645\u0644\u0627\u062D\u0638\u0627\u062A"] : ["\u0645\u0639\u0631\u0641", "\u0627\u0644\u0645\u0632\u0631\u0639\u0629", "\u0627\u0644\u062F\u0648\u0631\u0629", "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u062F\u0627\u0621", "\u0645\u0639\u0631\u0641 \u0627\u0644\u0639\u0627\u0645\u0644", "\u0627\u0644\u0645\u0628\u0644\u063A \u0628\u0627\u0644\u062F\u0631\u0647\u0645", "\u0645\u0644\u0627\u062D\u0638\u0627\u062A"];
    await writeSheet(env, [{ range: quoted(title) + "!A1", values: [arabic, schema2[name]] }]);
    await sheets(env, ":batchUpdate", "POST", { requests: [{ updateDimensionProperties: { range: { sheetId: id, dimension: "ROWS", startIndex: 1, endIndex: 2 }, properties: { hiddenByUser: true }, fields: "hiddenByUser" } }, { updateDimensionProperties: { range: { sheetId: id, dimension: "COLUMNS", startIndex: 0, endIndex: 7 }, properties: { pixelSize: 165 }, fields: "pixelSize" } }] });
  }
  const params = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", dateTimeRenderOption: "SERIAL_NUMBER" });
  Object.keys(schema2).forEach((n) => params.append("ranges", quoted(tabs2[n] || n) + "!A3:AZ"));
  const settingsTitle = meta.sheets?.find((s) => [tabs2["Report Settings"], "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631"].includes(s.properties.title))?.properties.title;
  if (settingsTitle) params.append("ranges", quoted(settingsTitle) + "!B4:B17");
  const result = await sheets(env, "/values:batchGet?" + params);
  const data = Object.fromEntries(Object.keys(schema2).map((n, i) => [n, parseRows(result.valueRanges[i]?.values || [], schema2[n])]));
  const controls = settingsTitle && result.valueRanges[Object.keys(schema2).length]?.values;
  if (controls) data.__reportOptions = sheetReportOptions(data, controls.map((r) => r[0] ?? ""));
  return data;
}
__name(loadSheet, "loadSheet");
function sheetReportOptions(data, v) {
  const f = data.Farms.find((f2) => f2[0] === v[0]) || data.Farms[0];
  if (!f) return null;
  const dates = /* @__PURE__ */ __name((x) => typeof x === "number" ? new Date(Math.round((x - 25569) * 864e5)) : x, "dates");
  const rentChoices = ["\u0645\u0646 \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0625\u0644\u0649 \u0627\u0644\u064A\u0648\u0645", "\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646", "\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646 \u0648\u0646\u0635\u0641", "\u0642\u064A\u0645\u0629 \u062B\u0644\u0627\u062B\u0629 \u0623\u0634\u0647\u0631", "\u0642\u064A\u0645\u0629 \u0623\u0631\u0628\u0639\u0629 \u0623\u0634\u0647\u0631", "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A", "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E"], wageChoices = ["\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629 \u0627\u0644\u0645\u0633\u062C\u0644\u0629", "\u062A\u0642\u062F\u064A\u0631 \u0634\u0647\u0631\u064A\u0646", "\u062A\u0642\u062F\u064A\u0631 \u0634\u0647\u0631\u064A\u0646 \u0648\u0646\u0635\u0641", "\u062A\u0642\u062F\u064A\u0631 \u062B\u0644\u0627\u062B\u0629 \u0623\u0634\u0647\u0631", "\u062A\u0642\u062F\u064A\u0631 \u0623\u0631\u0628\u0639\u0629 \u0623\u0634\u0647\u0631", "\u0627\u062E\u062A\u064A\u0627\u0631 \u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u062F\u0627\u0621\u0627\u062A"], months = [2, 2.5, 3, 4];
  const today = /* @__PURE__ */ new Date(new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Casablanca" }).format(/* @__PURE__ */ new Date()) + "T00:00:00Z");
  const included = /* @__PURE__ */ __name((value) => value !== false && value !== "\u0644\u0627", "included");
  const selectedRound = data.Rounds.find((r) => r[1] === f[0] && "\u0627\u0644\u062F\u0648\u0631\u0629 " + r[2] === v[1]);
  const defaultFrom = selectedRound?.[3] || f[1];
  const defaultThrough = selectedRound?.[4] || (f[2] ? new Date(Math.min(today.getTime(), new Date(f[2]).getTime())) : "");
  return { farm: f[0], scope: v[1] || "\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629", includeRent: included(v[2]), rentFrom: v[3] === "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E" ? dates(v[4]) : defaultFrom, rentThrough: v[3] === "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E" ? dates(v[5]) : defaultThrough, rentMonths: months[rentChoices.indexOf(v[3]) - 1], rentMode: v[3] === "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A" ? "divide" : "", rentDivisor: v[3] === "\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A" ? v[6] || 1 : 1, includeEquipment: included(v[7]), equipmentMode: v[8] || "\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B", equipmentDivisor: v[9] || 1, includeWages: included(v[10]), wageMonths: months[wageChoices.indexOf(v[11]) - 1], wageMode: v[11] === "\u0627\u062E\u062A\u064A\u0627\u0631 \u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u062F\u0627\u0621\u0627\u062A" ? "custom" : "recorded", wageFrom: dates(v[12]), wageThrough: dates(v[13]), includeWaiting: true };
}
__name(sheetReportOptions, "sheetReportOptions");
async function writeSheet(env, ranges) {
  if (!ranges.length) return;
  const data = env.SHEET_MODEL_VERSION === "2" ? routeFreshWrites(ranges) : ranges;
  if (!env.__google && await dataSource(env) === "d1") return storeWrite(env, ranges, data);
  return googleSheets(env, "/values:batchUpdate", "POST", { valueInputOption: "RAW", data });
}
__name(writeSheet, "writeSheet");
var FRESH_SETTINGS = "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629";
function routeFreshWrites(ranges) {
  const fixed = { "\u0627\u0644\u0645\u0632\u0627\u0631\u0639!B3": "B8", "\u0627\u0644\u0645\u0632\u0627\u0631\u0639!C3": "B9", "\u0627\u0644\u0645\u0632\u0627\u0631\u0639!G3": "B7", "\u0627\u0644\u0639\u0645\u0627\u0644!C3": "B15", "\u0627\u0644\u0639\u0645\u0627\u0644!C4": "B16", "\u0627\u0644\u0634\u0631\u0643\u0627\u0621!B3": "A21", "\u0627\u0644\u0634\u0631\u0643\u0627\u0621!C3": "B21", "\u0627\u0644\u0634\u0631\u0643\u0627\u0621!B4": "A22", "\u0627\u0644\u0634\u0631\u0643\u0627\u0621!C4": "B22", "\u0627\u0644\u0634\u0631\u0643\u0627\u0621!B5": "A23", "\u0627\u0644\u0634\u0631\u0643\u0627\u0621!C5": "B23" };
  const masters = /* @__PURE__ */ new Set(["\u0627\u0644\u0645\u0632\u0627\u0631\u0639", "\u0627\u0644\u0639\u0645\u0627\u0644", "\u0627\u0644\u0634\u0631\u0643\u0627\u0621"]);
  const forbidden = /* @__PURE__ */ new Set(["\u0645\u0644\u062E\u0635 \u0627\u0644\u062F\u0648\u0631\u0627\u062A", "\u0645\u0644\u062E\u0635 \u0627\u0644\u0645\u0632\u0631\u0639\u0629", "\u062A\u0642\u0631\u064A\u0631 \u0644\u0644\u0637\u0628\u0627\u0639\u0629"]);
  const col = /* @__PURE__ */ __name((n) => {
    let s = "";
    for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
    return s;
  }, "col");
  return ranges.flatMap((change) => {
    const m = change.range.match(/^'((?:[^']|'')+)'!([A-Z]+)(\d+)$/);
    if (!m) throw Error("INVALID_FRESH_WRITE_RANGE");
    const title = m[1].replace(/''/g, "'");
    if (forbidden.has(title)) throw Error("LEGACY_SUMMARY_WRITE_BLOCKED");
    if (!masters.has(title)) return [change];
    const startCol = [...m[2]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
    return change.values.flatMap((row, i) => row.map((value, j) => {
      const address = col(startCol + j) + (Number(m[3]) + i), binding = fixed[title + "!" + address];
      return { range: quoted(binding ? FRESH_SETTINGS : title) + "!" + (binding || address), values: [[value]] };
    }));
  });
}
__name(routeFreshWrites, "routeFreshWrites");
async function loadFreshSheet(env, schema2, tabs2) {
  const meta = await sheets(env, "?fields=sheets.properties(title,sheetId)");
  const properties = meta.sheets.map((s) => s.properties), titles = new Set(properties.map((s) => s.title));
  const required = ["Farms", "Partners", "Workers", "Worker Pay", "Overhead Rates", "Equipment Types", "Expenses", "Equipment", "Sales", "Rounds", "Mortality", "Rent Payments"];
  if (required.some((n) => !titles.has(tabs2[n])) || !titles.has("\u0627\u0644\u062A\u0642\u0631\u064A\u0631") || !titles.has("\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631")) throw Error("FRESH_SHEET_LAYOUT_REQUIRED");
  const params = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", dateTimeRenderOption: "SERIAL_NUMBER" });
  required.forEach((n) => params.append("ranges", quoted(tabs2[n]) + "!A3:AZ"));
  params.append("ranges", quoted("\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631") + "!B4:B17");
  params.append("ranges", quoted(FRESH_SETTINGS) + "!C15:C16");
  const result = await sheets(env, "/values:batchGet?" + params), data = Object.fromEntries(Object.keys(schema2).map((n) => [n, []]));
  required.forEach((n, i) => data[n] = parseRows(result.valueRanges[i]?.values || [], schema2[n]));
  data.__freshWorkbook = true;
  data.__sheetId = env.GOOGLE_SHEET_ID;
  data.__sheetIds = { "Print Report": properties.find((p) => p.title === "\u0627\u0644\u062A\u0642\u0631\u064A\u0631").sheetId, "Report Settings": properties.find((p) => p.title === "\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631").sheetId };
  data.__currentWorkerRates = {};
  data.Workers.forEach((r, i) => {
    const value = result.valueRanges[required.length + 1]?.values?.[i]?.[0];
    data.__currentWorkerRates[r[0]] = typeof value === "number" ? value : null;
  });
  data.__reportOptions = sheetReportOptions(data, (result.valueRanges[required.length]?.values || []).map((r) => r[0] ?? ""));
  return data;
}
__name(loadFreshSheet, "loadFreshSheet");
function historyPage(records, filters = {}) {
  const allowed = /* @__PURE__ */ new Set(["expense", "sale", "mortality", "equipment", "rentPayment"]);
  const matches = records.filter((r) => allowed.has(r.type) && (!filters.farm || r.farm === filters.farm) && (!filters.type || r.type === filters.type) && (!filters.round || String(r.round) === String(filters.round)) && (!filters.category || r.category === filters.category) && (!filters.from || r.date >= filters.from) && (!filters.through || r.date <= filters.through));
  const page = Math.max(0, Math.floor(Number(filters.page) || 0)), size = 25;
  if (filters.from && filters.through && filters.through < filters.from) throw Error("\u062A\u062D\u0642\u0642 \u0645\u0646 \u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E / Check date order");
  return { rows: matches.slice(page * size, (page + 1) * size), total: matches.length, page, pageSize: size };
}
__name(historyPage, "historyPage");
async function partnerRevision(rows) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(rows)));
  return [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
__name(partnerRevision, "partnerRevision");
function validatePartnerChanges(previous, next) {
  if (!Array.isArray(next) || next.length !== previous.length || !next.length) throw Error("\u0639\u062F\u062F \u0627\u0644\u0634\u0631\u0643\u0627\u0621 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0628\u0642\u0649 \u0643\u0645\u0627 \u0647\u0648 / Keep the existing partner count");
  const values = next.map((p) => {
    const name = typeof p.name === "string" ? p.name.trim() : "";
    if (!name || name.length > 100 || typeof p.share !== "number" || !Number.isFinite(p.share) || p.share < 0 || p.share > 1) throw Error("\u062A\u062D\u0642\u0642 \u0645\u0646 \u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u0634\u0631\u0643\u0627\u0621 \u0648\u062D\u0635\u0635\u0647\u0645 / Check partner names and shares");
    return { name, share: p.share };
  });
  if (new Set(values.map((p) => p.name.toLocaleLowerCase())).size !== values.length) throw Error("\u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u0634\u0631\u0643\u0627\u0621 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u062E\u062A\u0644\u0641\u0629 / Partner names must be unique");
  if (Math.abs(values.reduce((n, p) => n + p.share, 0) - 1) > 1e-8) throw Error("\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u062D\u0635\u0635 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 100% / Shares must total 100%");
  return values;
}
__name(validatePartnerChanges, "validatePartnerChanges");
var keyDate = /* @__PURE__ */ __name((v) => v instanceof Date ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Casablanca" }).format(v) : String(v || "").slice(0, 10), "keyDate");
function inputDate(v, optional = false) {
  if (!v && optional) return "";
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw Error("\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E / Check date");
  const d = /* @__PURE__ */ new Date(v + "T00:00:00Z");
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== v) throw Error("Invalid date");
  return d;
}
__name(inputDate, "inputDate");
var day = /* @__PURE__ */ __name((v) => Math.floor(+new Date(v) / 864e5), "day");
async function workspaceSnapshot(raw, core, metadata = []) {
  const records = core.getRecent(true).filter((r) => ["expense", "sale", "mortality", "equipment", "rentPayment"].includes(r.type)).map((r) => ({ ...r, createdByName: metadata.find((m) => m.id === r.id)?.created_name || "\u0633\u062C\u0644 \u0633\u0627\u0628\u0642" }));
  const rounds = await Promise.all(raw.Rounds.filter((r) => r[0]).map(async (r) => ({ id: r[0], farm: r[1], number: r[2], start: keyDate(r[3]), end: keyDate(r[4]), chicks: r[5], notes: r[6] || "", arrival: keyDate(r[7]), expectedRevision: await partnerRevision(r) })));
  const farms = await Promise.all(raw.Farms.map(async (r) => ({ id: r[0], farm: r[0], annualRent: r[6], leaseStart: keyDate(r[1]), leaseEnd: keyDate(r[2]), notes: r[7] || "", expectedRevision: await partnerRevision(r) })));
  const workers = await Promise.all(raw.Workers.filter((r) => r[0]).map(async (r) => ({ id: r[0], farm: r[1], name: r[2], dailyPay: raw.__currentWorkerRates?.[r[0]] ?? null, notes: r[3] || "", expectedRevision: await partnerRevision([r, raw.__currentWorkerRates?.[r[0]] ?? null]) })));
  const equipmentTypes = await Promise.all(raw["Equipment Types"].filter((r) => r[0]).map(async (r) => ({ id: r[0], name: r[1], expectedRevision: await partnerRevision(r) })));
  const partners = await Promise.all(raw.Farms.map(async (f) => {
    const rows = raw.Partners.filter((r) => r[0] === f[0]);
    return { farm: f[0], rows: rows.map((r) => ({ name: r[1], share: Number(r[2]) })), expectedRevision: await partnerRevision(rows) };
  }));
  return { records, rounds, farms, workers, equipmentTypes, partners, loadedAt: (/* @__PURE__ */ new Date()).toISOString() };
}
__name(workspaceSnapshot, "workspaceSnapshot");
async function applyWorkspacePatch(core, changed, p) {
  const data = core.data, kind = p.kind;
  let row, table, index;
  if (kind === "round") table = "Rounds";
  else if (kind === "farm") table = "Farms";
  else if (kind === "worker") table = "Workers";
  else if (kind === "equipmentType") table = "Equipment Types";
  else throw Error("INVALID_WORKSPACE_TYPE");
  index = data[table].findIndex((r) => r[0] === p.id);
  if (index < 0) throw Error("RECORD_NOT_FOUND");
  row = data[table][index];
  const revision = kind === "worker" ? [row, data.__currentWorkerRates?.[row[0]] ?? null] : row;
  if (p.expectedRevision !== await partnerRevision(revision)) throw Error("\u062A\u063A\u064A\u0631 \u0627\u0644\u0633\u062C\u0644\u061B \u062D\u062F\u0651\u062B \u0627\u0644\u062C\u062F\u0627\u0648\u0644 / Record changed; refresh tables");
  if (kind === "round") {
    const next = row.slice();
    next[3] = inputDate(p.start);
    next[4] = inputDate(p.end, true);
    next[7] = inputDate(p.arrival, true);
    next[5] = Number(p.chicks);
    next[6] = String(p.notes || "").slice(0, 2e3);
    if (!Number.isInteger(next[5]) || next[5] < 0 || next[7] && next[5] < 1 || !next[7] && next[5] !== 0) throw Error("\u062A\u062D\u0642\u0642 \u0645\u0646 \u062A\u0627\u0631\u064A\u062E \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0648\u0639\u062F\u062F\u0647\u0627 / Check chicks arrival and count");
    const start = day(next[3]), end = next[4] ? day(next[4]) : Infinity, arrival = next[7] ? day(next[7]) : null, farm = data.Farms.find((f) => f[0] === row[1]);
    if (end < start || arrival !== null && (arrival < start || arrival > end)) throw Error("\u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u062F\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u0631\u062A\u0628\u0629 / Check round date order");
    if (!farm?.[1] || !farm?.[2] || start < day(farm[1]) || start > day(farm[2]) || next[4] && end > day(farm[2])) throw Error("\u062A\u0648\u0627\u0631\u064A\u062E \u0627\u0644\u062F\u0648\u0631\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u062F\u0627\u062E\u0644 \u0627\u0644\u0639\u0642\u062F / Round must be inside lease");
    const list = data.Rounds.filter((r) => r[0] && r[1] === row[1]).sort((a, b) => Number(a[2]) - Number(b[2])), position = list.findIndex((r) => r[0] === row[0]), previous = list[position - 1], following = list[position + 1];
    if (previous && (!previous[4] || start !== day(previous[4]) + 1) || following && (!next[4] || day(following[3]) !== end + 1)) throw Error("\u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0645\u062A\u0648\u0627\u0635\u0644\u0629\u061B \u0631\u0627\u062C\u0639 \u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0648\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 / Round dates must remain continuous");
    const match = /* @__PURE__ */ __name((r, f, c) => r[f] === row[1] && String(r[c]) === String(row[2]), "match");
    const expenses = data.Expenses.filter((r) => match(r, 2, 3) && !["Worker wages", "\u0623\u062C\u0648\u0631 \u0627\u0644\u0639\u0645\u0627\u0644 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629"].includes(r[4])), sales = data.Sales.filter((r) => match(r, 2, 3)), mortality = data.Mortality.filter((r) => match(r, 1, 2));
    for (const d of [...expenses.map((r) => r[1]), ...sales.map((r) => r[1]), ...mortality.map((r) => r[3])]) if (day(d) < start || day(d) > end) throw Error("\u064A\u062C\u0628 \u0623\u0646 \u062A\u063A\u0637\u064A \u0627\u0644\u062F\u0648\u0631\u0629 \u062A\u0633\u062C\u064A\u0644\u0627\u062A\u0647\u0627 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 / Round must cover existing records");
    if (arrival !== null && [...sales.map((r) => r[1]), ...mortality.map((r) => r[3])].some((d) => day(d) < arrival)) throw Error("\u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u064A\u062C\u0628 \u0623\u0646 \u064A\u0633\u0628\u0642 \u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A \u0648\u0627\u0644\u0646\u0641\u0648\u0642 / Arrival must precede sales and mortality");
    if (sales.reduce((n, r) => n + Number(r[4] || 0), 0) + mortality.reduce((n, r) => n + Number(r[4] || 0), 0) > next[5]) throw Error("\u0627\u0644\u0646\u0641\u0648\u0642 \u0648\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A \u0623\u0643\u062B\u0631 \u0645\u0646 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A / Deaths and sales exceed chicks");
    data[table][index] = next;
    changed.add(table);
  } else if (kind === "farm") {
    const next = row.slice(), start = inputDate(p.leaseStart, true), end = inputDate(p.leaseEnd, true), rent = p.annualRent === "" ? "" : Number(p.annualRent);
    if (rent !== "" && (!Number.isFinite(rent) || rent < 0)) throw Error("\u062A\u062D\u0642\u0642 \u0645\u0646 \u0645\u0628\u0644\u063A \u0627\u0644\u0643\u0631\u0627\u0621 / Check rent amount");
    if (start && end && day(end) < day(start)) throw Error("Check lease date order");
    const dates = [...data.Rounds.filter((r) => r[1] === row[0]).flatMap((r) => [r[3], r[4], r[7]].filter(Boolean)), ...data.Expenses.filter((r) => r[2] === row[0]).map((r) => r[1]), ...data.Sales.filter((r) => r[2] === row[0]).map((r) => r[1]), ...data.Mortality.filter((r) => r[1] === row[0]).map((r) => r[3])];
    if (dates.length && (!start || !end || dates.some((d) => day(d) < day(start) || day(d) > day(end)))) throw Error("\u064A\u062C\u0628 \u0623\u0646 \u064A\u063A\u0637\u064A \u0627\u0644\u0639\u0642\u062F \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u062D\u0627\u0644\u064A\u0629 / Lease must cover existing records");
    next[1] = start;
    next[2] = end;
    next[6] = rent;
    next[7] = String(p.notes || "").slice(0, 2e3);
    data[table][index] = next;
    changed.add(table);
  } else if (kind === "worker") {
    const name = String(p.name || "").trim(), rate = p.dailyPay === "" ? null : Number(p.dailyPay);
    if (!name || name.length > 100 || rate === null || !Number.isFinite(rate) || rate < 0) throw Error("\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0645\u0644 \u0648\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u064A\u0648\u0645\u064A / Check worker name and rate");
    core.saveEntry({ id: crypto.randomUUID(), type: "workerName", farm: row[1], worker: row[0], workerName: name });
    if (rate !== data.__currentWorkerRates?.[row[0]]) core.saveEntry({ id: crypto.randomUUID(), type: "workerPay", farm: row[1], worker: row[0], dailyPay: rate });
  } else {
    const name = String(p.name || "").trim();
    if (!name || name.length > 100 || data[table].some((r) => r[0] !== row[0] && String(r[1]).trim().toLocaleLowerCase() === name.toLocaleLowerCase())) throw Error("\u0627\u0633\u0645 \u0646\u0648\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0645\u0637\u0644\u0648\u0628 \u0648\u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0645\u062E\u062A\u0644\u0641\u0627\u064B / Equipment type must be nonempty and unique");
    const prior = row[1];
    data[table][index] = [row[0], name];
    changed.add(table);
    data.Equipment.forEach((r, i) => {
      if (r[6] === prior) {
        const next = r.slice();
        next[6] = name;
        if (next[3] === prior) next[3] = name;
        data.Equipment[i] = next;
        changed.add("Equipment");
      }
    });
  }
  return { ok: true };
}
__name(applyWorkspacePatch, "applyWorkspacePatch");
function detailedReport(data, result, options, metadata = []) {
  const number = options.scope === "\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629" ? null : String(options.scope).replace("\u0627\u0644\u062F\u0648\u0631\u0629 ", "");
  const matches = /* @__PURE__ */ __name((r, farm, round) => r[0] && r[farm] === options.farm && (number === null || String(r[round]) === number), "matches");
  const date = /* @__PURE__ */ __name((v) => v instanceof Date ? v.toISOString().slice(0, 10) : String(v || "").slice(0, 10), "date");
  const author = /* @__PURE__ */ __name((id) => metadata.find((m) => m.id === id)?.created_name || "\u0633\u062C\u0644 \u0633\u0627\u0628\u0642", "author");
  const rounds = data.Rounds.filter((r) => matches(r, 1, 2)), sales = data.Sales.filter((r) => matches(r, 2, 3)), mortality = data.Mortality.filter((r) => matches(r, 1, 2));
  const sum = /* @__PURE__ */ __name((rows, col) => rows.reduce((n, r) => n + (Number(r[col]) || 0), 0), "sum");
  const birdsSold = sum(sales, 4), liveKgSold = sum(sales, 5), placed = sum(rounds, 5), deaths = sum(mortality, 4);
  const metrics = { placed, deaths, mortalityRate: placed > 0 ? deaths / placed : null, birdsSold, liveKgSold, costPerBird: result.valid && birdsSold > 0 ? result.cost / birdsSold : null, costPerKg: result.valid && liveKgSold > 0 ? result.cost / liveKgSold : null };
  const entry = /* @__PURE__ */ __name((r, values) => ({ ...values, id: r[0], addedBy: author(r[0]) }), "entry");
  const expenses = data.Expenses.filter((r) => matches(r, 2, 3)).map((r) => entry(r, { date: date(r[1]), category: r[4], description: r[5] || "", quantity: r[6] ? r[6] + (/^Feed|^علف/.test(r[4]) ? " \u0643\u063A" : /Chicks|الكتاكيت/.test(r[4]) ? " \u0643\u062A\u0643\u0648\u062A" : "") : "", amount: Number(r[7]) || 0, notes: r[8] || "" }));
  const saleEntries = sales.map((r) => entry(r, { date: date(r[1]), category: "\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A", description: "", quantity: Number(r[4]) + " \u062F\u062C\u0627\u062C\u0629 \xB7 " + Number(r[5]) + " \u0643\u063A", amount: Number(r[6]) || 0, notes: r[7] || "" }));
  const deathEntries = mortality.map((r) => entry(r, { date: date(r[3]), category: "\u0627\u0644\u0646\u0641\u0648\u0642", description: "", quantity: Number(r[4]) + " \u0637\u0627\u0626\u0631", amount: null, notes: r[5] || "" }));
  const equipment = data.Equipment.filter((r) => r[0] && r[1] === options.farm).map((r) => entry(r, { date: date(r[2]), category: "\u0627\u0644\u0645\u0639\u062F\u0627\u062A", description: r[6] || r[3], quantity: "", amount: Number(r[4]) || 0, notes: r[5] || "" }));
  return { metrics, expenses, sales: saleEntries, mortality: deathEntries, equipment };
}
__name(detailedReport, "detailedReport");
function detailedSheetRows(detail, result, options) {
  const rows = [], sections = [];
  const add = /* @__PURE__ */ __name((...v) => rows.push(v), "add");
  const section = /* @__PURE__ */ __name((label) => {
    sections.push(rows.length);
    add(label);
  }, "section");
  add("\u062F\u0641\u062A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u2014 \u062A\u0642\u0631\u064A\u0631 \u0645\u0641\u0635\u0651\u0644");
  add(options.farm + " \u2022 " + options.scope + " \u2022 " + (/* @__PURE__ */ new Date()).toLocaleString("en-GB", { timeZone: "Africa/Casablanca" }));
  add("\u0646\u0633\u062E\u0629 \u0639\u0646\u062F \u0627\u0644\u0625\u0646\u0634\u0627\u0621: \u0623\u0639\u062F \u0625\u0639\u062F\u0627\u062F \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0641\u0635\u0651\u0644 \u0645\u0646 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0628\u0639\u062F \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0623\u0648 \u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631.");
  section("\u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 \u062D\u0633\u0628 \u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631");
  for (const [label, value] of [["\u0627\u0644\u0645\u062F\u0627\u062E\u064A\u0644", result.revenue], ["\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629", result.direct], ["\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0645\u062E\u062A\u0627\u0631", result.issues?.some((v) => /الكراء/.test(v)) ? "\u2014" : result.selectedRent], ["\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629", result.issues?.some((v) => /الأجور|السعر اليومي/.test(v)) ? "\u2014" : result.selectedWages], ["\u062D\u0635\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A", result.equipment], ["\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A\u0629", result.valid ? result.cost : "\u2014"], ["\u0627\u0644\u0631\u0628\u062D \u0623\u0648 \u0627\u0644\u062E\u0633\u0627\u0631\u0629", result.valid ? result.profit : "\u2014"]]) add(label, "", "", "", value ?? "\u2014");
  if (!result.valid) add("\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629: " + result.issues.join("\u061B "));
  section("\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0648\u0627\u0644\u0646\u0641\u0648\u0642 \u0648\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0648\u062D\u062F\u0629");
  const m = detail.metrics;
  for (const [label, value] of [["\u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0627\u0644\u0645\u0648\u0636\u0648\u0639\u0629", m.placed], ["\u0627\u0644\u0646\u0641\u0648\u0642 \u0627\u0644\u0645\u0633\u062C\u0644", m.deaths], ["\u0646\u0633\u0628\u0629 \u0627\u0644\u0646\u0641\u0648\u0642", m.mortalityRate === null ? "\u2014" : (m.mortalityRate * 100).toFixed(2) + "%"], ["\u0627\u0644\u062F\u062C\u0627\u062C \u0627\u0644\u0645\u0628\u0627\u0639", m.birdsSold], ["\u0627\u0644\u0648\u0632\u0646 \u0627\u0644\u062D\u064A \u0627\u0644\u0645\u0628\u0627\u0639 (\u0643\u063A)", m.liveKgSold], ["\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0644\u0643\u0644 \u0637\u0627\u0626\u0631 \u0645\u0628\u0627\u0639 (\u062F\u0631\u0647\u0645)", m.costPerBird ?? "\u2014"], ["\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0644\u0643\u0644 \u0643\u063A \u062D\u064A \u0645\u0628\u0627\u0639 (\u062F\u0631\u0647\u0645)", m.costPerKg ?? "\u2014"]]) add(label, "", "", "", value);
  add("\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0648\u062D\u062F\u0629 = \u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \xF7 \u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0628\u0627\u0639\u0629. \u0644\u0627 \u062A\u064F\u062D\u0633\u0628 \u0642\u0628\u0644 \u062A\u0648\u0641\u0631 \u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A \u0623\u0648 \u0639\u0646\u062F \u0646\u0642\u0635 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641.");
  section("\u0623\u0633\u0627\u0633 \u062D\u0633\u0627\u0628 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641");
  add("\u0627\u0644\u0643\u0631\u0627\u0621", options.includeRent ? options.rentMode === "divide" ? "\u0627\u0644\u0633\u0646\u0648\u064A \xF7 " + (options.rentDivisor || 1) : options.rentMonths ? options.rentMonths + " \u0623\u0634\u0647\u0631" : String(options.rentFrom || "") + " \u2192 " + String(options.rentThrough || "") : "\u0645\u0633\u062A\u0628\u0639\u062F");
  add("\u0627\u0644\u0623\u062C\u0648\u0631", options.includeWages ? options.wageMonths ? options.wageMonths + " \u0623\u0634\u0647\u0631 \xD7 30 \u064A\u0648\u0645\u0627\u064B \xD7 \u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u064A\u0648\u0645\u064A \u0627\u0644\u062D\u0627\u0644\u064A" : options.wageMode === "custom" ? String(options.wageFrom || "") + " \u2192 " + String(options.wageThrough || "") : "\u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0645\u0633\u062C\u0644\u0629" : "\u0645\u0633\u062A\u0628\u0639\u062F\u0629");
  add("\u0627\u0644\u0645\u0639\u062F\u0627\u062A", options.includeEquipment ? options.equipmentMode + "\u061B \u0627\u0644\u0642\u0627\u0633\u0645 " + (result.equipmentDivisor || 1) : "\u0645\u0633\u062A\u0628\u0639\u062F\u0629");
  add("\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0623\u062F\u0646\u0627\u0647 \u0644\u0644\u062A\u062A\u0628\u0639. \u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0623\u062C\u0648\u0631 \u064A\u0633\u062A\u0628\u062F\u0644 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629\u061B \u0645\u0634\u062A\u0631\u064A\u0627\u062A \u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0644\u064A\u0633\u062A \u062A\u0643\u0644\u0641\u0629 \u0625\u0636\u0627\u0641\u064A\u0629 \u0641\u0648\u0642 \u0627\u0644\u062D\u0635\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629.");
  for (const [label, entries] of [["\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0633\u062C\u0644\u0629", detail.expenses], ["\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A", detail.sales], ["\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0646\u0641\u0648\u0642", detail.mortality], ["\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0644\u0644\u0645\u0632\u0631\u0639\u0629 \u2014 \u0645\u0631\u062C\u0639 \u0644\u0644\u062D\u0635\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629", detail.equipment]]) {
    section(label);
    add("\u0627\u0644\u062A\u0627\u0631\u064A\u062E", "\u0627\u0644\u0641\u0626\u0629", "\u0627\u0644\u0648\u0635\u0641 / \u0627\u0644\u0639\u0627\u0645\u0644", "\u0627\u0644\u0643\u0645\u064A\u0629", "\u0627\u0644\u0645\u0628\u0644\u063A (\u062F\u0631\u0647\u0645)", "\u0623\u0636\u0627\u0641\u0647", "\u0645\u0644\u0627\u062D\u0638\u0627\u062A");
    if (!entries.length) add("\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0636\u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0646\u0637\u0627\u0642");
    for (const e of entries) add(e.date, e.category, e.description, e.quantity, e.amount ?? "", e.addedBy, e.notes);
  }
  return { rows, sections };
}
__name(detailedSheetRows, "detailedSheetRows");
async function writeDetailedSheet(env, detail, result, options) {
  const name = "\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0641\u0635\u0644", meta = await sheets(env, "?fields=sheets.properties");
  let p = meta.sheets.find((s) => s.properties.title === name)?.properties;
  const { rows, sections } = detailedSheetRows(detail, result, options), count = rows.length;
  if (!p) {
    const added = await sheets(env, ":batchUpdate", "POST", { requests: [{ addSheet: { properties: { title: name, rightToLeft: true, gridProperties: { rowCount: count, columnCount: 7, frozenRowCount: 3 } } } }] });
    p = added.replies[0].addSheet.properties;
  }
  const id = p.sheetId, range = { sheetId: id, startRowIndex: 0, endRowIndex: count, startColumnIndex: 0, endColumnIndex: 7 };
  const requests = [{ updateSheetProperties: { properties: { sheetId: id, rightToLeft: true, gridProperties: { hideGridlines: true } }, fields: "rightToLeft,gridProperties.hideGridlines" } }];
  if (p.gridProperties.rowCount !== count) requests.push({ updateSheetProperties: { properties: { sheetId: id, gridProperties: { rowCount: count } }, fields: "gridProperties.rowCount" } });
  requests.push(
    { unmergeCells: { range } },
    { updateCells: { range, rows: rows.map((r) => ({ values: r.map((v) => ({ userEnteredValue: typeof v === "number" ? { numberValue: v } : { stringValue: String(v ?? "") } })) })), fields: "userEnteredValue" } },
    { repeatCell: { range, cell: { userEnteredFormat: { backgroundColor: { red: 1, green: 1, blue: 1 }, textFormat: { fontFamily: "Arial", fontSize: 12 }, horizontalAlignment: "RIGHT", verticalAlignment: "MIDDLE", wrapStrategy: "WRAP" } }, fields: "userEnteredFormat" } },
    { updateDimensionProperties: { range: { sheetId: id, dimension: "ROWS", startIndex: 0, endIndex: rows.length }, properties: { pixelSize: 36 }, fields: "pixelSize" } }
  );
  [115, 165, 200, 160, 135, 150, 260].forEach((pixelSize, i) => requests.push({ updateDimensionProperties: { range: { sheetId: id, dimension: "COLUMNS", startIndex: i, endIndex: i + 1 }, properties: { pixelSize }, fields: "pixelSize" } }));
  for (let row = 0; row < rows.length; row++) {
    const r = { sheetId: id, startRowIndex: row, endRowIndex: row + 1, startColumnIndex: 0, endColumnIndex: 7 };
    if (rows[row].length === 1) {
      requests.push({ mergeCells: { range: r, mergeType: "MERGE_ALL" } });
      if (!sections.includes(row) && row !== 0) requests.push({ updateDimensionProperties: { range: { sheetId: id, dimension: "ROWS", startIndex: row, endIndex: row + 1 }, properties: { pixelSize: 48 }, fields: "pixelSize" } });
    } else if (row === 1) requests.push({ mergeCells: { range: r, mergeType: "MERGE_ALL" } });
    else if (rows[row].length === 5) requests.push({ mergeCells: { range: { ...r, endColumnIndex: 4 }, mergeType: "MERGE_ALL" } });
    else if (rows[row].length === 2) requests.push({ mergeCells: { range: { ...r, startColumnIndex: 1 }, mergeType: "MERGE_ALL" } });
    if (row === 0 || sections.includes(row)) requests.push({ repeatCell: { range: r, cell: { userEnteredFormat: { backgroundColor: { red: 0.098, green: 0.306, blue: 0.243 }, textFormat: { fontFamily: "Arial", fontSize: row === 0 ? 17 : 13, bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } } } }, fields: "userEnteredFormat.backgroundColor,userEnteredFormat.textFormat" } });
    else if (rows[row][0] === "\u0627\u0644\u062A\u0627\u0631\u064A\u062E") requests.push({ repeatCell: { range: r, cell: { userEnteredFormat: { backgroundColor: { red: 0.9, green: 0.94, blue: 0.9 }, textFormat: { fontFamily: "Arial", fontSize: 12, bold: true } } }, fields: "userEnteredFormat.backgroundColor,userEnteredFormat.textFormat" } });
  }
  requests.push({ updateBorders: { range: { sheetId: id, startRowIndex: 3, endRowIndex: rows.length, startColumnIndex: 0, endColumnIndex: 7 }, innerHorizontal: { style: "SOLID", color: { red: 0.84, green: 0.89, blue: 0.84 } } } });
  requests.push({ repeatCell: { range: { sheetId: id, startRowIndex: 4, endRowIndex: rows.length, startColumnIndex: 4, endColumnIndex: 5 }, cell: { userEnteredFormat: { numberFormat: { type: "NUMBER", pattern: "#,##0.00;[Red]-#,##0.00" } } }, fields: "userEnteredFormat.numberFormat" } });
  rows.forEach((row, i) => {
    if (["\u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0627\u0644\u0645\u0648\u0636\u0648\u0639\u0629", "\u0627\u0644\u0646\u0641\u0648\u0642 \u0627\u0644\u0645\u0633\u062C\u0644", "\u0627\u0644\u062F\u062C\u0627\u062C \u0627\u0644\u0645\u0628\u0627\u0639"].includes(row[0])) requests.push({ repeatCell: { range: { sheetId: id, startRowIndex: i, endRowIndex: i + 1, startColumnIndex: 4, endColumnIndex: 5 }, cell: { userEnteredFormat: { numberFormat: { type: "NUMBER", pattern: "0" } } }, fields: "userEnteredFormat.numberFormat" } });
  });
  await sheets(env, ":batchUpdate", "POST", { requests });
  return "https://docs.google.com/spreadsheets/d/" + env.GOOGLE_SHEET_ID + "/edit#gid=" + id;
}
__name(writeDetailedSheet, "writeDetailedSheet");
var HTML = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Broiler Tracker</title>
<style>
:root{font-family:Tahoma,Arial,sans-serif;color:#183c33;background:#f6f5ef;font-synthesis:none}*{box-sizing:border-box}body{margin:0}main{max-width:620px;margin:auto;padding:26px 18px 40px}header{display:flex;align-items:center;justify-content:space-between;gap:12px}.brand{display:flex;align-items:center;gap:12px}.mark{background:#194e3e;border-radius:15px;width:48px;height:48px;display:grid;place-items:center;color:#e8dca7;flex-shrink:0;font-size:27px}.eyebrow{font-size:11px;letter-spacing:2px;font-weight:700;color:#6a7c6d}h1{font-size:22px;line-height:1.5;margin:3px 0}p{line-height:1.7;color:#62786d}#intro{font-size:14px;margin:16px 0 12px}button,select,input,textarea{font:inherit;font-size:16px;min-height:50px;border-radius:12px;border:1px solid #d1dbd1;padding:12px;background:#fff;color:#183c33;width:100%}input,select,textarea{outline:none;transition:border-color .15s;background:#fcfdfa}input:focus,select:focus,textarea:focus{border-color:#27765d;box-shadow:0 0 0 3px #27765d16}button{cursor:pointer;font-weight:600;touch-action:manipulation}button:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #d49d32;outline-offset:3px}button:disabled{opacity:.5;cursor:default}header button{width:auto;font-size:12px;min-height:40px;border-radius:30px;padding:8px 14px;background:transparent}label{display:block;font-size:13px;font-weight:700;margin:16px 0 7px}section{background:white;border:1px solid #e0e5db;border-radius:20px;padding:20px;margin-top:16px;box-shadow:0 6px 20px #263d2905}.section-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:#e9ede3;border-radius:14px;padding:5px;margin:18px 0 0}.section-tabs button{font-size:13px;min-height:44px;background:transparent;border:0;padding:8px 4px;border-radius:10px;white-space:normal}.section-tabs button.active{background:white;box-shadow:0 2px 6px #173b3110;color:#174d41}.section-title{margin:0;font-size:18px;line-height:1.5}.section-desc{font-size:13px;margin:6px 0 14px}.types{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:14px 0 20px}.types button{font-size:14px;background:#f7f9f3;min-height:48px;text-align:start;border:1px solid #e1e7d9;padding:10px 12px}.types button.active{color:#174d41;background:#edf5e9;border-color:#92bda0;box-shadow:inset 3px 0 #27765d}.type-icon{display:inline-block;min-width:26px;color:#6d8967}.types button:last-child:nth-child(odd){grid-column:1/-1}.context-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;border-top:1px solid #eef1e8;padding-top:4px}.context-grid select{font-size:14px}.context-grid:has(#roundBox.hidden){grid-template-columns:1fr}#roundNotice{font-size:12px;line-height:1.7;background:#fcf4df;color:#806329;padding:10px 12px;border-radius:10px;margin-top:12px}.primary{background:#194e3e;color:white;margin-top:18px;border:0;min-height:54px;box-shadow:0 4px 10px #194e3e15}.primary:hover{background:#123f32}small{display:block;font-size:12px;line-height:1.8;color:#708477;margin-top:8px}#status{font-size:12px;padding:10px 12px;border:1px solid #d9e5d5;border-radius:12px;background:#eef4e8;white-space:pre-wrap;line-height:1.6;margin:12px 0;display:flex;gap:8px;align-items:center}#status:before{content:'';width:7px;height:7px;background:#649b59;flex-shrink:0;border-radius:50%}a{color:#174d41}#sync{margin-top:10px;background:#f3f6ed;font-size:14px}.hidden{display:none!important}.queue{font-size:13px;overflow-wrap:anywhere}textarea{min-height:80px}footer{margin-top:22px;font-size:13px;text-align:center}footer a{font-weight:700;text-decoration:none;display:inline-block;padding:10px}#foot{font-size:11px;margin-top:8px}#error{color:#9b2d2d;font-size:13px;line-height:1.7}#error:empty{display:none}#setup{font-size:13px;border:1px dashed #baa45d;background:#fcf4df;padding:14px;border-radius:12px;line-height:1.7}details{border-top:1px solid #edf0e6;margin-top:18px;padding-top:14px}summary{cursor:pointer;font-size:13px;color:#62786d;min-height:30px}.queue-panel{padding:14px 18px}.queue-panel details{margin:0;padding:0;border:0}.queue-panel summary{font-weight:600;color:#194e3e}.feed-shortcuts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}.feed-shortcuts button{min-height:38px;font-size:11px;padding:7px 4px;background:#f8f5e9;border-color:#e3ddc5}.feed-shortcuts button.active{border-color:#b99d54;background:#eee7cc}#category{font-weight:600}@media(max-width:360px){main{padding:18px 12px 30px}section{padding:16px}h1{font-size:19px}.mark{width:40px;height:40px}.brand{gap:8px}.context-grid{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
.section-tabs{grid-template-columns:repeat(5,minmax(0,1fr))}.section-tabs button{font-size:12px}.recent-card{border-bottom:1px solid #dbe3d5;padding:16px 0;overflow-wrap:anywhere}.recent-card strong{font-size:14px}.recent-card button{margin-top:10px;min-height:42px;width:auto;padding:8px 22px;background:#eef4e8}#editingBanner{background:#fcf2d9;border:1px solid #e2cc8f;padding:12px;border-radius:12px;font-size:13px;margin:12px 0}#editingBanner button{min-height:36px;margin-top:8px;background:white;font-size:12px}#refreshRecent{margin-bottom:8px;background:#eef4e8;font-size:13px}.toast{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,calc(100% - 24px));padding:14px 16px;border-radius:14px;font-size:15px;font-weight:600;line-height:1.6;box-shadow:0 8px 24px #0002;z-index:50;text-align:start;white-space:pre-line}.arrival-notice{display:flex;flex-direction:column;gap:10px;margin-top:12px;padding:14px;border-radius:12px;background:#fcf4df;border:1px solid #e2cc8f;color:#6b4f12;font-weight:600;line-height:1.6}.arrival-notice.hidden{display:none}.toast-ok{background:#194e3e;color:#fff}.toast-error{background:#9b2d2d;color:#fff}.toast-wait{background:#fcf4df;color:#6b4f12;border:1px solid #e2cc8f}
@media print{body{background:white}main>*{display:none!important}#reportPanel,#reportResult{display:block!important}#reportPanel>*{display:none!important}#reportResult{font-size:12px;border:0}#reportResult table{width:100%;border-collapse:collapse}#reportResult td{border:1px solid #ddd;padding:8px}}#reportResult table{width:100%;border-collapse:collapse}#reportResult td{padding:10px;border-bottom:1px solid #d7dfd0}.member-row{border-bottom:1px solid #d7dfd0;padding:12px 0}.member-row button{min-height:38px;margin:8px 0}.permission-item{display:inline-flex;align-items:center;gap:6px;margin:8px}.permission-item input{width:auto;min-height:auto}.auth-hidden{display:none!important}body.auth-screen{--auth-bg:#f6f5ef;--auth-surface:#fffefb;--auth-label:#183c33;--auth-muted:#5e7265;--auth-field:#eef2e9;--auth-line:#d1dbd1;--auth-accent:#194e3e;background:var(--auth-bg);color:var(--auth-label);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;-webkit-font-smoothing:antialiased;min-height:100dvh}
.auth-screen main{max-width:480px;padding:24px max(20px,env(safe-area-inset-right)) max(32px,env(safe-area-inset-bottom));margin:auto}
.auth-screen header{gap:16px;min-height:44px}.auth-screen header .mark,.auth-screen header .eyebrow{display:none}.auth-screen header h1{font-size:17px;letter-spacing:-.01em;color:var(--auth-label);font-weight:600}.auth-screen header button{background:rgba(255,255,255,.65);backdrop-filter:blur(16px);border:0;min-height:44px;color:var(--auth-label);padding:10px 16px}
.auth-screen #loginPanel{margin:56px 0 0;padding:36px 28px 24px;border:1px solid #e0e5db;border-radius:28px;background:var(--auth-surface);box-shadow:0 12px 48px rgba(38,61,41,.045)}
.auth-intro{text-align:center;margin-bottom:32px}.auth-wordmark{font-size:11px;letter-spacing:.24em;font-weight:600;color:var(--auth-muted)}#authTitle{font-size:34px;line-height:1.25;letter-spacing:-.02em;font-weight:650;margin:18px 0 12px;color:var(--auth-label)}#authSubtitle{font-size:16px;line-height:1.6;margin:0;color:var(--auth-muted)}
#loginPanel button{font-size:16px;line-height:1.5;font-weight:600;min-height:50px;border:0;border-radius:14px;transition:opacity .15s,transform .15s;touch-action:manipulation}#loginPanel button:active{opacity:.8;transform:scale(.99)}#loginPanel button:focus-visible{outline:3px solid var(--auth-accent);outline-offset:3px}#loginPanel button.auth-primary{background:var(--auth-accent);color:white;margin-top:0}#loginPanel button.auth-secondary{background:var(--auth-field);color:var(--auth-label);margin-top:12px}#loginPanel button.auth-link{background:transparent;color:var(--auth-accent);min-height:44px;margin-top:4px;padding:10px 4px;font-size:14px;font-weight:500}#loginPanel #authBack{color:var(--auth-muted);margin-top:12px}
#loginPanel label{font-size:14px;font-weight:500;margin:18px 2px 8px;color:var(--auth-label)}#loginPanel input{min-height:52px;border-radius:12px;border:1px solid transparent;background:var(--auth-field);color:var(--auth-label);padding:14px 16px;font:inherit;font-size:17px}#loginPanel input:focus{border-color:var(--auth-accent);box-shadow:0 0 0 3px #245b4712}#loginPanel input::placeholder{color:var(--auth-muted)}#loginPanel #authSubmit{margin-top:24px}#passwordHint{font-size:12px;color:var(--auth-muted);display:block;margin-top:8px}#loginStatus{font-size:14px;line-height:1.6;text-align:center;color:var(--auth-muted);margin:16px 0 0;white-space:pre-line}#loginStatus:empty{display:none}#verifyEmailAddress{color:var(--auth-label);text-align:center;font-size:15px;overflow-wrap:anywhere;margin:0 0 24px}
@media(max-width:400px){.auth-screen #loginPanel{padding:32px 22px 20px;margin-top:40px}.auth-screen main{padding-top:16px}#authTitle{font-size:30px}}
@media(prefers-reduced-motion:reduce){#loginPanel button{transition:none!important;transform:none!important}}\r
/* Tiznit: Apple-inspired hierarchy with the farm's cream and forest palette. */
body:not(.auth-screen){font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;-webkit-font-smoothing:antialiased;background:#f6f5ef;color:#183c33}
body:not(.auth-screen) main{max-width:760px;padding:24px max(20px,env(safe-area-inset-right)) max(40px,env(safe-area-inset-bottom))}
body:not(.auth-screen) header{position:sticky;top:max(12px,env(safe-area-inset-top));z-index:10;border-radius:24px;background:rgba(255,254,251,.82);backdrop-filter:blur(24px) saturate(150%);-webkit-backdrop-filter:blur(24px) saturate(150%);padding:12px 16px;gap:10px;box-shadow:0 4px 24px #183c3308,inset 0 0 0 1px #ffffffa0}
body:not(.auth-screen) header .brand{flex:1;min-width:0;gap:10px}body:not(.auth-screen) header .mark{width:38px;height:38px;border-radius:12px;background:#eef2e9;color:#245b47;font-size:22px}body:not(.auth-screen) header h1{font-size:19px;line-height:1.4;letter-spacing:-.01em;font-weight:650}body:not(.auth-screen) .eyebrow{font-size:9px;letter-spacing:.12em;color:#6b7c6c}body:not(.auth-screen) header button{border:0;background:transparent;min-height:44px;font-size:12px;padding:10px 8px;color:#245b47}
body:not(.auth-screen) #intro{margin:24px 4px 8px;font-size:16px;line-height:1.6;color:#5e7265}body:not(.auth-screen) #identity{color:#6b7c6c;overflow-wrap:anywhere;margin:8px 4px!important}body:not(.auth-screen) #status{border:0;background:transparent;padding:4px;font-size:13px;color:#5e7265;margin:8px 0 16px}body:not(.auth-screen) #status:before{background:#7e9b73;width:6px;height:6px}
body:not(.auth-screen) .section-tabs{display:flex;overflow-x:auto;gap:4px;padding:5px;border-radius:18px;background:#e9ede3;margin:20px 0 24px;scrollbar-width:thin;scroll-padding-inline:5px}body:not(.auth-screen) .section-tabs button{flex:1 0 auto;min-width:76px;min-height:44px;padding:10px 14px;font-size:14px;font-weight:500;border-radius:14px;color:#5e7265;white-space:nowrap}body:not(.auth-screen) .section-tabs button.active{color:#183c33;background:#fffefb;box-shadow:0 2px 6px #183c3308;font-weight:650}
body:not(.auth-screen) section{padding:28px;border:1px solid #e0e5db;background:#fffefb;border-radius:24px;margin-top:20px;box-shadow:0 6px 24px #263d2903}body:not(.auth-screen) section h2{font-size:24px;line-height:1.35;letter-spacing:-.015em;margin:0 0 8px;font-weight:650}body:not(.auth-screen) .section-desc{font-size:15px;line-height:1.65;color:#5e7265;margin:0 0 24px}
body:not(.auth-screen) .types{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 24px}body:not(.auth-screen) .types button{background:#f4f6ef;border:1px solid transparent;border-radius:14px;min-height:52px;font-size:15px;padding:12px 14px;font-weight:500;color:#5e7265;box-shadow:none}body:not(.auth-screen) .types button.active{background:#e7eee1;border-color:#a7bda4;color:#183c33;font-weight:650;box-shadow:none}body:not(.auth-screen) .type-icon{width:24px;min-width:24px;color:inherit}
body:not(.auth-screen) label{font-size:14px;font-weight:500;line-height:1.5;margin:20px 2px 8px}body:not(.auth-screen) input,body:not(.auth-screen) select,body:not(.auth-screen) textarea{border:1px solid transparent;background:#f4f6ef;border-radius:12px;color:#183c33;min-height:52px;padding:14px 16px;font-size:16px}body:not(.auth-screen) input:focus,body:not(.auth-screen) select:focus,body:not(.auth-screen) textarea:focus{border-color:#7e9b73;box-shadow:0 0 0 3px #245b4710}body:not(.auth-screen) .context-grid{border-top:0;background:#f8f9f3;border-radius:16px;padding:0 14px 14px;gap:12px;margin:0 0 8px}body:not(.auth-screen) .context-grid label{margin-top:14px}body:not(.auth-screen) .context-grid select{background:#fffefb;font-size:15px}
body:not(.auth-screen) button{transition:opacity .15s,transform .15s}body:not(.auth-screen) button:active{opacity:.8;transform:scale(.99)}body:not(.auth-screen) .primary{background:#194e3e;border:0;color:#fff;border-radius:14px;min-height:52px;margin-top:28px;box-shadow:none;font-size:17px;font-weight:600}body:not(.auth-screen) button:focus-visible,body:not(.auth-screen) summary:focus-visible{outline:3px solid #7e9b73;outline-offset:3px}body:not(.auth-screen) #feedButtons button{min-height:44px;border-radius:12px;font-size:14px;background:#f6f3e7;border:1px solid transparent;color:#6d6547}body:not(.auth-screen) #feedButtons button.active{background:#eee7cc;border-color:#c3b778;color:#514727}
body:not(.auth-screen) #setup,body:not(.auth-screen) #editingBanner{border:0;background:#f4edda;border-radius:14px;padding:16px;line-height:1.7;font-size:14px;color:#6f5c2d}body:not(.auth-screen) #roundNotice{background:#f4edda;border:0;padding:14px;font-size:13px}body:not(.auth-screen) #error,body:not(.auth-screen) #reportError{color:#a12626;font-size:14px;line-height:1.6;white-space:pre-line}
body:not(.auth-screen) summary{min-height:44px;display:flex;align-items:center;font-size:14px;color:#5e7265}body:not(.auth-screen) details{border-color:#e6ebdf;margin-top:24px;padding-top:12px}body:not(.auth-screen) .queue-panel{padding:12px 24px;box-shadow:none;background:#f0f3e9;border:0}body:not(.auth-screen) .queue-panel summary{font-weight:500}body:not(.auth-screen) #expenseBrief h2{font-size:20px}body:not(.auth-screen) #expenseNumbers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:20px 0 12px}body:not(.auth-screen) #expenseNumbers p{margin:0;padding:16px 12px;background:#f4f6ef;border-radius:14px;font-size:15px;line-height:1.8;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;color:#183c33}
body:not(.auth-screen) .recent-card{padding:20px 0;border-color:#e6ebdf}body:not(.auth-screen) .recent-card strong{display:block;font-size:17px;font-weight:600;line-height:1.5}body:not(.auth-screen) small{font-size:13px;color:#5e7265}body:not(.auth-screen) .recent-card button{min-height:44px;border-radius:12px;background:#eef2e9;font-size:14px;border:0}body:not(.auth-screen) .member-row{padding:20px 0;border-color:#e6ebdf}body:not(.auth-screen) .permission-item{min-height:44px;margin:4px 8px;gap:8px}body:not(.auth-screen) input[type=checkbox]{accent-color:#194e3e}body:not(.auth-screen) #reportResult{margin-top:28px;overflow-wrap:anywhere}body:not(.auth-screen) #reportResult table{font-size:15px;font-variant-numeric:tabular-nums}body:not(.auth-screen) #reportResult td{padding:14px 8px;border-bottom:1px solid #e6ebdf}body:not(.auth-screen) #reportResult tr:last-child{font-weight:650}body:not(.auth-screen) footer{font-size:13px;line-height:1.6;padding:8px 0}body:not(.auth-screen) footer a{min-height:44px;padding:12px;font-weight:500}
@media(min-width:680px){body:not(.auth-screen) .types{grid-template-columns:repeat(3,minmax(0,1fr))}body:not(.auth-screen) .types button:last-child:nth-child(odd){grid-column:auto}}
@media(max-width:480px){body:not(.auth-screen) main{padding-top:16px}body:not(.auth-screen) section{padding:24px 20px}body:not(.auth-screen) header{padding:10px 12px}body:not(.auth-screen) header .mark{display:none}body:not(.auth-screen) header h1{font-size:17px}body:not(.auth-screen) .section-tabs button{min-width:72px;padding-inline:12px}body:not(.auth-screen) #expenseNumbers{grid-template-columns:1fr}body:not(.auth-screen) #expenseNumbers p{padding:12px 16px}body:not(.auth-screen) section h2{font-size:22px}}
@media(prefers-reduced-motion:reduce){body:not(.auth-screen) button{transition:none!important;transform:none!important}}
@media print{body:not(.auth-screen) main{max-width:none;padding:0}body:not(.auth-screen) #reportPanel{border:0;box-shadow:none;padding:0;margin:0}body:not(.auth-screen) #reportResult{margin:0}}\r

body:not(.auth-screen) .section-tabs button{width:auto}body:not(.auth-screen) summary::after{content:'\u2304';margin-inline-start:auto;padding-inline-start:12px;font-size:18px}body:not(.auth-screen) #expenseNumbers .stat-label{display:block;font-size:13px;color:#5e7265;margin:0}body:not(.auth-screen) #expenseNumbers .stat-value{display:block;font-size:22px;font-weight:600;line-height:1.5;margin-top:4px}
\r

.report-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0 28px}.report-stats>div{background:#f1f3ed;border-radius:18px;padding:20px;min-width:0}.report-stats span{display:block;font-size:13px}.report-stats strong{display:block;font-size:clamp(18px,3vw,28px);overflow-wrap:anywhere;margin-top:8px}.loss{color:#a12626}.cost-chart-row{margin:18px 0}.cost-chart-track{height:10px;border-radius:10px;background:#e6eade;margin-top:8px;overflow:hidden}.cost-chart-track span{display:block;height:100%;background:#194e3e;border-radius:10px}.visual-report{margin:24px 0 32px}@media(max-width:520px){.report-stats{grid-template-columns:1fr}.report-stats>div{padding:16px}}

#members{display:grid;gap:12px;margin:24px 0}#members .member-row{display:flex;align-items:center;justify-content:space-between;gap:16px;border:0;border-radius:18px;background:#f1f3ed;padding:18px}#members .member-row>div{overflow-wrap:anywhere;min-width:0}#members button{width:auto;flex-shrink:0;margin:0}#memberEditor{margin:24px 0}#memberEditor>summary{font-weight:600;padding:16px;cursor:pointer}#memberForm{margin-top:20px}#permissionFields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;background:#f1f3ed;border-radius:18px;padding:12px}#permissionFields .permission-item{margin:0;min-height:44px;padding:8px}#adminPanel>details{margin-top:16px}

.expense-donut-layout{display:grid;grid-template-columns:minmax(220px,300px) 1fr;align-items:center;gap:28px;margin:24px 0}.expense-donut{width:100%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center}.donut-centre{width:68%;height:68%;border-radius:50%;background:#fffef9;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:12px;box-sizing:border-box}.donut-centre>span{font-size:13px;color:#667167}.donut-centre>strong{font-size:clamp(16px,2vw,24px);margin-top:8px;overflow-wrap:anywhere;max-width:100%}.donut-legend{display:grid;gap:6px}.donut-legend>button{display:flex;gap:10px;align-items:center;text-align:start;padding:12px;border:0;background:transparent;min-height:48px;width:100%;font-size:14px}.donut-legend>button:hover{background:#f1f3ed}.donut-legend>button>strong{margin-inline-start:auto;white-space:nowrap;font-size:13px}.category-dot{height:12px;width:12px;border-radius:50%;flex-shrink:0}.donut-legend>.excluded{opacity:.45}.donut-legend>.excluded>span:nth-child(2){text-decoration:line-through}.donut-hint{font-size:13px;color:#667167}@media(max-width:650px){.expense-donut-layout{grid-template-columns:1fr}.expense-donut{max-width:260px;margin:auto}}

.report-modes{display:flex;gap:8px;background:#e9ede4;border-radius:24px;padding:6px;margin:20px 0 12px}.report-modes button{flex:1;width:auto;border:0;background:transparent;min-height:48px}.report-modes button.active{background:#fffef9;box-shadow:0 2px 6px #194e3e10}#reportModeHint{font-size:14px;color:#667167;line-height:1.6}

body:not(.auth-screen) #reportResult th{text-align:start;font-weight:500;padding:14px 8px;border-bottom:1px solid #e6ebdf}body:not(.auth-screen) #reportResult td{text-align:end;white-space:nowrap}.report-method-note{white-space:pre-line;font-size:13px;color:#667167;line-height:1.8;background:#f4f6ef;padding:16px;border-radius:14px}.empty-state{color:#667167;font-size:14px;line-height:1.7}body:not(.auth-screen) input:disabled,body:not(.auth-screen) select:disabled{opacity:.45;cursor:not-allowed}body:not(.auth-screen) #newPerson{width:auto;padding:10px 16px;margin-top:16px;background:#eef2e9;border:0;min-height:44px}body:not(.auth-screen) header{scroll-margin-top:100px}.expense-donut-layout{direction:ltr}.donut-legend{direction:inherit}html[dir=rtl] .donut-legend{direction:rtl}.visual-report{padding:20px!important;border:0!important;background:#f9faf5!important;box-shadow:none!important}

body:not(.auth-screen) #intro{display:none}body:not(.auth-screen) header .brand{gap:0}body:not(.auth-screen) header h1{font-size:20px;margin:0;white-space:nowrap}@media(max-width:520px){body:not(.auth-screen) header{flex-wrap:wrap;gap:4px 12px;padding:14px 16px}body:not(.auth-screen) header .brand{flex-basis:100%;padding-bottom:4px}body:not(.auth-screen) header button{margin:0;padding:8px 4px;min-height:44px}body:not(.auth-screen) header h1{font-size:20px}}

body:not(.auth-screen) #accountMenu{position:relative;margin:0;padding:0;border:0;flex-shrink:0}body:not(.auth-screen) #accountMenu>summary{min-height:44px;padding:8px 12px;font-size:13px;font-weight:600;list-style:none;cursor:pointer;border-radius:14px;background:#eef2e9}#accountMenu>summary::-webkit-details-marker{display:none}body:not(.auth-screen) .account-menu-body{position:absolute;inset-inline-end:0;top:calc(100% + 10px);width:min(280px,calc(100vw - 64px));padding:18px;background:#fffefb;border:1px solid #e0e5db;border-radius:20px;box-shadow:0 12px 32px #183c331a;z-index:30}body:not(.auth-screen) #identity{margin:0 0 12px!important;padding:0 0 14px;border-bottom:1px solid #e6ebdf}#identity strong{display:block;font-size:15px}#identity small{font-size:12px;overflow-wrap:anywhere;margin-top:6px;text-align:start}body:not(.auth-screen) .account-menu-body button{display:block;text-align:start;width:100%;margin:4px 0;padding:12px;border-radius:12px;background:#f4f6ef;font-size:14px}body:not(.auth-screen) header{flex-wrap:nowrap}body:not(.auth-screen) header .brand{flex:1 1 auto;padding:0;min-width:0}body:not(.auth-screen) header h1{font-size:18px}body:not(.auth-screen) header{gap:6px;padding:12px}body:not(.auth-screen) header #language{padding:8px;font-size:12px}

body:not(.auth-screen) select{appearance:none;-webkit-appearance:none;min-width:0;max-width:100%;line-height:1.45;padding-inline-end:44px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23183c33' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 16px center!important;text-overflow:ellipsis}html[dir=rtl] body:not(.auth-screen) select{background-position:left 16px center!important}body:not(.auth-screen) select.is-empty{color:#718073}body:not(.auth-screen) .context-grid{align-items:start}#farmSetupNotice{padding:16px;margin:16px 0;border-radius:14px;background:#f4edda;color:#6f5c2d;line-height:1.7;font-size:14px}#farmSetupNotice button{width:auto;padding:10px 16px;margin-top:10px;min-height:44px;border:0;background:#fffefb}#entryPanel label,#reportForm label{overflow-wrap:anywhere}

.date-control{position:relative;min-width:0}.date-control>input[type=date]{position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;padding:0!important;opacity:0!important;pointer-events:none}.date-picker-trigger{display:flex!important;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:52px;border:1px solid transparent!important;background:#f4f6ef!important;border-radius:12px;padding:14px 16px!important;font-size:16px!important;font-weight:500}.date-picker-trigger .date-value{font-variant-numeric:tabular-nums}.date-picker-trigger.is-empty{color:#718073}.date-icon{font-size:22px;color:#5e7265}.date-picker-trigger:disabled{opacity:.45}#dateDialog{width:min(400px,calc(100vw - 24px));box-sizing:border-box;border:1px solid #e0e5db;border-radius:24px;padding:20px;background:#fffefb;color:#183c33;box-shadow:0 24px 80px #183c3333;max-height:calc(100dvh - 32px);overflow-y:auto}#dateDialog::backdrop{background:#183c334d;backdrop-filter:blur(3px)}#dateDialog button{min-height:44px;border:0;border-radius:12px;background:transparent;color:#183c33;font:inherit;cursor:pointer}#dateDialog button:focus-visible{outline:3px solid #7e9b73;outline-offset:1px}#dateDialog .calendar-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}#calendarTitle{font-size:19px;margin:0;font-weight:600}#calendarClose{width:44px;font-size:26px!important}#dateDialog .calendar-navigation{display:grid;grid-template-columns:40px 1fr 90px 40px;gap:4px;align-items:center;margin-bottom:16px}#dateDialog .calendar-navigation select{font:inherit;font-size:15px;min-width:0;min-height:44px;padding:8px;border:0;border-radius:12px;background:#eef2e9;color:#183c33}#dateDialog .calendar-weekdays,#dateDialog .calendar-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center}#dateDialog .calendar-weekdays{font-size:12px;color:#718073;margin-bottom:8px}#dateDialog .calendar-days button{width:100%;padding:0;font-size:15px}#dateDialog .calendar-days button.selected{background:#194e3e;color:white}#dateDialog .calendar-days button[aria-current=date]:not(.selected){box-shadow:inset 0 0 0 1px #7e9b73}#dateDialog .calendar-days button:disabled{opacity:.3;cursor:default}#dateDialog .calendar-footer{display:flex;justify-content:space-between;gap:12px;margin-top:16px;border-top:1px solid #e6ebdf;padding-top:12px}#dateDialog .calendar-footer button{width:auto;padding:8px 16px;background:#eef2e9}@media(max-width:360px){#dateDialog{padding:14px}#dateDialog .calendar-navigation{grid-template-columns:32px 1fr 76px 32px}}

\r

/* Lower registration area: keep the empty summary and utility links close. */
body:not(.auth-screen):not(.workspace-screen) #expenseBrief{padding:20px;margin-top:16px}
body:not(.auth-screen):not(.workspace-screen) #expenseBrief h2{margin-bottom:8px}
body:not(.auth-screen):not(.workspace-screen) #expenseBrief>label{margin-top:12px}
body:not(.auth-screen):not(.workspace-screen) #expenseNumbers:empty{display:none}
body:not(.auth-screen):not(.workspace-screen) #expenseBrief .empty-state{margin:12px 0;line-height:1.6}
body:not(.auth-screen):not(.workspace-screen) .queue-panel{margin-top:12px;padding:12px 16px;box-shadow:none}
body:not(.auth-screen):not(.workspace-screen) .queue-panel summary{min-height:44px}
body:not(.auth-screen):not(.workspace-screen) footer{margin-top:12px;padding:4px 0}
body:not(.auth-screen):not(.workspace-screen) footer a{padding:10px 12px;min-height:44px;margin:3px;border-radius:12px;background:#eef2e9;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
body:not(.auth-screen):not(.workspace-screen) #offlineHelp{margin-top:12px;padding-top:10px}\r

/* Exact whitespace correction: nested details inherited global 24px margins. */
body:not(.auth-screen):not(.workspace-screen) .queue-panel #queueDetails{margin:0;padding:0;border:0}
body:not(.auth-screen):not(.workspace-screen) footer>details{margin-top:8px;padding-top:8px}
body:not(.auth-screen):not(.workspace-screen) main{padding-bottom:max(16px,env(safe-area-inset-bottom))}\r
</style></head><body><main>
<header><div class="brand"><div><h1 id="title" lang="ar" dir="rtl"></h1></div></div><button id="language" type="button">English</button><button id="signOut" type="button" class="hidden">\u062E\u0631\u0648\u062C / Sign out</button><button id="managePeople" type="button" class="hidden">\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u0634\u062E\u0627\u0635 / Manage people</button></header><section id="loginPanel" class="hidden" aria-labelledby="authTitle">
  <div class="auth-intro"><span class="auth-wordmark">TIZNIT</span><h2 id="authTitle">\u0623\u0647\u0644\u0627\u064B \u0628\u0643</h2><p id="authSubtitle">\u0633\u062C\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0632\u0631\u0639\u062A\u0643.</p></div>
  <div id="authChoices"><button id="googleSignIn" type="button" class="auth-primary">\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0639 Google</button><button id="emailContinue" type="button" class="auth-secondary">\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0628\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A</button></div>
  <div id="authEmail" class="hidden"><form id="loginForm"><label id="loginEmailLabel" for="loginEmail">\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A</label><input id="loginEmail" type="email" autocomplete="username" inputmode="email" dir="ltr" required placeholder="name@example.com"><div id="authPassword"><label id="loginPasswordLabel" for="loginPassword">\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631</label><input id="loginPassword" type="password" autocomplete="current-password" minlength="12" required><small id="passwordHint" class="hidden">12 \u062D\u0631\u0641\u0627\u064B \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644</small></div><button id="authSubmit" class="auth-primary" type="submit">\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644</button></form><button id="resetPassword" class="auth-link" type="button">\u0646\u0633\u064A\u062A \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631\u061F</button><button id="createAccount" class="auth-link" type="button">\u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628</button></div>
  <div id="authVerify" class="hidden"><p id="verifyEmailAddress" dir="ltr"></p><button id="verificationDone" class="auth-primary" type="button">\u062A\u0645 \u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0628\u0631\u064A\u062F</button><button id="verifyAgain" class="auth-link" type="button">\u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0639\u064A\u0644</button></div>
  <button id="authBack" class="auth-link hidden" type="button">\u0631\u062C\u0648\u0639</button><p id="loginStatus" role="status" aria-live="polite"></p>
</section><p id="intro"></p>
<div id="identity" style="font-size:12px;margin:12px 0"></div><div id="status" role="status" aria-live="polite"></div><div id="setup" class="hidden"></div>
<nav id="groups" class="section-tabs" aria-label="Sections"></nav>
<section id="entryPanel"><h2 class="section-title" id="sectionTitle"></h2><p class="section-desc" id="sectionDesc"></p><div id="editingBanner" class="hidden"><strong data-t="editing"></strong><button id="cancelEdit" type="button" data-t="cancelEdit"></button></div><form id="entry"><div class="types" id="types"></div><div class="context-grid"><div><label for="farm" data-t="farm"></label><select id="farm" required></select></div><div id="roundBox"><label for="round" data-t="round"></label><select id="round"></select></div></div><div id="roundNotice" class="hidden"></div><div id="fields"></div><details><summary data-t="notes"></summary><label class="hidden" for="notes" data-t="notes"></label><textarea id="notes" maxlength="1000" aria-label="Notes / \u0645\u0644\u0627\u062D\u0638\u0627\u062A"></textarea></details><button class="primary" id="save" type="submit" data-t="save"></button></form><p id="error" role="alert"></p></section>
<section id="historyPanel" class="hidden"><h2 class="section-title" data-t="recent"></h2><p class="section-desc" data-t="recentDesc"></p><button id="refreshRecent" type="button" data-t="refreshRecent"></button><div id="recentItems" aria-live="polite"></div></section>
<section id="expenseBrief"><h2>\u0645\u0644\u062E\u0635 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 / Expense summary</h2><label for="expenseScope">\u0627\u0644\u0641\u062A\u0631\u0629 / Scope</label><select id="expenseScope"><option value="all">\u0643\u0644 \u0627\u0644\u062A\u0627\u0631\u064A\u062E / All history</option></select><div id="expenseNumbers"></div><small>\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0648\u0627\u0644\u0645\u0643\u0627\u0641\u0622\u062A \u0648\u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0627\u0644\u0645\u0633\u062C\u0644\u0629. \u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0641\u064A \u0627\u0644\u062A\u0642\u0631\u064A\u0631.</small></section><section id="adminPanel" class="hidden"><h2>\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 / User permissions</h2><p>\u0623\u0636\u0641 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0648\u062D\u062F\u062F \u0635\u0644\u0627\u062D\u064A\u0629 \u0643\u0644 \u0634\u062E\u0635. \u062D\u0633\u0627\u0628 \u0627\u0644\u0645\u062F\u064A\u0631 \u0645\u062D\u0645\u064A.</p><div id="members"></div><details id="memberEditor"><summary id="addPersonLabel">\u0625\u0636\u0627\u0641\u0629 \u0634\u062E\u0635 / Add person</summary><button id="newPerson" type="button">\u0625\u0636\u0627\u0641\u0629 \u0634\u062E\u0635 \u062C\u062F\u064A\u062F / New person</button><form id="memberForm"><label for="memberName">\u0627\u0644\u0627\u0633\u0645 / Name</label><input id="memberName" required maxlength="100"><label for="memberEmail">\u0627\u0644\u0628\u0631\u064A\u062F / Email</label><input id="memberEmail" type="email" required><div id="permissionFields"></div><label><input type="checkbox" id="memberDisabled" style="width:auto;min-height:auto"> \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 / Disable account</label><button class="primary">\u062D\u0641\u0638 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A / Save permissions</button></form></details><p id="adminStatus" role="status"></p><details><summary>\u0633\u062C\u0644 \u0627\u0644\u062A\u063A\u064A\u064A\u0631\u0627\u062A / Activity history</summary><button id="loadAudit" type="button">\u0639\u0631\u0636 \u0627\u0644\u0633\u062C\u0644 / Show history</button><div id="auditList"></div></details><details><summary>\u0627\u0644\u0645\u062D\u0630\u0648\u0641\u0627\u062A / Deleted records</summary><button id="loadTrash" type="button">\u0639\u0631\u0636 \u0627\u0644\u0645\u062D\u0630\u0648\u0641\u0627\u062A / Show deleted records</button><div id="trashList"></div></details><details id="dataSourcePanel"><summary>قاعدة البيانات / Database</summary><p id="dataSourceInfo" style="white-space:pre-line"></p><button id="loadDataSource" type="button">عرض الحالة / Show status</button><button id="useD1" type="button" class="hidden">نقل البيانات إلى قاعدة البيانات / Move data to the database</button><button id="useSheet" type="button" class="hidden">الرجوع إلى Google Sheet / Go back to Google Sheet</button><button id="retryMirror" type="button" class="hidden">إعادة النسخ إلى الجدول / Retry copying to the sheet</button></details></section><section id="reportPanel" class="hidden"><h2>\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 / Farm report</h2><div class="report-modes"><button id="reportOverview" type="button">\u0646\u0638\u0631\u0629 \u0634\u0627\u0645\u0644\u0629 / Overview</button><button id="reportCustomize" type="button">\u062A\u062E\u0635\u064A\u0635 / Customize</button></div><p id="reportModeHint"></p><form id="reportForm"><label>\u0627\u0644\u0645\u0632\u0631\u0639\u0629 / Farm<select id="reportFarm" required></select></label><label>\u0627\u0644\u0646\u0637\u0627\u0642 / Scope<select id="reportScope"><option>\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629</option></select></label><label><input id="includeRent" type="checkbox" checked style="width:auto;min-height:auto"> \u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0643\u0631\u0627\u0621 / Include rent</label><label>\u0627\u0644\u0643\u0631\u0627\u0621: \u0645\u0646 / Rent from<input id="rentFrom" type="date"></label><label>\u0627\u0644\u0643\u0631\u0627\u0621: \u0625\u0644\u0649 / Rent through<input id="rentThrough" type="date"></label><label>\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0639\u0644\u0649 / Divide rent by<select id="rentDivisor"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select></label><label><input id="includeWages" type="checkbox" checked style="width:auto;min-height:auto"> \u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0623\u062C\u0648\u0631 / Include wages</label><label>\u0627\u0644\u0623\u062C\u0648\u0631: \u0645\u0646 / Wages from<input id="wageFrom" type="date"></label><label>\u0627\u0644\u0623\u062C\u0648\u0631: \u0625\u0644\u0649 / Wages through<input id="wageThrough" type="date"></label><label><input id="includeEquipment" type="checkbox" checked style="width:auto;min-height:auto"> \u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0645\u0639\u062F\u0627\u062A / Include equipment</label><label>\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A / Equipment method<select id="equipmentMode"><option>\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 \u0639\u062F\u062F</option><option>\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B</option><option>\u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0623\u0633\u0627\u0633\u064A</option></select></label><label>\u0639\u062F\u062F \u0627\u0644\u0642\u0633\u0645\u0629 / Divisor<input id="equipmentDivisor" type="number" min="1" step="1" value="5"></label><button class="primary">\u0625\u0639\u062F\u0627\u062F \u0627\u0644\u062A\u0642\u0631\u064A\u0631 / Generate report</button></form><p id="reportError" role="alert"></p><div id="reportResult"></div><button id="printReport" class="hidden" type="button">\u0637\u0628\u0627\u0639\u0629 / Print</button></section><section class="queue-panel"><details id="queueDetails"><summary id="queueLabel"></summary><div id="queueItems" class="queue"></div><button id="sync" type="button" data-t="sync"></button><small id="queueHint"></small></details></section><footer><a id="reportSettings" target="_blank" rel="noopener" data-t="openReportSettings"></a><a id="report" target="_blank" rel="noopener" data-t="openReport"></a><a id="sheet" target="_blank" rel="noopener" data-t="openSheet"></a><details><summary data-t="help"></summary><small id="offlineHint"></small><p id="foot"></p></details></footer>
<div id="toast" class="toast hidden" role="status" aria-live="polite"></div>
</main><script>
const TEXT={en:{title:'Broiler round tracker',intro:'Quick entries at the farm. Results and charts live in Google Sheets.',farm:'Farm',round:'Round',notes:'Notes (optional)',save:'Save entry',sync:'Sync pending entries',openSheet:'Open Google Sheets \u2197',expense:'Expense',mortality:'Weekly deaths',sale:'Sale',equipment:'Equipment',start:'Start new round',close:'Close round',date:'Date',category:'Category',label:'Custom expense name',quantity:'Quantity (kg for feed)',amount:'Amount (MAD)',deaths:'Deaths this week',birds:'Birds sold',weight:'Total live weight (kg)',item:'Equipment item',chicks:'Chicks placed',choose:'Choose\u2026',loading:'Loading your farm\u2026',ready:'Ready for a new entry',queued:'Saved on this device. Pending sync.',saved:'Saved.',pending:'Pending entries',offline:'If the connection fails, entries stay on this device until synced. Keep this page open for offline use.',queueHint:'Retry blocked entries after correcting the data in Sheets. Pending entries stay on this browser; do not clear browser storage.',foot:'Rent + salaries: monthly \xD7 12 \xF7 365. Round days include start and end. Waiting costs accrue through today.',empty:'Add your farm and partners in Sheets first, then reload this page. See the setup guide.',demo:'PREVIEW \u2022 Sample farm. Entries are kept locally, not sent to Google.',closeHint:'Close only after the final birds have been sold. Check pending entries first.',fail:'Could not load Google Sheets. Cached choices remain available.',clear:'Remove',confirm:'Remove this pending entry?',nothing:'No pending entries.',required:'Please check the required fields.'},ar:{title:'\u062A\u062A\u0628\u0639 \u062F\u0648\u0631\u0627\u062A \u0627\u0644\u062F\u062C\u0627\u062C',intro:'\u062A\u0633\u062C\u064A\u0644 \u0633\u0631\u064A\u0639 \u0645\u0646 \u0627\u0644\u0645\u0632\u0631\u0639\u0629. \u0627\u0644\u0646\u062A\u0627\u0626\u062C \u0648\u0627\u0644\u0631\u0633\u0648\u0645 \u0627\u0644\u0628\u064A\u0627\u0646\u064A\u0629 \u0641\u064A Google Sheets.',farm:'\u0627\u0644\u0645\u0632\u0631\u0639\u0629',round:'\u0627\u0644\u062F\u0648\u0631\u0629',notes:'\u0645\u0644\u0627\u062D\u0638\u0627\u062A (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)',save:'\u062D\u0641\u0638 \u0627\u0644\u062A\u0633\u062C\u064A\u0644',sync:'\u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0642\u0629',openSheet:'\u0641\u062A\u062D Google Sheets \u2197',expense:'\u0645\u0635\u0631\u0648\u0641',mortality:'\u0627\u0644\u0646\u0641\u0648\u0642 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A',sale:'\u0628\u064A\u0639',equipment:'\u0645\u0639\u062F\u0627\u062A',start:'\u0628\u062F\u0621 \u062F\u0648\u0631\u0629 \u062C\u062F\u064A\u062F\u0629',close:'\u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u062F\u0648\u0631\u0629',date:'\u0627\u0644\u062A\u0627\u0631\u064A\u062E',category:'\u0627\u0644\u0641\u0626\u0629',label:'\u0627\u0633\u0645 \u0627\u0644\u0645\u0635\u0631\u0648\u0641 \u0627\u0644\u0645\u062E\u0635\u0635',quantity:'\u0627\u0644\u0643\u0645\u064A\u0629 (\u0643\u063A \u0644\u0644\u0639\u0644\u0641)',amount:'\u0627\u0644\u0645\u0628\u0644\u063A (\u062F\u0631\u0647\u0645)',deaths:'\u0639\u062F\u062F \u0627\u0644\u0646\u0627\u0641\u0642 \u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639',birds:'\u0639\u062F\u062F \u0627\u0644\u062F\u062C\u0627\u062C \u0627\u0644\u0645\u0628\u0627\u0639',weight:'\u0627\u0644\u0648\u0632\u0646 \u0627\u0644\u062D\u064A \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A (\u0643\u063A)',item:'\u0627\u0633\u0645 \u0627\u0644\u0645\u0639\u062F\u0629',chicks:'\u0639\u062F\u062F \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A',choose:'\u0627\u062E\u062A\u0631\u2026',loading:'\u062C\u0627\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629\u2026',ready:'\u062C\u0627\u0647\u0632 \u0644\u062A\u0633\u062C\u064A\u0644 \u062C\u062F\u064A\u062F',queued:'\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632. \u0641\u064A \u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629.',saved:'\u062A\u0645 \u0627\u0644\u062D\u0641\u0638.',pending:'\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0645\u0639\u0644\u0642\u0629',offline:'\u0639\u0646\u062F \u0627\u0646\u0642\u0637\u0627\u0639 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u062A\u0628\u0642\u0649 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u062D\u062A\u0649 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629. \u0623\u0628\u0642 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u0644\u0644\u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644.',queueHint:'\u0635\u062D\u062D \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u064A \u0627\u0644\u062C\u062F\u0648\u0644 \u062B\u0645 \u0623\u0639\u062F \u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629. \u0644\u0627 \u062A\u0645\u0633\u062D \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0642\u0628\u0644 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629.',foot:'\u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0623\u062C\u0648\u0631: \u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0634\u0647\u0631\u064A \xD7 12 \xF7 365. \u0627\u0644\u0645\u062F\u0629 \u062A\u0634\u0645\u0644 \u064A\u0648\u0645 \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0648\u0627\u0644\u0646\u0647\u0627\u064A\u0629. \u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u062D\u0633\u0648\u0628\u0629 \u0625\u0644\u0649 \u0627\u0644\u064A\u0648\u0645.',empty:'\u0623\u0636\u0641 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0648\u0627\u0644\u0634\u0631\u0643\u0627\u0621 \u0641\u064A \u0627\u0644\u062C\u062F\u0648\u0644 \u0623\u0648\u0644\u0627\u064B \u062B\u0645 \u0623\u0639\u062F \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0635\u0641\u062D\u0629. \u0627\u062A\u0628\u0639 \u062F\u0644\u064A\u0644 \u0627\u0644\u0625\u0639\u062F\u0627\u062F.',demo:'\u0645\u0639\u0627\u064A\u0646\u0629 \u2022 \u0645\u0632\u0631\u0639\u0629 \u062A\u062C\u0631\u064A\u0628\u064A\u0629. \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0645\u062D\u0641\u0648\u0638\u0629 \u0645\u062D\u0644\u064A\u0627\u064B \u0648\u0644\u0627 \u062A\u0631\u0633\u0644 \u0625\u0644\u0649 Google.',closeHint:'\u0623\u063A\u0644\u0642 \u0627\u0644\u062F\u0648\u0631\u0629 \u0628\u0639\u062F \u0628\u064A\u0639 \u0622\u062E\u0631 \u0627\u0644\u062F\u062C\u0627\u062C. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0642\u0629 \u0623\u0648\u0644\u0627\u064B.',fail:'\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u062C\u062F\u0648\u0644. \u064A\u0645\u0643\u0646\u0643 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629.',clear:'\u062D\u0630\u0641',confirm:'\u0647\u0644 \u062A\u0631\u064A\u062F \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u0639\u0644\u0642\u061F',nothing:'\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0645\u0639\u0644\u0642\u0629.',required:'\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.'}};
Object.assign(TEXT.en,{overhead:'Change overhead rates',annualRent:'Annual rent (MAD)',dailySalary:'Combined salaries per day (MAD)',rateHint:'Date = first day this rate applies. Add a new effective date for future changes; earlier costs keep their old rates. Enter 0 salaries before workers start. Rent is spread across the lease days.',foot:'Annual rent is spread across the lease days. Dated daily salary rates apply to round and waiting days. Both start and end dates count.'});
Object.assign(TEXT.ar,{overhead:'\u062A\u063A\u064A\u064A\u0631 \u062A\u0643\u0627\u0644\u064A\u0641 \u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0623\u062C\u0648\u0631',annualRent:'\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A (\u062F\u0631\u0647\u0645)',dailySalary:'\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 (\u062F\u0631\u0647\u0645)',rateHint:'\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0647\u0648 \u0623\u0648\u0644 \u064A\u0648\u0645 \u0644\u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u0633\u0639\u0631. \u0623\u0636\u0641 \u062A\u0627\u0631\u064A\u062E\u0627\u064B \u062C\u062F\u064A\u062F\u0627\u064B \u0639\u0646\u062F \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0623\u062C\u0648\u0631 \u0644\u0644\u062D\u0641\u0627\u0638 \u0639\u0644\u0649 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641 \u0627\u0644\u0633\u0627\u0628\u0642\u0629. \u0623\u062F\u062E\u0644 \u0635\u0641\u0631 \u0642\u0628\u0644 \u0628\u062F\u0621 \u0639\u0645\u0644 \u0627\u0644\u0639\u0645\u0627\u0644. \u0627\u0644\u0643\u0631\u0627\u0621 \u0645\u0648\u0632\u0639 \u0639\u0644\u0649 \u0623\u064A\u0627\u0645 \u0627\u0644\u0639\u0642\u062F.',foot:'\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \u0645\u0648\u0632\u0639 \u0639\u0644\u0649 \u0623\u064A\u0627\u0645 \u0627\u0644\u0639\u0642\u062F. \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u062D\u0633\u0628 \u062A\u0627\u0631\u064A\u062E \u0628\u062F\u0621 \u062A\u0637\u0628\u064A\u0642\u0647\u0627\u060C \u0648\u062A\u0634\u0645\u0644 \u0623\u064A\u0627\u0645 \u0627\u0644\u062F\u0648\u0631\u0629 \u0648\u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631. \u0627\u0644\u0645\u062F\u0629 \u062A\u0634\u0645\u0644 \u064A\u0648\u0645 \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0648\u0627\u0644\u0646\u0647\u0627\u064A\u0629.'});
const CATS=['Chicks','Feed \u2013 Starter','Feed \u2013 Grower','Feed \u2013 Finisher','Medicine','Gas','Hay bedding','Acid','Diesel','Utilities','Worker food & allowances','Worker bonus','Intermediary fee \u2013 per round','Farm trip expenses','Veterinarian','Cleaning expenses','Worker wages','Other'];
const AR=['\u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A','\u0639\u0644\u0641 \u0627\u0644\u0628\u062F\u0627\u064A\u0629','\u0639\u0644\u0641 \u0627\u0644\u0646\u0645\u0648','\u0639\u0644\u0641 \u0627\u0644\u0646\u0647\u0627\u064A\u0629','\u0627\u0644\u0623\u062F\u0648\u064A\u0629','\u0627\u0644\u063A\u0627\u0632','\u0641\u0631\u0634\u0629 \u0627\u0644\u062A\u0628\u0646','\u0627\u0644\u062D\u0645\u0636','\u0627\u0644\u062F\u064A\u0632\u0644','\u0627\u0644\u0645\u0627\u0621 \u0648\u0627\u0644\u0643\u0647\u0631\u0628\u0627\u0621','\u0637\u0639\u0627\u0645 \u0648\u062A\u0639\u0648\u064A\u0636\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644','\u0645\u0643\u0627\u0641\u0623\u0629 \u0627\u0644\u0639\u0645\u0627\u0644','\u0623\u062C\u0631\u0629 \u0627\u0644\u0648\u0633\u064A\u0637 \u0644\u0644\u062F\u0648\u0631\u0629','\u0645\u0635\u0627\u0631\u064A\u0641 \u0632\u064A\u0627\u0631\u0629 \u0627\u0644\u0645\u0632\u0631\u0639\u0629','\u0627\u0644\u0637\u0628\u064A\u0628 \u0627\u0644\u0628\u064A\u0637\u0631\u064A','\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u062A\u0646\u0638\u064A\u0641','\u0623\u062C\u0648\u0631 \u0627\u0644\u0639\u0645\u0627\u0644 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629','\u0623\u062E\u0631\u0649'];
Object.assign(TEXT.en,{overhead:'Change annual rent',workerName:'Rename worker',workerPay:'Change worker pay',worker:'Worker',dailyPay:'Daily pay for this worker (MAD)',rateHint:'Date = first day this rent applies. Annual rent is spread across the lease days. Set each worker\u2019s pay separately using Change worker pay.',payHint:'Date = first paid day at this rate. Add a new date for future pay changes; old dates keep their original rates. Use 0 to stop accruing pay. Paid daily, including waiting days.'});
Object.assign(TEXT.ar,{overhead:'\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A',workerName:'\u062A\u063A\u064A\u064A\u0631 \u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0645\u0644',workerPay:'\u062A\u063A\u064A\u064A\u0631 \u0623\u062C\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0644',worker:'\u0627\u0644\u0639\u0627\u0645\u0644',dailyPay:'\u0627\u0644\u0623\u062C\u0631\u0629 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0639\u0627\u0645\u0644 (\u062F\u0631\u0647\u0645)',rateHint:'\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0647\u0648 \u0623\u0648\u0644 \u064A\u0648\u0645 \u0644\u062A\u0637\u0628\u064A\u0642 \u0647\u0630\u0627 \u0627\u0644\u0643\u0631\u0627\u0621. \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \u0645\u0648\u0632\u0639 \u0639\u0644\u0649 \u0623\u064A\u0627\u0645 \u0627\u0644\u0639\u0642\u062F. \u062D\u062F\u062F \u0623\u062C\u0631\u0629 \u0643\u0644 \u0639\u0627\u0645\u0644 \u0628\u0634\u0643\u0644 \u0645\u0646\u0641\u0635\u0644.',payHint:'\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0647\u0648 \u0623\u0648\u0644 \u064A\u0648\u0645 \u0645\u062F\u0641\u0648\u0639 \u0628\u0647\u0630\u0627 \u0627\u0644\u0633\u0639\u0631. \u0623\u0636\u0641 \u062A\u0627\u0631\u064A\u062E\u0627\u064B \u062C\u062F\u064A\u062F\u0627\u064B \u0639\u0646\u062F \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0623\u062C\u0631\u0629 \u0644\u0644\u062D\u0641\u0627\u0638 \u0639\u0644\u0649 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641 \u0627\u0644\u0633\u0627\u0628\u0642\u0629. \u0623\u062F\u062E\u0644 \u0635\u0641\u0631 \u0644\u0625\u064A\u0642\u0627\u0641 \u0627\u062D\u062A\u0633\u0627\u0628 \u0627\u0644\u0623\u062C\u0631\u0629. \u0627\u0644\u0623\u062C\u0631\u0629 \u064A\u0648\u0645\u064A\u0629 \u0648\u062A\u0634\u0645\u0644 \u0623\u064A\u0627\u0645 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631.'});
const storage={getItem(k){try{return window.localStorage.getItem(k)}catch{return null}},setItem(k,v){try{window.localStorage.setItem(k,v)}catch{throw Error('Browser storage unavailable. Open this link directly in Chrome or Safari. / \u0627\u0641\u062A\u062D \u0627\u0644\u0631\u0627\u0628\u0637 \u0645\u0628\u0627\u0634\u0631\u0629 \u0641\u064A \u0627\u0644\u0645\u062A\u0635\u0641\u062D.')}}};
const $=id=>document.getElementById(id);let lang=storage.getItem('broiler.lang')||'ar',type='expense',busy=false,config=null;
Object.assign(TEXT.en,{workerBonus:'Worker bonus',bonusHint:'Choose the worker and round. This bonus is added to the round\u2019s direct costs. Do not also record the same bonus under Expense.'});
Object.assign(TEXT.ar,{workerBonus:'\u0645\u0643\u0627\u0641\u0623\u0629 \u0639\u0627\u0645\u0644',bonusHint:'\u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u0627\u0645\u0644 \u0648\u0627\u0644\u062F\u0648\u0631\u0629. \u062A\u0636\u0627\u0641 \u0627\u0644\u0645\u0643\u0627\u0641\u0623\u0629 \u0625\u0644\u0649 \u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u062F\u0648\u0631\u0629. \u0644\u0627 \u062A\u0633\u062C\u0644 \u0627\u0644\u0645\u0643\u0627\u0641\u0623\u0629 \u0646\u0641\u0633\u0647\u0627 \u0623\u064A\u0636\u0627\u064B \u0641\u064A \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641.'});
Object.assign(TEXT.en,{payScope:'Apply this pay change',onward:'From selected date onward',all:'All days from first paid day',payHint:'Onward changes pay from the selected date. All days replaces previous rates for this worker from their earliest paid date, including past rounds and waiting costs. For the first entry, select their first paid day. Later onward changes can set a new rate again. Corrections stay in the pay log; do not sort Worker Pay rows.'});
Object.assign(TEXT.ar,{payScope:'\u062A\u0637\u0628\u064A\u0642 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0623\u062C\u0631\u0629',onward:'\u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F \u0641\u0635\u0627\u0639\u062F\u0627\u064B',all:'\u0643\u0644 \u0627\u0644\u0623\u064A\u0627\u0645 \u0645\u0646\u0630 \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0623\u062C\u0631\u0629',payHint:'\u0627\u0644\u062E\u064A\u0627\u0631 \u0627\u0644\u0623\u0648\u0644 \u064A\u063A\u064A\u0631 \u0627\u0644\u0623\u062C\u0631\u0629 \u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F. \u062E\u064A\u0627\u0631 \u0643\u0644 \u0627\u0644\u0623\u064A\u0627\u0645 \u064A\u0635\u062D\u062D \u0623\u062C\u0631\u0629 \u0647\u0630\u0627 \u0627\u0644\u0639\u0627\u0645\u0644 \u0645\u0646\u0630 \u0623\u0648\u0644 \u062A\u0627\u0631\u064A\u062E \u0645\u062F\u0641\u0648\u0639 \u0648\u064A\u0639\u064A\u062F \u062D\u0633\u0627\u0628 \u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0648\u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631. \u0641\u064A \u0623\u0648\u0644 \u062A\u0633\u062C\u064A\u0644 \u0627\u062E\u062A\u0631 \u0623\u0648\u0644 \u064A\u0648\u0645 \u0645\u062F\u0641\u0648\u0639. \u064A\u0645\u0643\u0646 \u0625\u0636\u0627\u0641\u0629 \u062A\u063A\u064A\u064A\u0631 \u0644\u0627\u062D\u0642 \u0645\u0646 \u062A\u0627\u0631\u064A\u062E \u0622\u062E\u0631. \u062A\u0628\u0642\u0649 \u0627\u0644\u062A\u0635\u062D\u064A\u062D\u0627\u062A \u0641\u064A \u0627\u0644\u0633\u062C\u0644\u061B \u0644\u0627 \u062A\u0631\u062A\u0628 \u0635\u0641\u0648\u0641 \u062C\u062F\u0648\u0644 \u0627\u0644\u0623\u062C\u0648\u0631.'});
const demo=false;let key='tiznit.queue.pending-identity';
Object.assign(TEXT.en,{title:'\u062F\u0641\u062A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629',intro:'Your farm, one entry at a time.',entries:'Daily entries',rounds:'Rounds',settings:'Settings',entriesDesc:'Record feed, expenses, sales and weekly deaths.',roundsDesc:'Start a batch when chicks arrive. Close it after the final sale.',settingsDesc:'Manage rent, worker names and daily pay.',help:'Phone & offline help',category:'Expense category',noRound:'No round started yet. Use Rounds when the chicks arrive.',expense:'Expenses',shortStarter:'Starter feed',shortGrower:'Grower feed',shortFinisher:'Finisher feed'});
Object.assign(TEXT.ar,{title:'\u062F\u0641\u062A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629',intro:'\u0645\u0632\u0631\u0639\u062A\u0643\u060C \u062A\u0633\u062C\u064A\u0644 \u0648\u0627\u062D\u062F \u0641\u064A \u0643\u0644 \u0645\u0631\u0629.',entries:'\u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A',rounds:'\u0627\u0644\u062F\u0648\u0631\u0627\u062A',settings:'\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A',entriesDesc:'\u0633\u062C\u0644 \u0627\u0644\u0639\u0644\u0641 \u0648\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0648\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A \u0648\u0627\u0644\u0646\u0641\u0648\u0642 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A.',roundsDesc:'\u0627\u0628\u062F\u0623 \u0627\u0644\u062F\u0648\u0631\u0629 \u0639\u0646\u062F \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0648\u0623\u063A\u0644\u0642\u0647\u0627 \u0628\u0639\u062F \u0622\u062E\u0631 \u0628\u064A\u0639.',settingsDesc:'\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u0639\u0645\u0627\u0644 \u0648\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629.',help:'\u0627\u0644\u0647\u0627\u062A\u0641 \u0648\u0627\u0644\u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644',category:'\u0641\u0626\u0629 \u0627\u0644\u0645\u0635\u0631\u0648\u0641',noRound:'\u0644\u0645 \u062A\u0628\u062F\u0623 \u0623\u064A \u062F\u0648\u0631\u0629 \u0628\u0639\u062F. \u0627\u0633\u062A\u0639\u0645\u0644 \u0642\u0633\u0645 \u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0639\u0646\u062F \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A.',expense:'\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641',shortStarter:'\u0639\u0644\u0641 \u0627\u0644\u0628\u062F\u0627\u064A\u0629',shortGrower:'\u0639\u0644\u0641 \u0627\u0644\u0646\u0645\u0648',shortFinisher:'\u0639\u0644\u0641 \u0627\u0644\u0646\u0647\u0627\u064A\u0629'});
Object.assign(TEXT.en,{arrival:'Record chicks arrival',equipmentType:'Equipment type',date:'Date',start:'Start preparation round',foot:'Preparation and cleaning belong to the next round. Rent and wages accrue from its accounting start.',arrivalHint:'Record the arrival date and chicks placed. Production age starts here.',startHint:'For the first round, choose its accounting start. Later rounds begin the day after the previous round closes.',addType:'Add equipment type'});
Object.assign(TEXT.ar,{arrival:'\u062A\u0633\u062C\u064A\u0644 \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A',equipmentType:'\u0646\u0648\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A',start:'\u0628\u062F\u0621 \u062F\u0648\u0631\u0629 \u0627\u0644\u062A\u062D\u0636\u064A\u0631',foot:'\u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0648\u0627\u0644\u062A\u0646\u0638\u064A\u0641 \u062C\u0632\u0621 \u0645\u0646 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629. \u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0623\u062C\u0648\u0631 \u0645\u062D\u0633\u0648\u0628\u0627\u0646 \u0645\u0646 \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u062F\u0648\u0631\u0629.',arrivalHint:'\u0633\u062C\u0644 \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0648\u0635\u0648\u0644 \u0648\u0639\u062F\u062F \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A. \u064A\u0628\u062F\u0623 \u0639\u0645\u0631 \u0627\u0644\u062F\u062C\u0627\u062C \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u062A\u0627\u0631\u064A\u062E.',startHint:'\u0627\u062E\u062A\u0631 \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0623\u0648\u0644\u0649. \u062A\u0628\u062F\u0623 \u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u0641\u064A \u0627\u0644\u064A\u0648\u0645 \u0627\u0644\u0630\u064A \u064A\u0644\u064A \u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629.',addType:'\u0625\u0636\u0627\u0641\u0629 \u0646\u0648\u0639 \u0645\u0639\u062F\u0627\u062A'});
Object.assign(TEXT.en,{roundsDesc:'Start preparation, record chicks arrival, then close after the final sale. Closing creates the next preparation round.',noRound:'Start the first preparation round in Rounds.',settingsDesc:'Manage rent, worker names, daily pay and equipment types.',payHint:'Onward changes apply from your chosen date. All days restates this worker\u2019s pay from their first paid day. Preparation days belong to the round.'});
Object.assign(TEXT.ar,{roundsDesc:'\u0627\u0628\u062F\u0623 \u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0648\u0633\u062C\u0644 \u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A\u060C \u062B\u0645 \u0623\u063A\u0644\u0642 \u0627\u0644\u062F\u0648\u0631\u0629 \u0628\u0639\u062F \u0622\u062E\u0631 \u0628\u064A\u0639. \u062A\u0628\u062F\u0623 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B.',noRound:'\u0627\u0628\u062F\u0623 \u062F\u0648\u0631\u0629 \u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0627\u0644\u0623\u0648\u0644\u0649 \u0645\u0646 \u0642\u0633\u0645 \u0627\u0644\u062F\u0648\u0631\u0627\u062A.',settingsDesc:'\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u0639\u0645\u0627\u0644 \u0648\u0627\u0644\u0623\u062C\u0648\u0631 \u0648\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A.',payHint:'\u0627\u0644\u062A\u063A\u064A\u064A\u0631 \u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u062D\u062F\u062F \u064A\u0637\u0628\u0642 \u0641\u0635\u0627\u0639\u062F\u0627\u064B. \u0643\u0644 \u0627\u0644\u0623\u064A\u0627\u0645 \u064A\u0635\u062D\u062D \u0627\u0644\u0623\u062C\u0631\u0629 \u0645\u0646\u0630 \u0623\u0648\u0644 \u064A\u0648\u0645 \u0645\u062F\u0641\u0648\u0639. \u0623\u064A\u0627\u0645 \u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u062C\u0632\u0621 \u0645\u0646 \u0627\u0644\u062F\u0648\u0631\u0629.'});
Object.assign(TEXT.en,{admin:'Admin',reportView:'Report',openReport:'Farm report',openReportSettings:'Report options'});Object.assign(TEXT.ar,{admin:'\u0627\u0644\u0625\u062F\u0627\u0631\u0629',reportView:'\u0627\u0644\u062A\u0642\u0631\u064A\u0631'});
TEXT.en.workerStop='Stop wages';TEXT.ar.workerStop='\u0625\u064A\u0642\u0627\u0641 \u0623\u062C\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0644';TEXT.en.rentPayment='Rent payment';TEXT.ar.rentPayment='\u0623\u062F\u0627\u0621 \u0627\u0644\u0643\u0631\u0627\u0621';TEXT.en.rentPeriodFrom='Rental period: from';TEXT.en.rentPeriodThrough='Rental period: through';TEXT.ar.rentPeriodFrom='\u0641\u062A\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621: \u0645\u0646';TEXT.ar.rentPeriodThrough='\u0641\u062A\u0631\u0629 \u0627\u0644\u0643\u0631\u0627\u0621: \u0625\u0644\u0649';TEXT.ar.farmSetup='\u0625\u0639\u062F\u0627\u062F \u0627\u0644\u0645\u0632\u0631\u0639\u0629';TEXT.en.farmSetup='Farm setup';TEXT.ar.leaseStart='\u0628\u062F\u0627\u064A\u0629 \u0639\u0642\u062F \u0627\u0644\u0643\u0631\u0627\u0621';TEXT.en.leaseStart='Lease start';TEXT.ar.leaseEnd='\u0646\u0647\u0627\u064A\u0629 \u0639\u0642\u062F \u0627\u0644\u0643\u0631\u0627\u0621';TEXT.en.leaseEnd='Lease end';TEXT.ar.workerPayment='\u0623\u062C\u0631\u0629 \u0645\u062F\u0641\u0648\u0639\u0629';TEXT.en.workerPayment='Worker payment';TEXT.ar.paymentHint='\u0633\u062C\u0644 \u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0645\u062F\u0641\u0648\u0639 \u0648\u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u0627\u0645\u0644 \u0648\u0627\u0644\u062F\u0648\u0631\u0629. \u0644\u0627 \u062A\u062D\u062A\u0633\u0628 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B.';TEXT.en.paymentHint='Record the payment, worker and round. Daily wages are not automatically charged.';TEXT.ar.workerPay='\u0627\u0644\u0623\u062C\u0631\u0629 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u0644\u062A\u0642\u062F\u064A\u0631\u0627\u062A';TEXT.en.workerPay='Daily rate for estimates';TEXT.ar.payHint='\u062A\u0633\u062A\u0639\u0645\u0644 \u0647\u0630\u0647 \u0627\u0644\u0623\u062C\u0631\u0629 \u0641\u064A \u062A\u0642\u062F\u064A\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0641\u0642\u0637. \u0633\u062C\u0644 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629 \u0636\u0645\u0646 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641.';TEXT.en.payHint='This rate is only for report estimates. Record actual worker payments under Expenses.';TEXT.en.foot='Preparation and cleaning belong to the round. Record paid wages and bonuses under Expenses. Wage estimates replace recorded payments in reports.';TEXT.ar.foot='\u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u0648\u0627\u0644\u062A\u0646\u0638\u064A\u0641 \u062C\u0632\u0621 \u0645\u0646 \u0627\u0644\u062F\u0648\u0631\u0629. \u0633\u062C\u0651\u0644 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629 \u0648\u0627\u0644\u0645\u0643\u0627\u0641\u0622\u062A \u0636\u0645\u0646 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641. \u062A\u0642\u062F\u064A\u0631\u0627\u062A \u0627\u0644\u0623\u062C\u0648\u0631 \u062A\u0633\u062A\u0628\u062F\u0644 \u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0645\u0633\u062C\u0644\u0629 \u0641\u064A \u0627\u0644\u062A\u0642\u0631\u064A\u0631.';const GROUPS={entries:['workerPayment','rentPayment','expense','mortality','sale','equipment','workerBonus'],rounds:['start','arrival','close'],settings:['farmSetup','workerName','workerPay','equipmentType'],recent:[],reportView:[]};
Object.assign(TEXT.en,{recent:'Recent',recentDesc:'Recent entries by date. Open an entry to correct it.',refreshRecent:'Refresh entries',noRecent:'No entries yet. Your saved records will appear here.',edit:'Edit',editing:'Editing a saved entry',cancelEdit:'Cancel edit',saveChanges:'Save changes',editOffline:'Editing needs internet. Your changes remain in this form; retry when online.'});
Object.assign(TEXT.ar,{recent:'\u0627\u0644\u0623\u062E\u064A\u0631\u0629',recentDesc:'\u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0623\u062E\u064A\u0631\u0629 \u062D\u0633\u0628 \u0627\u0644\u062A\u0627\u0631\u064A\u062E. \u0627\u0641\u062A\u062D \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0644\u062A\u0635\u062D\u064A\u062D\u0647.',refreshRecent:'\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A',noRecent:'\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0628\u0639\u062F. \u0633\u062A\u0638\u0647\u0631 \u0647\u0646\u0627 \u0628\u0639\u062F \u0627\u0644\u062D\u0641\u0638.',edit:'\u062A\u0639\u062F\u064A\u0644',editing:'\u062A\u0639\u062F\u064A\u0644 \u062A\u0633\u062C\u064A\u0644 \u0645\u062D\u0641\u0648\u0638',cancelEdit:'\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062A\u0639\u062F\u064A\u0644',saveChanges:'\u062D\u0641\u0638 \u0627\u0644\u062A\u063A\u064A\u064A\u0631\u0627\u062A',editOffline:'\u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u064A\u062A\u0637\u0644\u0628 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A. \u062A\u0628\u0642\u0649 \u062A\u063A\u064A\u064A\u0631\u0627\u062A\u0643 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629\u061B \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0639\u0646\u062F \u0627\u0644\u0627\u062A\u0635\u0627\u0644.'});
let editing=null,recentEntries=[];
TEXT.en.openReport='Printable report \u2197';TEXT.ar.openReport='\u062A\u0642\u0631\u064A\u0631 \u0644\u0644\u0637\u0628\u0627\u0639\u0629 \u2197';TEXT.en.openReportSettings='Report options \u2197';TEXT.ar.openReportSettings='\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u2197';
const ICONS={farmSetup:'\u2699',rentPayment:'\u2302',workerStop:'\u2161',equipmentType:'\uFF0B',arrival:'\u2193',expense:'\u2197',mortality:'\u224B',sale:'\u2199',equipment:'\u25A6',workerBonus:'\u2726',start:'\uFF0B',close:'\u2713',overhead:'\u2302',workerName:'\u25CB',workerPay:'\u25F7'};
let group='entries';
function read(k,f){try{return JSON.parse(storage.getItem(k))||f}catch{return f}}
let queue=read(key,[]);const t=k=>TEXT[lang][k];
function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o}
function queueView(){ $('queueLabel').textContent=t('pending')+' \xB7 '+queue.length;if(queue.length)$('queueDetails').open=true;$('queueItems').replaceChildren();if(!queue.length)$('queueItems').textContent=t('nothing');queue.forEach(p=>{const d=document.createElement('p');d.textContent=p.farm+' / '+p.round+' \xB7 '+t(p.type)+' \xB7 '+(p.date||'')+' '+(p.rejected?'\xB7 '+p.rejected+' ':'');if(p.rejected)d.style.color='#b42318';const b=document.createElement('button');b.type='button';b.textContent=t('clear');b.style.width='auto';b.disabled=busy;b.onclick=()=>{if(confirm(t('confirm'))){queue=queue.filter(x=>x.id!==p.id);persist();}};d.append(b);$('queueItems').append(d)});$('sync').disabled=busy||!queue.length||demo;}
function persist(){storage.setItem(key,JSON.stringify(queue));queueView()}
function choices(){const f=$('farm').value,r=$('round').value;$('farm').replaceChildren(option('',t('choose')));(config?.farms||[]).forEach(x=>$('farm').append(option(x.name,x.name)));$('farm').value=f||(config?.farms.length===1?config.farms[0].name:'');rounds(r)}
function rounds(selected){$('round').replaceChildren(option('',t('choose')));const list=(config?.rounds||[]).filter(x=>x.farm===$('farm').value&&(type==='close'?!x.end:type==='arrival'?!x.end:true));list.forEach(x=>$('round').append(option(x.number,String(x.number)+(x.end?' \u2713':''))));$('round').value=selected||(list.filter(x=>!x.end).length===1?list.find(x=>!x.end).number:'');$('roundNotice').textContent=t('noRound');$('roundNotice').classList.toggle('hidden',!$('farm').value||list.length>0||['start','equipment','overhead','workerName','workerPay','rentPayment','farmSetup','equipmentType'].includes(type));arrivalState();}
function arrivalState(){const box=$('arrivalNotice');if(!box){$('save').classList.remove('hidden');return}const cur=(config?.rounds||[]).find(x=>x.farm===$('farm').value&&String(x.number)===String($('round').value));const done=type==='arrival'&&!editing&&cur&&cur.arrival;box.classList.toggle('hidden',!done);$('save').classList.toggle('hidden',!!done);if(!done)return;const when=String(cur.arrival).split('-').reverse().join('/'),n=Number(cur.chicks).toLocaleString('en-US');box.querySelector('span').textContent=lang==='ar'?'تم تسجيل وصول الكتاكيت للدورة '+cur.number+': '+n+' كتكوت يوم '+when+'. لتغيير العدد أو التاريخ اضغط تعديل.':'Round '+cur.number+' already has its chicks: '+n+' on '+when+'. To change the number or date, press Edit.'}
async function editArrival(){const farm=$('farm').value,round=String($('round').value);try{const e=(await rpc('getRecent')).find(x=>x.type==='arrival'&&x.farm===farm&&String(x.round)===round);if(e)editRecent(e);else $('error').textContent=t('noRecent')}catch(err){$('error').textContent=String(err.message||err)}}
function field(id,kind,required=true){const l=document.createElement('label');l.htmlFor=id;l.textContent=t(id);const i=document.createElement('input');i.id=id;i.type=kind;i.required=required;if(kind==='number'){i.min=['birds','chicks'].includes(id)?'1':id==='weight'?'0.001':'0';i.step=['birds','chicks','deaths'].includes(id)?'1':id==='weight'?'0.001':'0.01'}if(kind==='date'){const now=new Date();i.value=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)}$('fields').append(l,i);}
function workerChoices(selected){if(!$('worker'))return;$('worker').replaceChildren(option('',t('choose')));(config?.workers||[]).filter(w=>w.farm===$('farm').value).forEach(w=>$('worker').append(option(w.id,w.name)));$('worker').value=selected||'';}
function fields(){const values={};$('fields').querySelectorAll('input,select').forEach(e=>values[e.id]=e.value);$('fields').replaceChildren();if(!['workerName','farmSetup','equipmentType'].includes(type))field('date','date');
 if(type==='expense'){const l=document.createElement('label');l.htmlFor='category';l.textContent=t('category');const s=document.createElement('select');s.id='category';s.required=true;s.append(option('',t('choose')));['Chicks','Feed',...(config?.categories||CATS).filter(c=>c!=='Chicks'&&!c.startsWith('Feed'))].forEach(c=>s.append(option(c,c==='Feed'?(lang==='ar'?'\u0627\u0644\u0639\u0644\u0641':'Feed'):(lang==='ar'?AR[CATS.indexOf(c)]:c))));$('fields').prepend(l,s);const shortcuts=document.createElement('div');shortcuts.className='feed-shortcuts';shortcuts.id='feedButtons';const stageInput=document.createElement('input');stageInput.type='hidden';stageInput.id='feedStage';stageInput.value='Feed \u2013 Starter';shortcuts.append(stageInput);['Starter','Grower'].forEach(stage=>{const b=document.createElement('button');b.type='button';b.textContent=t('short'+stage);b.dataset.category='Feed \u2013 '+stage;b.onclick=()=>{s.value='Feed';$('feedStage').value=b.dataset.category;categoryState()};shortcuts.append(b)});s.after(shortcuts);field('label','text',false);field('quantity','number',false);field('amount','number');const wl=document.createElement('label');wl.htmlFor='worker';wl.textContent=t('worker');const ws=document.createElement('select');ws.id='worker';$('fields').append(wl,ws);workerChoices();s.onchange=()=>{$('quantity').value='';categoryState()};}
 if(type==='mortality')field('deaths','number');if(type==='sale'){field('birds','number');field('weight','number');field('amount','number')}if(type==='equipment'){const l=document.createElement('label');l.textContent=t('equipmentType');l.htmlFor='equipmentType';const i=document.createElement('select');i.id='equipmentType';i.required=true;i.append(option('',t('choose')));[...new Set(config?.equipmentTypes||[])].forEach(v=>i.append(option(v,v)));const addButton=document.createElement('button');addButton.type='button';addButton.textContent='\uFF0B '+t('addType');addButton.onclick=()=>{let box=$('newEquipmentTypeBox');if(!box){box=document.createElement('div');box.id='newEquipmentTypeBox';const name=document.createElement('input');name.id='newEquipmentTypeName';name.setAttribute('aria-label',lang==='ar'?'\u0627\u0633\u0645 \u0627\u0644\u0646\u0648\u0639 \u0627\u0644\u062C\u062F\u064A\u062F':'New type name');name.placeholder=lang==='ar'?'\u0627\u0633\u0645 \u0627\u0644\u0646\u0648\u0639 \u0627\u0644\u062C\u062F\u064A\u062F':'New type name';name.maxLength=100;const save=document.createElement('button');save.type='button';save.textContent=lang==='ar'?'\u062D\u0641\u0638 \u0627\u0644\u0646\u0648\u0639':'Save type';const status=document.createElement('small');status.setAttribute('role','status');save.onclick=async()=>{const value=name.value.trim();if(!value){name.focus();return}save.disabled=true;try{await rpc('saveEntry',{requestId:crypto.randomUUID(),id:crypto.randomUUID(),type:'equipmentType',farm:$('farm').value,equipmentType:value});const known=(config.equipmentTypes||[]).includes(value);config.equipmentTypes=[...new Set([...(config.equipmentTypes||[]),value])];if(!known)i.append(option(value,value));i.value=value;box.remove();toast(savedText([{type:'equipmentType'}])+': '+value,'ok');}catch(e){status.textContent=e.message}finally{save.disabled=false}};box.append(name,save,status);addButton.after(box)}box.querySelector('input').focus()};$('fields').append(l,i,addButton);field('amount','number')}if(type==='equipmentType')field('equipmentType','text');if(type==='arrival'){field('chicks','number');const hint=document.createElement('small');hint.textContent=t('arrivalHint');const box=document.createElement('div');box.id='arrivalNotice';box.className='arrival-notice hidden';box.setAttribute('role','status');const msg=document.createElement('span');const eb=document.createElement('button');eb.type='button';eb.id='editArrival';eb.textContent=t('edit');eb.onclick=editArrival;box.append(msg,eb);$('fields').append(hint,box);arrivalState()}if(type==='start'){const hint=document.createElement('small');hint.textContent=t('startHint');$('fields').append(hint)}
 if(type==='close'){const p=document.createElement('small');p.textContent=t('closeHint');$('fields').append(p)}
 if(type==='overhead'){field('annualRent','number');const p=document.createElement('small');p.textContent=t('rateHint');$('fields').append(p)}
 if(type==='farmSetup'){field('leaseStart','date');field('leaseEnd','date');field('annualRent','number');const f=config?.farms?.find(f=>f.name===$('farm').value);$('leaseStart').value=f?.leaseStart||'';$('leaseEnd').value=f?.leaseEnd||'';$('annualRent').value=f?.annualRent??'';}if(type==='rentPayment'){field('amount','number');field('rentPeriodFrom','date');field('rentPeriodThrough','date');}if(['workerName','workerPay','workerBonus','workerStop','workerPayment'].includes(type)){const l=document.createElement('label');l.htmlFor='worker';l.textContent=t('worker');const s=document.createElement('select');s.id='worker';s.required=true;$('fields').append(l,s);workerChoices(values.worker);if(type==='workerName')field('workerName','text');else if(type==='workerStop'){const label=document.querySelector('label[for="date"]');label.textContent=lang==='ar'?'\u0622\u062E\u0631 \u064A\u0648\u0645 \u0645\u062F\u0641\u0648\u0639':'Last paid day';const hint=document.createElement('small');hint.textContent=lang==='ar'?'\u062A\u062A\u0648\u0642\u0641 \u0627\u0644\u0623\u062C\u0631\u0629 \u0627\u0628\u062A\u062F\u0627\u0621 \u0645\u0646 \u0627\u0644\u064A\u0648\u0645 \u0627\u0644\u062A\u0627\u0644\u064A. \u062A\u0628\u0642\u0649 \u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0645\u062D\u0641\u0648\u0638\u0629. \u064A\u0645\u0643\u0646 \u0627\u0633\u062A\u0626\u0646\u0627\u0641\u0647\u0627 \u0628\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0623\u062C\u0631\u0629 \u0645\u0646 \u062A\u0627\u0631\u064A\u062E \u0644\u0627\u062D\u0642.':'Pay stops the following day. Earlier wages stay unchanged. Resume with a later pay change.';$('fields').append(hint)}else{field(['workerBonus','workerPayment'].includes(type)?'amount':'dailyPay','number');const p=document.createElement('small');p.textContent=t(type==='workerPayment'?'paymentHint':type==='workerBonus'?'bonusHint':'payHint');$('fields').append(p)}}
 Object.keys(values).forEach(k=>{if($(k))$(k).value=values[k]});if(type==='expense')categoryState();const farmOnly=['start','equipment','overhead','workerName','workerPay','rentPayment','farmSetup','equipmentType'].includes(type);$('roundBox').classList.toggle('hidden',farmOnly);$('round').required=!farmOnly;}
function categoryState(){const wages=['Worker wages','Worker bonus'].includes($('category').value);if($('worker')){$('worker').required=wages;$('worker').disabled=!wages;$('worker').classList.toggle('hidden',!wages);document.querySelector('label[for="worker"]').classList.toggle('hidden',!wages);}const other=$('category').value==='Other',feed=$('category').value.startsWith('Feed');$('label').required=other;$('label').classList.toggle('hidden',!other);document.querySelector('label[for="label"]').classList.toggle('hidden',!other);$('feedButtons').classList.toggle('hidden',!feed);const chicks=$('category').value==='Chicks',q=$('quantity'),ql=document.querySelector('label[for="quantity"]');q.required=feed||chicks;q.disabled=!(feed||chicks);q.classList.toggle('hidden',q.disabled);ql.classList.toggle('hidden',q.disabled);ql.textContent=chicks?(lang==='ar'?'\u0639\u062F\u062F \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A':'Number of chicks'):(lang==='ar'?'\u0643\u0645\u064A\u0629 \u0627\u0644\u0639\u0644\u0641 (\u0643\u063A)':'Feed quantity (kg)');q.min=chicks?'1':'0.001';q.step=chicks?'1':'0.001';document.querySelectorAll('#feedButtons button').forEach(b=>{b.classList.toggle('active',b.dataset.category===$('feedStage').value);b.setAttribute('aria-pressed',b.dataset.category===$('feedStage').value)})}
function render(){document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';$('language').textContent=lang==='ar'?'English':'\u0627\u0644\u0639\u0631\u0628\u064A\u0629';['title','intro','offlineHint','queueHint','foot'].forEach(id=>$(id).textContent=t(id==='offlineHint'?'offline':id));document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));$('groups').replaceChildren();Object.keys(GROUPS).filter(k=>k!=='admin').forEach(k=>{const b=document.createElement('button');b.type='button';b.textContent=t(k);b.classList.toggle('active',group===k);b.setAttribute('aria-pressed',group===k);b.onclick=()=>{group=k;type=GROUPS[k].find(t=>t!=='workerPayment'&&(t!=='farmSetup'||config?.user?.admin));$('fields').replaceChildren();render()};$('groups').append(b)});$('sectionTitle').textContent=t(group);$('sectionDesc').textContent=t(group+'Desc');$('types').replaceChildren();GROUPS[group].filter(k=>k!=='workerBonus'&&k!=='workerPayment'&&(k!=='farmSetup'||config?.user?.admin)).forEach(k=>{const b=document.createElement('button');b.type='button';const icon=document.createElement('span');icon.className='type-icon';icon.setAttribute('aria-hidden','true');icon.textContent=ICONS[k];b.append(icon,document.createTextNode(t(k)));b.classList.toggle('active',type===k);b.setAttribute('aria-pressed',type===k);b.onclick=()=>{type=k;$('fields').replaceChildren();render()};$('types').append(b)});choices();fields();queueView();$('status').textContent=config&&!config.connected?(lang==='ar'?'\u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0642\u064A\u062F \u0627\u0644\u0625\u0639\u062F\u0627\u062F':'Database connection pending'):demo?t('demo'):config?t('ready'):t('loading');$('setup').classList.toggle('hidden',!!config?.farms.length);$('setup').textContent=config&&!config.connected?(lang==='ar'?'\u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062C\u062F\u0648\u0644 Google \u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u0628\u0639\u062F':'Google Sheet connection pending'):t('empty');}
async function rpc(method,arg){if(['removeEntry','restoreEntry'].includes(method))arg={...arg,requestId:crypto.randomUUID()};const routes={getConfig:'config',getRecent:'recent',saveEntry:'save',getMembers:'members',saveMember:'member',getAudit:'audit',removeEntry:'remove',getTrash:'trash',restoreEntry:'restore',getReport:'report',getRecords:'records',getPartnerSettings:'partner-settings',savePartnerSettings:'partners',getWorkspace:'workspace',saveWorkspace:'workspace-save',getDataSource:'data-source',setDataSource:'data-source'};const response=await fetch('/api/'+routes[method],{method:arg===undefined?'GET':'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',...(window.trackerAuth?.currentUser?{Authorization:'Bearer '+await window.trackerAuth.currentUser.getIdToken()}:{})},body:arg===undefined?undefined:JSON.stringify(arg)});const value=await response.json();if(!response.ok)throw Object.assign(Error(value.error||'Request failed'),{status:response.status});return value;}
async function loadRecent(){const list=$('recentItems');list.textContent=t('loading');try{recentEntries=demo?[]:await rpc('getRecent');list.replaceChildren();if(!recentEntries.length)list.textContent=t('noRecent');recentEntries.forEach(p=>{const card=document.createElement('div');card.className='recent-card';const title=document.createElement('strong');title.textContent=t(p.type)+(p.category?' \xB7 '+(lang==='ar'?AR[CATS.indexOf(p.category)]:p.category):(p.equipmentType||p.item)?' \xB7 '+(p.equipmentType||p.item):'');const meta=document.createElement('small');const worker=config?.workers?.find(w=>w.id===p.worker);meta.textContent=[p.farm,p.date,p.round?t('round')+' '+p.round:'',worker?.name,p.amount!==undefined?p.amount+' MAD':'',p.chicks!==undefined?Number(p.chicks).toLocaleString('en-US')+(lang==='ar'?' كتكوت':' chicks'):''].filter(Boolean).join(' \xB7 ');const by=document.createElement('small');by.textContent=(lang==='ar'?'\u0623\u0636\u0627\u0641\u0647: ':'Added by: ')+p.createdByName+(p.updatedByName?' \xB7 '+(lang==='ar'?'\u0639\u062F\u0644\u0647: ':'Edited by: ')+p.updatedByName:'');card.append(title,meta,by);if(config?.permissions?.edit&&!['start','close'].includes(p.type)){const b=document.createElement('button');b.type='button';b.textContent=t('edit');b.onclick=()=>editRecent(p);card.append(b)}if(config?.permissions?.remove&&['expense','sale','mortality','equipment','workerBonus','workerPayment'].includes(p.type)){const remove=document.createElement('button');remove.type='button';remove.textContent=lang==='ar'?'\u062D\u0630\u0641':'Remove';remove.onclick=async()=>{if(!confirm(lang==='ar'?'\u0646\u0642\u0644 \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0625\u0644\u0649 \u0627\u0644\u0645\u062D\u0630\u0648\u0641\u0627\u062A\u061F':'Move this record to deleted records?'))return;try{await rpc('removeEntry',{id:p.id,type:p.type,expectedRevision:p.expectedRevision});await loadRecent()}catch(e){$('error').textContent=e.message}};card.append(remove)}list.append(card)})}catch(e){list.textContent=String(e.message||e)}}
function editRecent(p){editing={...p};group=Object.keys(GROUPS).find(k=>GROUPS[k].includes(p.type));type=p.type;$('fields').replaceChildren();render();$('farm').value=p.farm;rounds(String(p.round||''));workerChoices(p.worker);Object.keys(p).forEach(k=>{if($(k)&&['INPUT','SELECT','TEXTAREA'].includes($(k).tagName))$(k).value=p[k]??''});if(type==='equipment'&&p.equipmentType&&$('equipmentType').value!==p.equipmentType){$('equipmentType').append(option(p.equipmentType,p.equipmentType));$('equipmentType').value=p.equipmentType}if(type==='expense'&&p.category==='Worker bonus')$('category').append(option('Worker bonus',lang==='ar'?'\u0645\u0643\u0627\u0641\u0623\u0629 \u0627\u0644\u0639\u0645\u0627\u0644 (\u0633\u062C\u0644 \u0633\u0627\u0628\u0642)':'Worker bonus (legacy record)'));if(type==='expense'&&p.category?.startsWith('Feed')){$('category').value='Feed';$('feedStage').value=p.category;}if(type==='expense')categoryState();$('notes').closest('details').open=!!p.notes;$('status').textContent=t('editing');$('entryPanel').scrollIntoView({block:'start',behavior:'smooth'});}
function editingUI(){ $('entryPanel').classList.toggle('hidden',group==='recent');$('historyPanel').classList.toggle('hidden',group!=='recent');$('editingBanner').classList.toggle('hidden',!editing);$('save').textContent=t(editing?'saveChanges':'save');$('farm').disabled=!!editing;}
const baseRender=render;render=function(){if(editing&&type!==editing.type)editing=null;baseRender();editingUI();if(group==='recent')loadRecent();$('entryPanel').classList.toggle('hidden',['recent','admin','reportView'].includes(group));$('adminPanel').classList.toggle('hidden',group!=='admin');$('reportPanel').classList.toggle('hidden',group!=='reportView');if(group==='admin')loadMembers();if(group==='reportView')reportChoices();renderExpenseBrief();$('save').disabled=busy||!config?.connected||!(editing?config?.permissions?.edit:config?.permissions?.add);$('identity').textContent=config?.user?config.user.name+' \xB7 '+config.user.email:''};
$('refreshRecent').onclick=loadRecent;$('cancelEdit').onclick=()=>{editing=null;$('notes').value='';$('fields').replaceChildren();group='recent';render();loadRecent()};
async function load(){try{config=demo?{farms:[{name:'Demo farm / \u0645\u0632\u0631\u0639\u0629 \u062A\u062C\u0631\u064A\u0628\u064A\u0629'}],rounds:[{farm:'Demo farm / \u0645\u0632\u0631\u0639\u0629 \u062A\u062C\u0631\u064A\u0628\u064A\u0629',number:1,start:'2026-10-01',end:''}],categories:CATS,sheetUrl:'#'}:await rpc('getConfig');if(config.user){const nextKey='tiznit.queue.'+config.user.email;if(key!==nextKey){key=nextKey;queue=read(key,[]);}}if(config.user?.admin)GROUPS.admin=[];else delete GROUPS.admin;if(!config.connected)$('setup').textContent='\u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062C\u062F\u0648\u0644 Google \u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u0628\u0639\u062F / Google Sheet connection pending';$('sheet').href=config.sheetUrl;$('report').href='#report';$('reportSettings').href='#report';$('sheet').classList.toggle('hidden',!config.user?.admin||!config.sheetUrl);render();if(!config.connected){$('setup').classList.remove('hidden');$('setup').textContent='\u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062C\u062F\u0648\u0644 Google \u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u0628\u0639\u062F / Google Sheet connection pending';}}catch(e){$('status').textContent=t('fail');}}
function entryLabel(p){const parts=[TEXT[lang][p.type]||p.type];if(p.amount)parts.push(Number(p.amount).toLocaleString('en-US')+(lang==='ar'?' درهم':' MAD'));if(p.chicks)parts.push(Number(p.chicks).toLocaleString('en-US')+(lang==='ar'?' كتكوت':' chicks'));if(p.date)parts.push(String(p.date).split('-').reverse().join('/'));return parts.join(' \xB7 ')}
function savedText(list){return '✓ '+(lang==='ar'?'تم الحفظ: ':'Saved: ')+(list.length===1?entryLabel(list[0]):list.length+(lang==='ar'?' تسجيلات':' entries'))}
function notSavedText(p,why){return '✕ '+(lang==='ar'?'لم يتم الحفظ: ':'Not saved: ')+entryLabel(p)+' — '+why}
function queuedText(){return lang==='ar'?'محفوظ في الهاتف، سيُرسل عند عودة الاتصال':'Saved on this phone; it will be sent when you are back online'}
let toastTimer;function toast(text,kind){const el=$('toast');el.textContent=text;el.className='toast toast-'+kind;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hidden'),kind==='error'?9000:4500)}
async function sync(ev){if(busy||demo)return;busy=true;$('save').disabled=true;if(ev&&ev.type==='click'){queue.forEach(p=>delete p.rejected);persist()}queueView();let failed=false;const done=[],bad=[];try{for(const p of queue.slice()){if(p.rejected)continue;try{await rpc('saveEntry',p);queue=queue.filter(x=>x!==p);persist();done.push(p);}catch(err){if(err.status!==400&&err.status!==403)throw err;p.rejected=String(err.message||err);persist();failed=true;$('error').textContent=p.rejected;bad.push(notSavedText(p,p.rejected));}}await load();if(!failed)$('status').textContent=t('saved');if(bad.length)toast((done.length?[savedText(done)]:[]).concat(bad).join('\\n'),'error');else if(done.length)toast(savedText(done),'ok');}catch(e){failed=true;$('error').textContent=String(e.message||e);$('status').textContent=t('queued');if(queue.some(p=>!p.rejected))toast(queuedText(),'wait');}finally{busy=false;$('save').disabled=!config?.connected||!(editing?config?.permissions?.edit:config?.permissions?.add);queueView();}return !failed;}
$('entry').onsubmit=async e=>{e.preventDefault();if(busy)return;const p={requestId:crypto.randomUUID(),id:editing?editing.id:crypto.randomUUID(),type,farm:$('farm').value,round:$('round').value,notes:$('notes').value};$('fields').querySelectorAll('input,select').forEach(i=>{if(!i.disabled)p[i.id]=i.value});if(type==='expense'&&!['Chicks','Feed'].includes(p.category))p.quantity='';if(type==='workerStop'){const next=new Date(p.date+'T00:00:00Z');next.setUTCDate(next.getUTCDate()+1);p.date=next.toISOString().slice(0,10);p.type='workerPay';p.dailyPay=0;p.payScope='onward';p.notes=(lang==='ar'?'\u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0623\u062C\u0631\u0629 \u0628\u0639\u062F \u0622\u062E\u0631 \u064A\u0648\u0645 \u0645\u062F\u0641\u0648\u0639':'Wages stopped after last paid day')+(p.notes?' \xB7 '+p.notes:'');}if(type==='expense'&&p.category==='Feed')p.category=p.feedStage;if(editing){if(!navigator.onLine||demo){$('error').textContent=t('editOffline');return}p.edit=true;p.expectedRevision=editing.expectedRevision;busy=true;$('save').disabled=true;try{await rpc('saveEntry',p);editing=null;$('notes').value='';$('fields').replaceChildren();await load();$('status').textContent=t('saved');toast(savedText([p]),'ok')}catch(e){$('error').textContent=String(e.message||e);toast(notSavedText(p,String(e.message||e)),'error')}finally{busy=false;$('save').disabled=!config?.connected||!(editing?config?.permissions?.edit:config?.permissions?.add)}return}queue.push(p);try{persist()}catch(e){queue.pop();$('error').textContent=String(e);return} $('notes').value='';$('error').textContent='';$('status').textContent=t('queued');if(navigator.onLine&&!demo)await sync();else toast(queuedText(),'wait');};
$('language').onclick=()=>{lang=lang==='ar'?'en':'ar';try{storage.setItem('broiler.lang',lang)}catch{};render()};$('farm').onchange=()=>{rounds();workerChoices()};$('round').addEventListener('change',arrivalState);$('sync').onclick=sync;window.addEventListener('online',sync);config=null;render();
const permissionLabels={view:'\u0627\u0644\u0645\u0634\u0627\u0647\u062F\u0629 / View',add:'\u0627\u0644\u0625\u0636\u0627\u0641\u0629 / Add',edit:'\u0627\u0644\u062A\u0639\u062F\u064A\u0644 / Edit',remove:'\u0627\u0644\u062D\u0630\u0641 / Remove'};
Object.keys(permissionLabels).forEach(key=>{const label=document.createElement('label');label.className='permission-item';const input=document.createElement('input');input.id='permission-'+key;input.type='checkbox';input.checked=key!=='remove';label.append(input,document.createTextNode(permissionLabels[key]));$('permissionFields').append(label)});
let memberRows=[];
async function loadMembers(){try{memberRows=await rpc('getMembers');$('members').replaceChildren();if(!memberRows.length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent=lang==='ar'?'\u0644\u0645 \u062A\u062A\u0645 \u0625\u0636\u0627\u0641\u0629 \u0623\u0634\u062E\u0627\u0635 \u0628\u0639\u062F. \u0627\u0641\u062A\u062D \u0625\u0636\u0627\u0641\u0629 \u0634\u062E\u0635 \u0644\u0644\u0628\u062F\u0621.':'No people added yet. Open Add person to get started.';$('members').append(empty)}memberRows.forEach(member=>{const row=document.createElement('div');row.className='member-row';const text=document.createElement('div');text.textContent=member.name+' \xB7 '+member.email+(member.disabled?' \xB7 \u0645\u0648\u0642\u0648\u0641':'');const button=document.createElement('button');button.textContent=lang==='ar'?'\u062A\u0639\u062F\u064A\u0644':'Edit';button.type='button';button.onclick=()=>{$('memberEditor').open=true;$('memberEmail').readOnly=true;$('memberName').value=member.name;$('memberEmail').value=member.email;$('memberDisabled').checked=member.disabled;Object.keys(permissionLabels).forEach(k=>$('permission-'+k).checked=!!member.permissions[k])};row.append(text,button);$('members').append(row)})}catch(e){$('adminStatus').textContent=e.message}}
$('memberForm').onsubmit=async event=>{event.preventDefault();const body={email:$('memberEmail').value,name:$('memberName').value,disabled:$('memberDisabled').checked,permissions:Object.fromEntries(Object.keys(permissionLabels).map(k=>[k,$('permission-'+k).checked]))};try{await rpc('saveMember',body);$('adminStatus').textContent='\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A / Permissions saved';await loadMembers()}catch(e){$('adminStatus').textContent=e.message}};
$('loadAudit').onclick=async()=>{try{const rows=await rpc('getAudit');$('auditList').replaceChildren();rows.forEach(r=>{const div=document.createElement('p');div.textContent=[r.at,r.actor_name,r.operation,r.record_id].join(' \xB7 ');$('auditList').append(div)})}catch(e){$('adminStatus').textContent=e.message}};
$('loadTrash').onclick=async()=>{try{const rows=await rpc('getTrash');$('trashList').replaceChildren();rows.forEach(r=>{const div=document.createElement('p');div.textContent=r.table_name+' \xB7 '+r.deleted_at;const button=document.createElement('button');button.textContent='\u0627\u0633\u062A\u0639\u0627\u062F\u0629 / Restore';button.onclick=async()=>{try{await rpc('restoreEntry',{id:r.id});$('loadTrash').click()}catch(e){$('adminStatus').textContent=e.message}};div.append(button);$('trashList').append(div)})}catch(e){$('adminStatus').textContent=e.message}};
function showDataSource(s){const d1=s.source==='d1';const lines=[d1?'البيانات محفوظة في قاعدة البيانات، وGoogle Sheet نسخة للعرض / Data is kept in the database; the Google Sheet is a copy':'البيانات محفوظة في Google Sheet / Data is kept in the Google Sheet'];if(d1)lines.push('في انتظار النسخ إلى الجدول / Waiting to copy to the sheet: '+s.pending+(s.failed?' \xB7 فشل / failed: '+s.failed:''));if(s.lastError&&(s.pending||s.failed))lines.push('آخر خطأ / Last error: '+s.lastError);if(s.importedAt)lines.push('تاريخ النقل / Moved on: '+s.importedAt.slice(0,16).replace('T',' '));$('dataSourceInfo').textContent=lines.join('\\n');$('useD1').classList.toggle('hidden',d1);$('useSheet').classList.toggle('hidden',!d1);$('retryMirror').classList.toggle('hidden',!s.failed)}
async function changeDataSource(source,question){if(question&&!confirm(question))return;$('adminStatus').textContent='...';try{showDataSource(await rpc('setDataSource',{source}));$('adminStatus').textContent='✓'}catch(e){$('adminStatus').textContent=e.message}}
$('loadDataSource').onclick=async()=>{try{showDataSource(await rpc('getDataSource'))}catch(e){$('adminStatus').textContent=e.message}};
$('useD1').onclick=()=>changeDataSource('d1','سيتم نسخ Google Sheet مرة واحدة إلى قاعدة البيانات، وبعدها لن تصل التعديلات المكتوبة مباشرة في الجدول إلى التطبيق. متابعة؟ / The Google Sheet will be copied once into the database. After that, edits typed directly in the sheet no longer reach the app. Continue?');
$('useSheet').onclick=()=>changeDataSource('sheet','الرجوع إلى Google Sheet كمصدر للبيانات؟ / Go back to the Google Sheet as the data source?');
$('retryMirror').onclick=()=>changeDataSource('retry');
function reportChoices(){const farm=$('reportFarm').value;$('reportFarm').replaceChildren();(config?.farms||[]).forEach(f=>$('reportFarm').append(option(f.name,f.name)));$('reportFarm').value=farm||config?.farms[0]?.name||'';reportScopeChoices()}
function reportScopeChoices(){const prior=$('reportScope').value;$('reportScope').replaceChildren(option('\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629',lang==='ar'?'\u062C\u0645\u064A\u0639 \u0627\u0644\u062F\u0648\u0631\u0627\u062A':'All rounds'));(config?.rounds||[]).filter(r=>r.farm===$('reportFarm').value).forEach(r=>$('reportScope').append(option('\u0627\u0644\u062F\u0648\u0631\u0629 '+r.number,(lang==='ar'?'\u0627\u0644\u062F\u0648\u0631\u0629 ':'Round ')+r.number)));if([...$('reportScope').options].some(o=>o.value===prior))$('reportScope').value=prior;}
$('reportFarm').onchange=reportScopeChoices;
$('report').onclick=$('reportSettings').onclick=event=>{event.preventDefault();group='reportView';type=undefined;render()};
let reportRequestVersion=0;
$('reportForm').onsubmit=async event=>{
 event.preventDefault();const requestVersion=++reportRequestVersion,ar=lang==='ar';
 const copy=(a,e)=>ar?a:e,money=value=>Number(value||0).toLocaleString(ar?'ar-MA':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+copy(' \u062F\u0631\u0647\u0645',' MAD');
 $('reportError').textContent=copy('\u062C\u0627\u0631\u064D \u0625\u0639\u062F\u0627\u062F \u0627\u0644\u062A\u0642\u0631\u064A\u0631\u2026','Loading report\u2026');$('reportResult').replaceChildren();$('printReport').classList.add('hidden');$('reportResult').setAttribute('aria-busy','true');
 const values={farm:$('reportFarm').value,scope:$('reportScope').value,includeWaiting:true,detailed:$('detailedReportChoice').checked};lastReportValues=values;
 ['includeRent','includeWages','includeEquipment'].forEach(k=>values[k]=$(k).checked);
 ['rentFrom','rentThrough','wageFrom','wageThrough','equipmentMode','equipmentDivisor','rentDivisor'].forEach(k=>values[k]=$(k).value);values.rentDivisor=$('rentPreset').value==='divide'?$('rentDivisor').value:1;values.wageMode=$('wagePreset').value==='custom'?'custom':'recorded';values.rentMode=$('rentPreset').value==='divide'?'divide':'period';if(['2','2.5','3','4'].includes($('rentPreset').value))values.rentMonths=$('rentPreset').value;if(['2','2.5','3','4'].includes($('wagePreset').value))values.wageMonths=$('wagePreset').value;
 try{
  const {result:r,partners,detail}=await rpc('getReport',values);if(requestVersion!==reportRequestVersion)return;
  $('reportError').textContent='';if(!r.valid){$('reportError').textContent=r.issues.join('\\n');return}
  const title=document.createElement('h2');title.textContent=values.farm+' \xB7 '+(values.scope==='\u0643\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629'?copy('\u062C\u0645\u064A\u0639 \u0627\u0644\u062F\u0648\u0631\u0627\u062A','All rounds'):values.scope.replace('\u0627\u0644\u062F\u0648\u0631\u0629 ',copy('\u0627\u0644\u062F\u0648\u0631\u0629 ','Round ')));$('reportResult').append(title);renderVisualReport(r,values);
  const table=document.createElement('table');const rows=[[copy('\u0627\u0644\u0645\u062F\u0627\u062E\u064A\u0644','Sales'),r.revenue],[copy('\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629','Direct expenses'),r.direct],[copy('\u0627\u0644\u0643\u0631\u0627\u0621','Rent'),r.selectedRent??r.rent],[copy('\u0627\u0644\u0623\u062C\u0648\u0631','Wages'),r.selectedWages??r.activeWages],[copy('\u0627\u0644\u0645\u0639\u062F\u0627\u062A','Equipment'),r.equipment],[copy('\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A\u0629','Total costs'),r.cost],[copy('\u0627\u0644\u0631\u0628\u062D / \u0627\u0644\u062E\u0633\u0627\u0631\u0629','Profit / loss'),r.profit],...partners.map(p=>[p[1]+' \xB7 '+Number(p[2])*100+'%',r.profit*Number(p[2])])];
  rows.forEach(([label,value])=>{const tr=document.createElement('tr'),name=document.createElement('th'),amount=document.createElement('td');name.scope='row';name.textContent=label;amount.textContent=money(value);if(Number(value)<0)amount.className='loss';tr.append(name,amount);table.append(tr)});$('reportResult').append(table);
  const note=document.createElement('p');note.className='report-method-note';
  note.textContent=[copy('\u0627\u0644\u0643\u0631\u0627\u0621: ','Rent: ')+(values.includeRent?(values.rentMode==='divide'?copy('\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A','Annual rent'):r.rentMonths? r.rentMonths+copy(' \u0623\u0634\u0647\u0631 \u0645\u0646 \u0627\u0644\u0643\u0631\u0627\u0621',' months of rent'):values.rentFrom+' \u2192 '+values.rentThrough)+' \xB7 '+copy('\u0627\u0644\u062D\u0635\u0629 1/','Share 1/')+(r.rentDivisor||1):copy('\u0645\u0633\u062A\u0628\u0639\u062F','Excluded')),
   copy('\u0627\u0644\u0623\u062C\u0648\u0631: ','Wages: ')+(values.includeWages?(r.wageMonths?r.wageMonths+copy(' \u0623\u0634\u0647\u0631 \xD7 30 \u064A\u0648\u0645\u0627\u064B \xD7 \u0627\u0644\u0623\u062C\u0631\u0629 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629',' months \xD7 30 days \xD7 current daily pay'):values.wageMode==='custom'?values.wageFrom+' \u2192 '+values.wageThrough:copy('\u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0645\u0633\u062C\u0644\u0629','Recorded payments')):copy('\u0645\u0633\u062A\u0628\u0639\u062F\u0629','Excluded')),
   copy('\u0627\u0644\u0645\u0639\u062F\u0627\u062A: ','Equipment: ')+(values.includeEquipment?copy('\u0627\u0644\u062D\u0635\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 ','Selected share ')+money(r.equipment):copy('\u0645\u0633\u062A\u0628\u0639\u062F\u0629','Excluded')),
   ...(r.projected?[copy('\u062A\u062A\u0636\u0645\u0646 \u0627\u0644\u0641\u062A\u0631\u0629 \u062A\u0643\u0627\u0644\u064A\u0641 \u0645\u062A\u0648\u0642\u0639\u0629.','This period includes projected costs.')]:[])].join('\\n');
  $('reportResult').append(note);if(detail)renderDetailedReport(detail);$('printReport').classList.remove('hidden');
 }catch(e){if(requestVersion===reportRequestVersion)$('reportError').textContent=e.message}
 finally{if(requestVersion===reportRequestVersion)$('reportResult').setAttribute('aria-busy','false')}
};

$('printReport').onclick=()=>window.print();
function expenseEstimateWarning(e,ar){const missing=[];if(!(typeof e.annualRent==='number'&&Number.isFinite(e.annualRent)&&e.annualRent>=0))missing.push(ar?'\u0642\u064A\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621':'rent amount');if(!(typeof e.dailyWages==='number'&&Number.isFinite(e.dailyWages)&&e.dailyWages>=0))missing.push(ar?'\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0643\u0644 \u0639\u0627\u0645\u0644':'each worker\u2019s daily rate');return missing.length?(ar?' \u062A\u0642\u062F\u064A\u0631 \u0646\u0627\u0642\u0635: \u0623\u062F\u062E\u0644 ':' Incomplete estimate: enter ')+missing.join(ar?' \u0648':' and ')+'.':'';}
function renderExpenseBrief(){const area=$('expenseBrief');area.classList.toggle('hidden',!config?.connected||!config?.permissions?.view||group!=='entries');if(!config?.expenseSummary)return;const chosen=$('expenseScope').value;$('expenseScope').replaceChildren();const available=(config.rounds||[]).filter(r=>r.farm===$('farm').value);$('expenseScope').disabled=!available.length;if(!available.length){$('expenseScope').append(option('',lang==='ar'?'\u0644\u0627 \u062A\u0648\u062C\u062F \u062F\u0648\u0631\u0627\u062A \u0628\u0639\u062F':'No rounds yet'));$('expenseNumbers').textContent=lang==='ar'?'\u0627\u0628\u062F\u0623 \u0623\u0648\u0644 \u062F\u0648\u0631\u0629 \u0645\u0646 \u0642\u0633\u0645 \u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0644\u0639\u0631\u0636 \u0645\u0635\u0627\u0631\u064A\u0641\u0647\u0627 \u0647\u0646\u0627.':'Start your first round in Rounds to see its expenses here.';return}available.forEach(r=>$('expenseScope').append(option(String(r.number),(lang==='ar'?'\u0627\u0644\u062F\u0648\u0631\u0629 ':'Round ')+r.number)));if([...$('expenseScope').options].some(o=>o.value===chosen))$('expenseScope').value=chosen;else{const rounds=(config.rounds||[]).filter(r=>r.farm===$('farm').value);$('expenseScope').value=String((rounds.find(r=>!r.end)||rounds.at(-1))?.number||'')}const rows=config.expenseSummary.filter(r=>r.farm===$('farm').value&&String(r.round)===$('expenseScope').value);const total=rows.reduce((n,r)=>n+r.total,0),feed=rows.reduce((n,r)=>n+r.feed,0),other=total-feed;$('expenseNumbers').replaceChildren();[[lang==='ar'?'\u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0645\u0633\u062C\u0644':'Recorded total',total],[lang==='ar'?'\u0627\u0644\u0639\u0644\u0641':'Feed',feed],[lang==='ar'?'\u0628\u0627\u0642\u064A \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641':'Other spending',other]].forEach(([label,value])=>{const line=document.createElement('p');const name=document.createElement('span');name.className='stat-label';name.textContent=label;const amount=document.createElement('strong');amount.className='stat-value';amount.textContent=value.toLocaleString(lang==='ar'?'ar-MA':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+(lang==='ar'?' \u062F\u0631\u0647\u0645':' MAD');line.append(name,amount);$('expenseNumbers').append(line)});const e=config.expenseEstimate?.find(r=>r.farm===$('farm').value);if(e){const note=document.createElement('small');note.className='report-method-note';const extra=e.equipment/5+(e.annualRent||0)/5+(e.dailyWages||0)*75;const money=v=>v.toLocaleString(lang==='ar'?'ar-MA':'en-US',{maximumFractionDigits:2})+(lang==='ar'?' \u062F\u0631\u0647\u0645':' MAD');const warning=expenseEstimateWarning(e,lang==='ar');note.textContent=(lang==='ar'?'\u062A\u0643\u0627\u0644\u064A\u0641 \u0625\u0636\u0627\u0641\u064A\u0629 \u062A\u0642\u062F\u064A\u0631\u064A\u0629: ':'Estimated additional costs: ')+money(extra)+(lang==='ar'?' \u2014 \u0627\u0644\u0645\u0639\u062F\u0627\u062A \xF7 5 + \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \xF7 5 + \u0623\u062C\u0648\u0631 75 \u064A\u0648\u0645\u0627\u064B.':' \u2014 equipment \xF7 5 + annual rent \xF7 5 + 75 days of wages.')+warning;const combined=document.createElement('small');combined.className='report-method-note';combined.textContent=(lang==='ar'?'\u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u062A\u0642\u0631\u064A\u0628\u064A \u0645\u0639 \u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u062F\u0648\u0631\u0629: ':'Approximate total including round expenses: ')+money(total+extra)+warning;$('expenseNumbers').append(note,combined)}}
$('expenseScope').onchange=renderExpenseBrief;
const originalFarmChange=$('farm').onchange;$('farm').onchange=()=>{originalFarmChange();renderExpenseBrief()};

function applyInteriorLabels(){const ar=lang==='ar';const texts={'#expenseBrief h2':['\u0645\u0644\u062E\u0635 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641','Expense summary'],'#expenseBrief > label':['\u0627\u0644\u0641\u062A\u0631\u0629','Scope'],'#expenseBrief > small':['\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629\u060C \u062F\u0648\u0646 \u0627\u0644\u0623\u062C\u0648\u0631 \u0648\u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0645\u0639\u062F\u0627\u062A. \u0627\u0644\u0646\u0648\u062A \u0623\u0633\u0641\u0644\u0647 \u062A\u0642\u062F\u064A\u0631 \u0641\u0642\u0637.','Selected round expenses, excluding wages, rent and equipment. The note below is an estimate only.'],'#adminPanel h2':['\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646','User permissions'],'#adminPanel > p':['\u0623\u0636\u0641 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0648\u062D\u062F\u062F \u0635\u0644\u0627\u062D\u064A\u0629 \u0643\u0644 \u0634\u062E\u0635. \u062D\u0633\u0627\u0628 \u0627\u0644\u0645\u062F\u064A\u0631 \u0645\u062D\u0645\u064A.','Add users and choose their permissions. The owner account is protected.'],'#addPersonLabel':['\u0625\u0636\u0627\u0641\u0629 \u0634\u062E\u0635 \u0623\u0648 \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A','Add person or edit permissions'],'label[for="memberName"]':['\u0627\u0644\u0627\u0633\u0645','Name'],'label[for="memberEmail"]':['\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A','Email address'],'#memberForm > button':['\u062D\u0641\u0638 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A','Save permissions'],'#reportPanel > h2':['\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629','Farm report'],'#reportForm > button':['\u0625\u0639\u062F\u0627\u062F \u0627\u0644\u062A\u0642\u0631\u064A\u0631','Generate report'],'#printReport':['\u0637\u0628\u0627\u0639\u0629','Print'],'#loadAudit':['\u0639\u0631\u0636 \u0633\u062C\u0644 \u0627\u0644\u062A\u063A\u064A\u064A\u0631\u0627\u062A','Show activity'],'#loadTrash':['\u0639\u0631\u0636 \u0627\u0644\u0645\u062D\u0630\u0648\u0641\u0627\u062A','Show deleted records']};Object.entries(texts).forEach(([selector,values])=>{const node=document.querySelector(selector);if(node)node.textContent=values[ar?0:1]});}
const renderBeforeInterior=render;render=function(){renderBeforeInterior();applyInteriorLabels()};

$('managePeople').onclick=()=>{group='admin';type=undefined;render();$('adminPanel').scrollIntoView({block:'start',behavior:'smooth'})};
const beforePeopleRender=render;render=function(){beforePeopleRender();$('managePeople').classList.toggle('hidden',!config?.user?.admin);$('managePeople').textContent=lang==='ar'?'\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u0634\u062E\u0627\u0635':'Manage people';};

const beforePermissionLabels=render;render=function(){beforePermissionLabels();const labels=lang==='ar'?['\u0627\u0644\u0645\u0634\u0627\u0647\u062F\u0629','\u0627\u0644\u0625\u0636\u0627\u0641\u0629','\u0627\u0644\u062A\u0639\u062F\u064A\u0644','\u0627\u0644\u062D\u0630\u0641']:['View','Add','Edit','Delete'];Object.keys(permissionLabels).forEach((key,i)=>{const label=$('permission-'+key).parentElement;label.lastChild.textContent=labels[i]});const disabled=$('memberDisabled').parentElement;disabled.lastChild.textContent=lang==='ar'?' \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u062D\u0633\u0627\u0628':' Disable account';};

$('newPerson').onclick=()=>{$('memberForm').reset();$('memberEmail').readOnly=false;Object.keys(permissionLabels).forEach(k=>$('permission-'+k).checked=k!=='remove');$('memberDisabled').checked=false;$('adminStatus').textContent='';$('memberName').focus()};
const beforePolishedLabels=render;render=function(){beforePolishedLabels();$('newPerson').textContent=lang==='ar'?'\u0625\u0636\u0627\u0641\u0629 \u0634\u062E\u0635 \u062C\u062F\u064A\u062F':'New person';const labels={'reportFarm':['\u0627\u0644\u0645\u0632\u0631\u0639\u0629','Farm'],'reportScope':['\u0627\u0644\u0641\u062A\u0631\u0629','Scope'],'rentFrom':['\u0627\u0644\u0643\u0631\u0627\u0621: \u0645\u0646','Rent from'],'rentThrough':['\u0627\u0644\u0643\u0631\u0627\u0621: \u0625\u0644\u0649','Rent through'],'rentDivisor':['\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0639\u0644\u0649','Divide rent by'],'wageFrom':['\u0627\u0644\u0623\u062C\u0648\u0631: \u0645\u0646','Wages from'],'wageThrough':['\u0627\u0644\u0623\u062C\u0648\u0631: \u0625\u0644\u0649','Wages through'],'equipmentMode':['\u0627\u062D\u062A\u0633\u0627\u0628 \u0627\u0644\u0645\u0639\u062F\u0627\u062A','Equipment calculation'],'equipmentDivisor':['\u0642\u0633\u0645\u0629 \u0627\u0644\u0645\u0639\u062F\u0627\u062A \u0639\u0644\u0649','Divide equipment by']};Object.entries(labels).forEach(([id,texts])=>{const parent=$(id).closest('label')||$(id).parentElement;if(parent.firstChild.nodeType===3)parent.firstChild.textContent=texts[lang==='ar'?0:1]});['includeRent','includeWages','includeEquipment'].forEach((id,i)=>$(id).parentElement.lastChild.textContent=lang==='ar'?[' \u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0643\u0631\u0627\u0621',' \u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0623\u062C\u0648\u0631',' \u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0645\u0639\u062F\u0627\u062A'][i]:[' Include rent',' Include wages',' Include equipment'][i]);};

const beforeModeOptionLabels=render;render=function(){beforeModeOptionLabels();[...$('equipmentMode').options].forEach((o,i)=>{o.value=['\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 \u0639\u062F\u062F','\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B','\u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0623\u0633\u0627\u0633\u064A'][i];o.textContent=(lang==='ar'?['\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 \u0639\u062F\u062F','\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B','\u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0623\u0633\u0627\u0633\u064A']:['Divide by a number','Full amount','Standard allocation'])[i]});};

const accountMenu=document.createElement('details');accountMenu.id='accountMenu';accountMenu.className='hidden';const accountLabel=document.createElement('summary');accountLabel.id='accountMenuLabel';const accountBody=document.createElement('div');accountBody.className='account-menu-body';accountMenu.append(accountLabel,accountBody);document.querySelector('header').append(accountMenu);accountBody.append($('identity'),$('managePeople'),$('signOut'));
const beforeAccountRender=render;render=function(){beforeAccountRender();accountMenu.classList.toggle('hidden',!config?.user);accountLabel.textContent=lang==='ar'?'\u0627\u0644\u062D\u0633\u0627\u0628':'Account';$('signOut').textContent=lang==='ar'?'\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C':'Sign out';if(config?.user){const name=document.createElement('strong'),email=document.createElement('small');name.textContent=config.user.name;email.textContent=config.user.email;email.dir='ltr';$('identity').replaceChildren(name,email)}};
const openPeopleFromAccount=$('managePeople').onclick;$('managePeople').onclick=()=>{accountMenu.open=false;openPeopleFromAccount()};document.addEventListener('click',event=>{if(!accountMenu.contains(event.target))accountMenu.open=false});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&accountMenu.open){accountMenu.open=false;accountLabel.focus()}});

const farmSetupNotice=document.createElement('div');farmSetupNotice.id='farmSetupNotice';farmSetupNotice.className='hidden';$('entryPanel').before(farmSetupNotice);
function selectAppearance(){document.querySelectorAll('select').forEach(s=>s.classList.toggle('is-empty',!s.value))}
document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')selectAppearance()});
const beforeSelectorPolish=render;render=function(){beforeSelectorPolish();selectAppearance();const farm=config?.farms?.find(f=>f.name===$('farm').value);const missing=config?.connected&&farm&&(!farm.leaseStart||!farm.leaseEnd);farmSetupNotice.classList.toggle('hidden',!missing||['admin','recent'].includes(group));farmSetupNotice.replaceChildren();if(missing){const text=document.createElement('span');text.textContent=lang==='ar'?'\u062D\u062F\u062F \u062A\u0648\u0627\u0631\u064A\u062E \u0639\u0642\u062F \u0627\u0644\u0643\u0631\u0627\u0621 \u0623\u0648\u0644\u0627\u064B \u0642\u0628\u0644 \u062A\u0633\u062C\u064A\u0644 \u0646\u0634\u0627\u0637 \u0627\u0644\u0645\u0632\u0631\u0639\u0629.':'Set the lease dates before recording farm activity.';farmSetupNotice.append(text);if(config?.user?.admin){const button=document.createElement('button');button.type='button';button.textContent=lang==='ar'?'\u0625\u0643\u0645\u0627\u0644 \u0625\u0639\u062F\u0627\u062F \u0627\u0644\u0645\u0632\u0631\u0639\u0629':'Complete farm setup';button.onclick=()=>{group='settings';type='farmSetup';$('fields').replaceChildren();render();$('entryPanel').scrollIntoView({block:'start',behavior:'smooth'})};farmSetupNotice.append(document.createElement('br'),button)}}};
let lastReportValues=null;
const detailChoiceLabel=document.createElement('label'),detailChoice=document.createElement('input');detailChoice.type='checkbox';detailChoice.id='detailedReportChoice';detailChoice.style.width='auto';detailChoice.style.minHeight='auto';const detailChoiceText=document.createElement('span');detailChoiceLabel.append(detailChoice,detailChoiceText);$('reportForm').before(detailChoiceLabel);detailChoice.onchange=()=>generateVisibleReport();
const detailedSheetButton=document.createElement('button');detailedSheetButton.type='button';detailedSheetButton.id='prepareDetailedSheet';const detailedSheetStatus=document.createElement('p');detailedSheetStatus.setAttribute('role','status');$('printReport').after(detailedSheetButton,detailedSheetStatus);
detailedSheetButton.onclick=async()=>{if(!lastReportValues)return;detailedSheetButton.disabled=true;detailedSheetStatus.textContent=lang==='ar'?'\u062C\u0627\u0631\u064D \u0625\u0639\u062F\u0627\u062F \u0627\u0644\u0648\u0631\u0642\u0629 \u0627\u0644\u0645\u0641\u0635\u0651\u0644\u0629\u2026':'Preparing the detailed Sheet\u2026';try{const response=await rpc('getReport',{...lastReportValues,detailed:true,exportSheet:true});const link=document.createElement('a');link.href=response.sheetUrl;link.target='_blank';link.rel='noopener';link.textContent=lang==='ar'?'\u0641\u062A\u062D \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0641\u0635\u0651\u0644 \u0641\u064A Google Sheets':'Open detailed report in Google Sheets';detailedSheetStatus.replaceChildren(link)}catch(e){detailedSheetStatus.textContent=e.message}finally{detailedSheetButton.disabled=false}};
function renderDetailedReport(detail){
 const ar=lang==='ar',copy=(a,e)=>ar?a:e,root=document.createElement('section');root.className='detailed-report';const heading=document.createElement('h2');heading.textContent=copy('\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0641\u0635\u0651\u0644','Detailed report');root.append(heading);
 const table=(headers,rows)=>{const t=document.createElement('table'),head=document.createElement('thead'),hr=document.createElement('tr'),body=document.createElement('tbody');headers.forEach(text=>{const th=document.createElement('th');th.scope='col';th.textContent=text;hr.append(th)});head.append(hr);rows.forEach(values=>{const tr=document.createElement('tr');values.forEach(value=>{const td=document.createElement('td');td.textContent=value===null||value===undefined?'\u2014':typeof value==='number'?value.toLocaleString(ar?'ar-MA':'en-US',{maximumFractionDigits:2}):value;tr.append(td)});body.append(tr)});t.append(head,body);const wrap=document.createElement('div');wrap.className='detail-table-scroll';wrap.append(t);root.append(wrap)};
 const m=detail.metrics;table([copy('\u0627\u0644\u0645\u0624\u0634\u0631','Metric'),copy('\u0627\u0644\u0642\u064A\u0645\u0629','Value')],[[copy('\u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A \u0627\u0644\u0645\u0648\u0636\u0648\u0639\u0629','Chicks placed'),m.placed],[copy('\u0627\u0644\u0646\u0641\u0648\u0642 \u0627\u0644\u0645\u0633\u062C\u0644','Recorded mortalities'),m.deaths],[copy('\u0646\u0633\u0628\u0629 \u0627\u0644\u0646\u0641\u0648\u0642','Mortality rate'),m.mortalityRate===null?'\u2014':(m.mortalityRate*100).toFixed(2)+'%'],[copy('\u0627\u0644\u062F\u062C\u0627\u062C \u0627\u0644\u0645\u0628\u0627\u0639','Birds sold'),m.birdsSold],[copy('\u0627\u0644\u0648\u0632\u0646 \u0627\u0644\u062D\u064A \u0627\u0644\u0645\u0628\u0627\u0639 (\u0643\u063A)','Live kg sold'),m.liveKgSold],[copy('\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0644\u0643\u0644 \u0637\u0627\u0626\u0631 \u0645\u0628\u0627\u0639 (\u062F\u0631\u0647\u0645)','Cost per bird sold (MAD)'),m.costPerBird],[copy('\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0644\u0643\u0644 \u0643\u063A \u062D\u064A \u0645\u0628\u0627\u0639 (\u062F\u0631\u0647\u0645)','Cost per live kg sold (MAD)'),m.costPerKg]]);
 const note=document.createElement('p');note.textContent=copy('\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0648\u062D\u062F\u0629 = \u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \xF7 \u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0628\u0627\u0639\u0629. \u062A\u0638\u0647\u0631 \u2014 \u0642\u0628\u0644 \u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A. \u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0648\u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u0623\u062F\u0646\u0627\u0647 \u0644\u0644\u062A\u062A\u0628\u0639\u061B \u0644\u0627 \u062A\u064F\u0636\u0627\u0641 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0641\u0648\u0642 \u062A\u0643\u0627\u0644\u064A\u0641 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629.','Unit cost = selected costs \xF7 quantity sold. Shown as \u2014 before sales. Payments and purchases below are supporting records, not extra costs added to the selected report total.');root.append(note);
 for(const [label,entries]of [[copy('\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0633\u062C\u0644\u0629','Recorded expenses'),detail.expenses],[copy('\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A','Sales'),detail.sales],[copy('\u0627\u0644\u0646\u0641\u0648\u0642','Mortalities'),detail.mortality],[copy('\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u0645\u0639\u062F\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u2014 \u0644\u0644\u0645\u0631\u062C\u0639','Farm equipment purchases \u2014 reference'),detail.equipment]]){const h=document.createElement('h3');h.textContent=label;root.append(h);if(!entries.length){const p=document.createElement('p');p.textContent=copy('\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0636\u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0646\u0637\u0627\u0642.','No records in this scope.');root.append(p);continue}table([copy('\u0627\u0644\u062A\u0627\u0631\u064A\u062E','Date'),copy('\u0627\u0644\u0641\u0626\u0629','Category'),copy('\u0627\u0644\u0648\u0635\u0641 / \u0627\u0644\u0639\u0627\u0645\u0644','Description / worker'),copy('\u0627\u0644\u0643\u0645\u064A\u0629','Quantity'),copy('\u0627\u0644\u0645\u0628\u0644\u063A (\u062F\u0631\u0647\u0645)','Amount (MAD)'),copy('\u0623\u0636\u0627\u0641\u0647','Added by'),copy('\u0645\u0644\u0627\u062D\u0638\u0627\u062A','Notes')],entries.map(e=>[e.date,e.category,e.description,e.quantity,e.amount,e.addedBy,e.notes]));}
 $('reportResult').append(root);
}
const beforeDetailedLabels=render;render=function(){beforeDetailedLabels();detailChoiceText.textContent=lang==='ar'?' \u062A\u0642\u0631\u064A\u0631 \u0645\u0641\u0635\u0651\u0644: \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u0646\u0641\u0648\u0642 \u0648\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0648\u062D\u062F\u0629':' Detailed report: records, mortality and unit costs';detailedSheetButton.textContent=lang==='ar'?'\u0625\u0639\u062F\u0627\u062F \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0641\u0635\u0651\u0644 \u0641\u064A Google Sheets':'Prepare detailed Google Sheet';detailedSheetButton.classList.toggle('hidden',!config?.user?.admin);};
const detailStyle=document.createElement('style');detailStyle.textContent='.detailed-report{margin-top:28px}.detail-table-scroll{overflow-x:auto}.detailed-report th{text-align:start;background:#e8eee8;padding:10px}.detailed-report td{white-space:pre-wrap;overflow-wrap:anywhere}.detailed-report h3{margin-top:26px}@media print{@page{size:A4;margin:12mm}.detail-table-scroll{overflow:visible}.detailed-report{break-before:page}.detailed-report thead{display:table-header-group}.detailed-report tr{break-inside:avoid}.detailed-report table{font-size:9pt}.detailed-report h3{break-after:avoid}}';document.head.append(detailStyle);
let reportMode='overview',reportInitialized=null;
function reportDates(){
 const farm=config?.farms?.find(f=>f.name===$('reportFarm').value);if(!farm)return;
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const round=(config.rounds||[]).find(r=>r.farm===farm.name&&'\u0627\u0644\u062F\u0648\u0631\u0629 '+r.number===$('reportScope').value);
 const from=round?.start||farm.leaseStart||'',through=round?.end||[today,farm.leaseEnd].filter(Boolean).sort()[0]||today;
 $('rentFrom').value=from;$('wageFrom').value=[from,farm.wageStart].filter(Boolean).sort().pop()||'';['rentThrough','wageThrough'].forEach(id=>$(id).value=through<$(id==='rentThrough'?'rentFrom':'wageFrom').value?$(id==='rentThrough'?'rentFrom':'wageFrom').value:through);
 ['rent','wage'].forEach(prefix=>{if($(prefix+'Preset'))$(prefix+'Preset').value='all'});
}
function reportModeUI(){
 const ar=lang==='ar';$('reportOverview').textContent=ar?'\u0646\u0638\u0631\u0629 \u0634\u0627\u0645\u0644\u0629':'Overview';$('reportCustomize').textContent=ar?'\u062A\u062E\u0635\u064A\u0635 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641':'Customize costs';
 ['reportOverview','reportCustomize'].forEach((id,i)=>{const active=(i===0)===(reportMode==='overview');$(id).setAttribute('aria-pressed',String(active));$(id).classList.toggle('active',active)});
 $('reportModeHint').textContent=reportMode==='overview'?(ar?'\u062C\u0645\u064A\u0639 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641 \u0645\u062F\u0631\u062C\u0629 \u062D\u062A\u0649 \u0627\u0644\u064A\u0648\u0645. \u0627\u062E\u062A\u0631 \u062A\u062E\u0635\u064A\u0635 \u0644\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0641\u062A\u0631\u0627\u062A \u0623\u0648 \u0627\u0633\u062A\u0628\u0639\u0627\u062F \u062A\u0643\u0627\u0644\u064A\u0641.':'All costs included through today. Choose Customize to change periods or exclude costs.'):(ar?'\u063A\u064A\u0651\u0631 \u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0641\u0642\u0637\u061B \u0644\u0627 \u062A\u062A\u063A\u064A\u0631 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0623\u0635\u0644\u064A\u0629. \u0627\u0644\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 1 \u062A\u0639\u0646\u064A \u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B.':'Adjust this report without changing records. Divide by 1 for the full amount.');
 [...$('reportForm').children].forEach((node,i)=>node.classList.toggle('hidden',reportMode==='overview'&&i>1));
}
function generateVisibleReport(){if(!$('reportForm').checkValidity()){reportRequestVersion++;$('reportResult').replaceChildren();$('printReport').classList.add('hidden');$('reportError').textContent=lang==='ar'?'\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0642\u064A\u0645 \u0627\u0644\u0645\u062F\u062E\u0644\u0629.':'Check the entered values.';return}if(config?.connected&&$('reportFarm').value)$('reportForm').requestSubmit();else $('reportError').textContent=lang==='ar'?'\u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062C\u062F\u0648\u0644 Google \u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u0628\u0639\u062F\u061B \u0633\u064A\u0638\u0647\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0647\u0646\u0627 \u0628\u0639\u062F \u0627\u0644\u0627\u062A\u0635\u0627\u0644.':'Google Sheet connection pending; the report will appear here once connected.';}
function resetReportOverview(){['includeRent','includeWages','includeEquipment'].forEach(id=>$(id).checked=true);$('equipmentMode').value='\u0627\u0644\u0645\u0628\u0644\u063A \u0643\u0627\u0645\u0644\u0627\u064B';$('equipmentDivisor').value='1';$('rentDivisor').value='1';reportDates();}
const priorReportChoices=reportChoices;reportChoices=function(){priorReportChoices();const key=$('reportFarm').value;if(reportInitialized!==key){reportInitialized=key;resetReportOverview()}reportModeUI();syncReportControls();generateVisibleReport()};
$('reportOverview').onclick=()=>{reportMode='overview';resetReportOverview();reportModeUI();syncReportControls();generateVisibleReport()};
$('reportCustomize').onclick=()=>{reportMode='custom';reportModeUI();syncReportControls()};
$('reportFarm').onchange=()=>{reportScopeChoices();reportInitialized=$('reportFarm').value;reportDates();generateVisibleReport()};
$('reportScope').onchange=()=>{reportDates();generateVisibleReport()};
$('reportForm').addEventListener('change',event=>{syncReportControls();if(!['reportFarm','reportScope'].includes(event.target.id))generateVisibleReport()});

function syncReportControls(){const rent=$('includeRent').checked,wages=$('includeWages').checked,equipment=$('includeEquipment').checked;['rentFrom','rentThrough','rentDivisor','rentPreset'].forEach(id=>$(id).disabled=!rent);['wageFrom','wageThrough','wagePreset'].forEach(id=>$(id).disabled=!wages);for(const prefix of ['rent','wage']){const manual=$(prefix+'Preset').value==='custom';['From','Through'].forEach(suffix=>{const el=$(prefix+suffix);(el.closest('label')||el.parentElement).classList.toggle('hidden',reportMode==='overview'||!manual);el.disabled=!(prefix==='rent'?rent:wages)||!manual})}$('rentDivisor').parentElement.classList.toggle('hidden',reportMode==='overview'||$('rentPreset').value!=='divide');$('rentDivisor').disabled=!rent||$('rentPreset').value!=='divide';$('equipmentMode').disabled=!equipment;$('equipmentDivisor').disabled=!equipment||$('equipmentMode').value!=='\u0642\u0633\u0645\u0629 \u0639\u0644\u0649 \u0639\u062F\u062F';}

function durationThrough(from,preset){
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(from))return '';
 const start=new Date(from+'T12:00:00Z'),day=start.getUTCDate(),months=Math.floor(Number(preset));
 const end=new Date(start);end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()+months);
 const max=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate();end.setUTCDate(Math.min(day,max));
 end.setUTCDate(end.getUTCDate()+(preset==='2.5'?15:0)-1);return end.toISOString().slice(0,10);
}
function applyDatePreset(prefix){
 const preset=$(prefix+'Preset').value;if(preset==='divide'){syncReportControls();$('rentDivisor').focus();return}if(preset==='custom'){syncReportControls();const input=$(prefix+'From');const trigger=input.closest('.date-control')?.querySelector('button');if(trigger)trigger.focus();else input.focus();return}
 const farm=config?.farms?.find(f=>f.name===$('reportFarm').value);if(!farm)return;
 if(preset==='all'){const other=prefix==='rent'?'wage':'rent',saved=[$(other+'From').value,$(other+'Through').value,$(other+'Preset').value];reportDates();[$(other+'From').value,$(other+'Through').value,$(other+'Preset').value]=saved;return}
 if(['2','2.5','3','4'].includes(preset))return;
 const from=$(prefix+'From').value;if(!from){$('reportError').textContent=lang==='ar'?'\u062D\u062F\u062F \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0623\u0648\u0644\u0627\u064B.':'Choose a start date first.';return}
 const end=durationThrough(from,preset);$(prefix+'Through').value=farm.leaseEnd&&end>farm.leaseEnd?farm.leaseEnd:end;
}
for(const prefix of ['rent','wage']){
 const label=document.createElement('label');label.className='date-preset-label';label.htmlFor=prefix+'Preset';const name=document.createElement('span');name.id=prefix+'PresetLabel';const select=document.createElement('select');select.id=prefix+'Preset';(prefix==='rent'?['all','2','2.5','3','4','divide','custom']:['all','2','2.5','3','4','custom']).forEach(v=>select.append(option(v,v)));label.append(name,select);$(prefix+'From').parentElement.before(label);
 select.addEventListener('change',()=>applyDatePreset(prefix));
 $(prefix+'From').addEventListener('change',()=>{if(['2','2.5','3','4'].includes(select.value))applyDatePreset(prefix);else select.value='custom'});
 $(prefix+'Through').addEventListener('change',()=>select.value='custom');
}
const beforeDatePresetRender=render;render=function(){beforeDatePresetRender();const ar=lang==='ar';['rent','wage'].forEach(prefix=>{$(prefix+'PresetLabel').textContent=prefix==='rent'?(ar?'\u0645\u062F\u0629 \u0627\u0644\u0643\u0631\u0627\u0621':'Rent period'):(ar?'\u0645\u062F\u0629 \u0627\u0644\u0623\u062C\u0648\u0631':'Wage period');const names=prefix==='rent'?(ar?['\u0645\u0646 \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0625\u0644\u0649 \u0627\u0644\u064A\u0648\u0645','\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646 \u0645\u0646 \u0627\u0644\u0643\u0631\u0627\u0621','\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646 \u0648\u0646\u0635\u0641 \u0645\u0646 \u0627\u0644\u0643\u0631\u0627\u0621','\u0642\u064A\u0645\u0629 \u062B\u0644\u0627\u062B\u0629 \u0623\u0634\u0647\u0631 \u0645\u0646 \u0627\u0644\u0643\u0631\u0627\u0621','\u0642\u064A\u0645\u0629 \u0623\u0631\u0628\u0639\u0629 \u0623\u0634\u0647\u0631 \u0645\u0646 \u0627\u0644\u0643\u0631\u0627\u0621','\u0642\u0633\u0645\u0629 \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A \u0639\u0644\u0649 \u0639\u062F\u062F','\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E \u064A\u062F\u0648\u064A\u0627\u064B']:['From start through today','2 months of rent','2\xBD months of rent','3 months of rent','4 months of rent','Annual rent \xF7 a number','Choose dates manually']):ar?['\u0627\u0644\u0623\u062C\u0648\u0631 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629 \u0627\u0644\u0645\u0633\u062C\u0644\u0629','\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646 \u0645\u0646 \u0627\u0644\u0623\u062C\u0648\u0631 (60 \u064A\u0648\u0645\u0627\u064B)','\u0642\u064A\u0645\u0629 \u0634\u0647\u0631\u064A\u0646 \u0648\u0646\u0635\u0641 \u0645\u0646 \u0627\u0644\u0623\u062C\u0648\u0631 (75 \u064A\u0648\u0645\u0627\u064B)','\u0642\u064A\u0645\u0629 \u062B\u0644\u0627\u062B\u0629 \u0623\u0634\u0647\u0631 \u0645\u0646 \u0627\u0644\u0623\u062C\u0648\u0631 (90 \u064A\u0648\u0645\u0627\u064B)','\u0642\u064A\u0645\u0629 \u0623\u0631\u0628\u0639\u0629 \u0623\u0634\u0647\u0631 \u0645\u0646 \u0627\u0644\u0623\u062C\u0648\u0631 (120 \u064A\u0648\u0645\u0627\u064B)','\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E \u064A\u062F\u0648\u064A\u0627\u064B']:['Recorded worker payments','2 months of wages (60 days)','2\xBD months of wages (75 days)','3 months of wages (90 days)','4 months of wages (120 days)','Choose dates manually'];[...$(prefix+'Preset').options].forEach((o,i)=>o.textContent=names[i])});};
function renderVisualReport(result,values){
 const ar=lang==='ar',root=document.createElement('section');root.className='visual-report';
 const money=n=>Number(n||0).toLocaleString(ar?'ar-MA':'en-US',{maximumFractionDigits:2,minimumFractionDigits:2})+(ar?' \u062F\u0631\u0647\u0645':' MAD');
 const heading=document.createElement('h3');heading.textContent=ar?'\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629':'At a glance';root.append(heading);
 const cards=document.createElement('div');cards.className='report-stats';
 [[ar?'\u0627\u0644\u0645\u062F\u0627\u062E\u064A\u0644':'Sales',result.revenue],[ar?'\u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629':'Selected costs',result.cost],[ar?'\u0627\u0644\u0631\u0628\u062D / \u0627\u0644\u062E\u0633\u0627\u0631\u0629':'Profit / loss',result.profit]].forEach(([label,value])=>{const card=document.createElement('div'),name=document.createElement('span'),amount=document.createElement('strong');name.textContent=label;amount.textContent=money(value);if(value<0)amount.className='loss';card.append(name,amount);cards.append(card)});root.append(cards);
 const title=document.createElement('h3');title.textContent=ar?'\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641':'Expense breakdown';root.append(title);
 const costs=[[ar?'\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629':'Direct expenses',result.direct],[ar?'\u0627\u0644\u0643\u0631\u0627\u0621':'Rent',result.selectedRent??result.rent],[ar?'\u0627\u0644\u0623\u062C\u0648\u0631':'Wages',result.selectedWages??result.activeWages],[ar?'\u0627\u0644\u0645\u0639\u062F\u0627\u062A':'Equipment',result.equipment]];
 const categories=(result.expenseCategories||[]).map(c=>({label:ar?c.arabic:c.category,value:Number(c.amount)})).filter(c=>c.value>0);
 if(!categories.length&&result.direct)categories.push({label:ar?'\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629':'Direct expenses',value:Number(result.direct)});
 costs.slice(1).forEach(([label,value])=>{if(Number(value)>0)categories.push({label,value:Number(value)})});
 const donut=document.createElement('div');donut.className='expense-donut-layout';const circle=document.createElement('div');circle.className='expense-donut';circle.setAttribute('role','img');const centre=document.createElement('div');centre.className='donut-centre';const totalLabel=document.createElement('span');totalLabel.textContent=ar?'\u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0638\u0627\u0647\u0631':'Visible total';const totalValue=document.createElement('strong');centre.append(totalLabel,totalValue);circle.append(centre);const legend=document.createElement('div');legend.className='donut-legend';const excluded=new Set();
 const colors=['#27634e','#d29b35','#548db0','#b97059','#8370aa','#97a746','#d8778d','#457c7d','#b59165','#6f7cb6','#986b85','#a7a46e','#6b9380','#c47d3b','#728595','#986752','#5e7491','#ae8d99'];
 const buttons=[];function updateDonut(){const total=categories.reduce((sum,c,i)=>sum+(excluded.has(i)?0:c.value),0);let position=0;const stops=[];categories.forEach((c,i)=>{if(excluded.has(i)||c.value<=0)return;const next=position+c.value/total*100;stops.push(colors[i%colors.length]+' '+position+'% '+next+'%');position=next});circle.style.background=stops.length?'conic-gradient('+stops.join(',')+')':'#e6eade';totalValue.textContent=money(total);circle.setAttribute('aria-label',(ar?'\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641: ':'Expense breakdown: ')+money(total));buttons.forEach((button,i)=>{button.setAttribute('aria-pressed',String(!excluded.has(i)));button.classList.toggle('excluded',excluded.has(i))});}
 categories.forEach((c,i)=>{const button=document.createElement('button');button.type='button';const dot=document.createElement('span');dot.className='category-dot';dot.style.background=colors[i%colors.length];dot.setAttribute('aria-hidden','true');const name=document.createElement('span');name.textContent=c.label;const value=document.createElement('strong');value.textContent=money(c.value);button.append(dot,name,value);button.onclick=()=>{excluded.has(i)?excluded.delete(i):excluded.add(i);updateDonut()};buttons.push(button);legend.append(button)});donut.append(circle,legend);root.append(donut);updateDonut();
 const hint=document.createElement('p');hint.className='donut-hint';hint.textContent=ar?'\u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0627\u0644\u0641\u0626\u0629 \u0644\u0625\u062E\u0641\u0627\u0626\u0647\u0627 \u0623\u0648 \u0625\u0638\u0647\u0627\u0631\u0647\u0627 \u0641\u064A \u0627\u0644\u062F\u0627\u0626\u0631\u0629. \u062A\u062A\u063A\u064A\u0631 \u0627\u0644\u062F\u0627\u0626\u0631\u0629 \u0648\u0645\u062C\u0645\u0648\u0639\u0647\u0627 \u0641\u0642\u0637\u061B \u062A\u0628\u0642\u0649 \u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u062D\u0633\u0628 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A \u0623\u0639\u0644\u0627\u0647.':'Tap a category to hide or show it. This filters the chart and its total; report profit still follows the options above.';root.append(hint);
 const cash=document.createElement('p');cash.textContent=(ar?'\u0625\u062C\u0645\u0627\u0644\u064A \u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0645\u0633\u062C\u0644\u0629 (\u0643\u0644 \u0627\u0644\u062A\u0627\u0631\u064A\u062E): ':'Recorded rent payments (all history): ')+money(result.rentPaid)+(ar?' \u2014 \u0644\u0644\u0645\u0639\u0644\u0648\u0645\u0629 \u0641\u0642\u0637\u061B \u063A\u064A\u0631 \u0645\u0636\u0627\u0641 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0625\u0644\u0649 \u0627\u0644\u062A\u0643\u0627\u0644\u064A\u0641.':' \u2014 reference only; not added again to costs.');root.append(cash);$('reportResult').append(root);
}
// One consistent calendar for entry forms and report filters.
const dateDialog=document.createElement('dialog');dateDialog.id='dateDialog';
dateDialog.innerHTML='<div class="calendar-heading"><h2 id="calendarTitle"></h2><button type="button" id="calendarClose">\xD7</button></div><div class="calendar-navigation"><button type="button" id="calendarPrevious">\u2039</button><select id="calendarMonth"></select><select id="calendarYear"></select><button type="button" id="calendarNext">\u203A</button></div><div class="calendar-weekdays" aria-hidden="true"></div><div class="calendar-days"></div><div class="calendar-footer"><button type="button" id="calendarToday"></button><button type="button" id="calendarClear"></button></div>';
document.body.append(dateDialog);dateDialog.setAttribute('aria-labelledby','calendarTitle');
let activeDateInput=null,calendarMonth=0,calendarYear=0,dateReturnFocus=null;
function localToday(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(type=>parts.find(p=>p.type===type).value).join('-')}
function dateLabel(value){if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(value))return lang==='ar'?'\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0627\u0631\u064A\u062E':'Choose date';return value.slice(8,10)+' / '+value.slice(5,7)+' / '+value.slice(0,4)}
function refreshDateButtons(){document.querySelectorAll('.date-control').forEach(wrapper=>{const input=wrapper.querySelector('input'),button=wrapper.querySelector('button');if(!input||!button)return;button.querySelector('.date-value').textContent=dateLabel(input.value);button.disabled=input.disabled;button.classList.toggle('is-empty',!input.value);const label=input.closest('label')?.firstChild?.textContent||document.querySelector('label[for="'+input.id+'"]')?.textContent||'';button.setAttribute('aria-label',label.trim()+' \xB7 '+dateLabel(input.value));})}
function calendarAllowed(key){return (!activeDateInput?.min||key>=activeDateInput.min)&&(!activeDateInput?.max||key<=activeDateInput.max)}
function chooseCalendarDate(key){if(!activeDateInput||!calendarAllowed(key))return;const input=activeDateInput;input.value=key;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));refreshDateButtons();dateDialog.close()}
function drawCalendar(){
 const ar=lang==='ar';dateDialog.dir=ar?'rtl':'ltr';dateDialog.lang=lang;
 const label=activeDateInput?.closest('label')?.firstChild?.textContent||document.querySelector('label[for="'+activeDateInput?.id+'"]')?.textContent;
 $('calendarTitle').textContent=label?.trim()||(ar?'\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062A\u0627\u0631\u064A\u062E':'Choose date');$('calendarClose').setAttribute('aria-label',ar?'\u0625\u063A\u0644\u0627\u0642':'Close');$('calendarPrevious').setAttribute('aria-label',ar?'\u0627\u0644\u0634\u0647\u0631 \u0627\u0644\u0633\u0627\u0628\u0642':'Previous month');$('calendarNext').setAttribute('aria-label',ar?'\u0627\u0644\u0634\u0647\u0631 \u0627\u0644\u062A\u0627\u0644\u064A':'Next month');$('calendarPrevious').textContent=ar?'\u203A':'\u2039';$('calendarNext').textContent=ar?'\u2039':'\u203A';
 $('calendarMonth').setAttribute('aria-label',ar?'\u0627\u0644\u0634\u0647\u0631':'Month');$('calendarYear').setAttribute('aria-label',ar?'\u0627\u0644\u0633\u0646\u0629':'Year');$('calendarMonth').replaceChildren();for(let month=0;month<12;month++)$('calendarMonth').append(option(String(month),new Intl.DateTimeFormat(ar?'ar-MA':'en-GB',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2024,month,1)))));$('calendarMonth').value=String(calendarMonth);
 $('calendarYear').replaceChildren();const now=Number(localToday().slice(0,4)),first=Math.min(now-20,calendarYear),last=Math.max(now+20,calendarYear);for(let year=first;year<=last;year++)$('calendarYear').append(option(String(year),String(year)));$('calendarYear').value=String(calendarYear);
 const weekdays=dateDialog.querySelector('.calendar-weekdays');weekdays.replaceChildren();for(let day=0;day<7;day++){const cell=document.createElement('span');cell.textContent=new Intl.DateTimeFormat(ar?'ar-MA':'en-GB',{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,8+day)));weekdays.append(cell)}
 const grid=dateDialog.querySelector('.calendar-days');grid.replaceChildren();const offset=(new Date(Date.UTC(calendarYear,calendarMonth,1)).getUTCDay()+6)%7;for(let i=0;i<offset;i++)grid.append(document.createElement('span'));
 const count=new Date(Date.UTC(calendarYear,calendarMonth+1,0)).getUTCDate();for(let day=1;day<=count;day++){const key=calendarYear+'-'+String(calendarMonth+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');const button=document.createElement('button');button.type='button';button.textContent=String(day);button.disabled=!calendarAllowed(key);button.setAttribute('aria-label',new Intl.DateTimeFormat(ar?'ar-MA':'en-GB',{dateStyle:'full',timeZone:'UTC'}).format(new Date(key+'T12:00:00Z')));const selected=activeDateInput?.value===key;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));if(key===localToday())button.setAttribute('aria-current','date');button.onclick=()=>chooseCalendarDate(key);grid.append(button)}
 $('calendarToday').textContent=ar?'\u0627\u0644\u064A\u0648\u0645':'Today';$('calendarToday').disabled=!calendarAllowed(localToday());$('calendarClear').textContent=ar?'\u0645\u0633\u062D \u0627\u0644\u062A\u0627\u0631\u064A\u062E':'Clear';$('calendarClear').hidden=!!activeDateInput?.required;
}
function openDateCalendar(input,button){if(input.disabled)return;activeDateInput=input;dateReturnFocus=button;const value=/^\\d{4}-\\d{2}-\\d{2}$/.test(input.value)?input.value:localToday();calendarYear=Number(value.slice(0,4));calendarMonth=Number(value.slice(5,7))-1;drawCalendar();if(!dateDialog.open)dateDialog.showModal();}
function enhanceDateInputs(){document.querySelectorAll('input[type="date"]').forEach(input=>{if(input.closest('.date-control'))return;const wrapper=document.createElement('div');wrapper.className='date-control';input.before(wrapper);wrapper.append(input);input.tabIndex=-1;input.setAttribute('aria-hidden','true');const button=document.createElement('button');button.type='button';button.className='date-picker-trigger';button.setAttribute('aria-haspopup','dialog');const value=document.createElement('span');value.className='date-value';value.dir='ltr';const icon=document.createElement('span');icon.className='date-icon';icon.setAttribute('aria-hidden','true');icon.textContent='\u25A6';button.append(value,icon);wrapper.append(button);button.onclick=()=>openDateCalendar(input,button);input.addEventListener('invalid',event=>{event.preventDefault();if(!dateDialog.open)openDateCalendar(input,button)});input.addEventListener('change',refreshDateButtons)});refreshDateButtons()}
function shiftCalendar(delta){const date=new Date(Date.UTC(calendarYear,calendarMonth+delta,1));calendarYear=date.getUTCFullYear();calendarMonth=date.getUTCMonth();drawCalendar()}
$('calendarPrevious').onclick=()=>shiftCalendar(-1);$('calendarNext').onclick=()=>shiftCalendar(1);$('calendarMonth').onchange=()=>{calendarMonth=Number($('calendarMonth').value);drawCalendar()};$('calendarYear').onchange=()=>{calendarYear=Number($('calendarYear').value);drawCalendar()};$('calendarClose').onclick=()=>dateDialog.close();$('calendarToday').onclick=()=>chooseCalendarDate(localToday());$('calendarClear').onclick=()=>chooseCalendarDate('');
dateDialog.addEventListener('close',()=>dateReturnFocus?.isConnected&&dateReturnFocus.focus());dateDialog.addEventListener('click',event=>{if(event.target===dateDialog){const box=dateDialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dateDialog.close()}});
document.addEventListener('change',refreshDateButtons);
const beforeDatePickerRender=render;render=function(){beforeDatePickerRender();enhanceDateInputs()};
Object.assign(TEXT.ar,{recordsView:'\u0627\u0644\u062C\u062F\u0627\u0648\u0644'});Object.assign(TEXT.en,{recordsView:'Tables'});Object.defineProperty(GROUPS,'recordsView',{value:[],enumerable:false});
const wc=(a,e)=>lang==='ar'?a:e;
const recordsAccess=document.createElement('button');recordsAccess.id='recordsAccess';recordsAccess.type='button';recordsAccess.className='hidden';document.querySelector('header').append(recordsAccess);
const recordsPanel=document.createElement('section');recordsPanel.id='recordsPanel';recordsPanel.className='hidden';$('reportPanel').after(recordsPanel);
let workspaceData=null,workspaceTab='expense',workspaceLoading=0,workspaceEditing=null,workspaceOriginal={group:'entries',type:'expense'},workspaceFilter='',workspaceLimit=500;
const workspaceTitle=document.createElement('h2'),workspaceHint=document.createElement('p'),workspaceToolbar=document.createElement('div'),workspaceRefresh=document.createElement('button'),workspaceSearch=document.createElement('input'),workspaceTabs=document.createElement('nav'),workspaceStatus=document.createElement('p'),workspaceContent=document.createElement('div');
workspaceToolbar.className='workspace-toolbar';workspaceRefresh.type='button';workspaceSearch.type='search';workspaceSearch.id='workspaceSearch';workspaceTabs.className='workspace-tabs';workspaceTabs.setAttribute('aria-label','Data tables');workspaceStatus.setAttribute('role','status');workspaceContent.className='workspace-content';workspaceToolbar.append(workspaceRefresh,workspaceSearch);recordsPanel.append(workspaceTitle,workspaceHint,workspaceToolbar,workspaceTabs,workspaceStatus,workspaceContent);
let workspaceFarm='',workspaceRound='current';
const workspaceScope=document.createElement('div'),workspaceFarmLabel=document.createElement('label'),workspaceRoundLabel=document.createElement('label'),workspaceFarmSelect=document.createElement('select'),workspaceRoundSelect=document.createElement('select'),workspaceScopeNote=document.createElement('p');
workspaceScope.className='workspace-scope';workspaceFarmSelect.id='workspaceFarm';workspaceRoundSelect.id='workspaceRound';workspaceFarmLabel.htmlFor='workspaceFarm';workspaceRoundLabel.htmlFor='workspaceRound';workspaceScope.append(workspaceFarmLabel,workspaceRoundLabel);workspaceFarmLabel.append(workspaceFarmSelect);workspaceRoundLabel.append(workspaceRoundSelect);workspaceToolbar.before(workspaceScope,workspaceScopeNote);
function workspaceCurrentRound(rounds,farm,today){return rounds.filter(r=>r.farm===farm&&r.start<=today&&(!r.end||r.end>=today)).sort((a,b)=>b.start.localeCompare(a.start)||Number(b.number)-Number(a.number))[0];}
function workspaceScopedRows(rows,farm,round){return rows.filter(r=>r.farm===farm&&(round==='all'||round!==null&&String(r.round)===String(round)));}
workspaceFarmSelect.onchange=()=>{workspaceFarm=workspaceFarmSelect.value;workspaceRound='current';workspaceEditing=null;workspaceFilter='';workspaceSearch.value='';renderWorkspace()};workspaceRoundSelect.onchange=()=>{workspaceRound=workspaceRoundSelect.value;workspaceEditing=null;renderWorkspace()};
const workspaceTabButtons=new Map();
const workspaceTypes=['rentPayment','rounds','sale','mortality','expense','equipment','settings'];
const wsLabels={rentPayment:['\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0643\u0631\u0627\u0621','Rent payments'],rounds:['\u0627\u0644\u062F\u0648\u0631\u0627\u062A','Rounds'],sale:['\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A','Sales'],mortality:['\u0627\u0644\u0646\u0641\u0648\u0642','Mortalities'],expense:['\u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641','Expenses'],equipment:['\u0627\u0644\u0645\u0639\u062F\u0627\u062A','Equipment'],settings:['\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A','Settings']};
const wsFields={date:['\u0627\u0644\u062A\u0627\u0631\u064A\u062E','Date','date'],round:['\u0627\u0644\u062F\u0648\u0631\u0629','Round','round'],category:['\u0627\u0644\u0641\u0626\u0629','Category','category'],label:['\u0627\u0644\u0648\u0635\u0641','Description','text'],worker:['\u0627\u0644\u0639\u0627\u0645\u0644','Worker','worker'],quantity:['\u0627\u0644\u0643\u0645\u064A\u0629 (\u0639\u062F\u062F / \u0643\u063A)','Quantity (count / kg)','number'],amount:['\u0627\u0644\u0645\u0628\u0644\u063A (\u062F\u0631\u0647\u0645)','Amount (MAD)','number'],notes:['\u0645\u0644\u0627\u062D\u0638\u0627\u062A','Notes','text'],birds:['\u0639\u062F\u062F \u0627\u0644\u0637\u064A\u0648\u0631','Bird count','number'],weight:['\u0627\u0644\u0648\u0632\u0646 \u0627\u0644\u062D\u064A (\u0643\u063A)','Live weight (kg)','number'],deaths:['\u0627\u0644\u0646\u0641\u0648\u0642','Deaths','number'],equipmentType:['\u0646\u0648\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A','Equipment type','text'],rentPeriodFrom:['\u0627\u0644\u0641\u062A\u0631\u0629: \u0645\u0646','Period from','date'],rentPeriodThrough:['\u0627\u0644\u0641\u062A\u0631\u0629: \u0625\u0644\u0649','Period through','date'],number:['\u0627\u0644\u062F\u0648\u0631\u0629','Round','readonly'],start:['\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u062A\u062D\u0636\u064A\u0631','Preparation start','date'],end:['\u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u062F\u0648\u0631\u0629','Round end','date'],arrival:['\u0648\u0635\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A','Chicks arrival','date'],chicks:['\u0639\u062F\u062F \u0627\u0644\u0643\u062A\u0627\u0643\u064A\u062A','Chicks placed','number'],annualRent:['\u0627\u0644\u0643\u0631\u0627\u0621 \u0627\u0644\u0633\u0646\u0648\u064A (\u062F\u0631\u0647\u0645)','Annual rent (MAD)','number'],leaseStart:['\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0639\u0642\u062F','Lease start','date'],leaseEnd:['\u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u0639\u0642\u062F','Lease end','date'],name:['\u0627\u0644\u0627\u0633\u0645','Name','text'],dailyPay:['\u0627\u0644\u0623\u062C\u0631\u0629 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u0644\u062A\u0642\u062F\u064A\u0631\u0627\u062A','Daily rate for estimates','number']};
const wsColumns={expense:['date','round','category','label','worker','quantity','amount','notes'],sale:['date','round','birds','weight','amount','notes'],mortality:['date','round','deaths','notes'],equipment:['date','equipmentType','amount','notes'],rentPayment:['date','amount','rentPeriodFrom','rentPeriodThrough','notes'],rounds:['number','start','arrival','chicks','end','notes'],farm:['annualRent','leaseStart','leaseEnd','notes'],worker:['name','dailyPay'],equipmentType:['name']};
function wsCategory(value){return lang==='ar'?(AR[CATS.indexOf(value)]||value):value;}
function wsValue(row,key){const v=row[key];if(key==='category')return wsCategory(v);if(key==='worker')return config?.workers?.find(w=>w.id===v)?.name||v||'\u2014';if(v===null||v===undefined||v==='')return '\u2014';return typeof v==='number'?v.toLocaleString(lang==='ar'?'ar-MA':'en-US',{maximumFractionDigits:2}):String(v);}
function wsCanEdit(kind){return !!config?.permissions?.edit&&(!['farm','worker','equipmentType'].includes(kind)||config?.user?.admin);}
function wsTable(kind,rows){
 const columns=wsColumns[kind],wrap=document.createElement('div'),table=document.createElement('table'),head=document.createElement('thead'),hrow=document.createElement('tr'),body=document.createElement('tbody');wrap.className='workspace-table-scroll';
 const farmColumn=kind!=='equipmentType';const attribution=['expense','sale','mortality','equipment','rentPayment'].includes(kind);
 for(const title of [...(farmColumn?[wc('\u0627\u0644\u0645\u0632\u0631\u0639\u0629','Farm')]:[]),...columns.map(k=>wc(wsFields[k][0],wsFields[k][1])),...(attribution?[wc('\u0623\u0636\u0627\u0641\u0647','Added by')]:[]),wc('\u0627\u0644\u0625\u062C\u0631\u0627\u0621','Action')]){const th=document.createElement('th');th.scope='col';th.textContent=title;hrow.append(th)}head.append(hrow);
 const filtered=rows.filter(r=>!workspaceFilter||Object.values(r).some(v=>String(v??'').toLocaleLowerCase().includes(workspaceFilter.toLocaleLowerCase())));
 for(const row of filtered.slice(0,workspaceLimit)){
  const tr=document.createElement('tr'),editing=workspaceEditing?.kind===kind&&workspaceEditing.id===row.id,inputs={};if(farmColumn){const td=document.createElement('td');td.textContent=row.farm||'';tr.append(td)}
  for(const key of columns){const td=document.createElement('td'),fieldType=wsFields[key][2];if(!editing||fieldType==='readonly')td.textContent=wsValue(row,key);else{const select=['round','category','worker'].includes(fieldType),input=document.createElement(select?'select':'input');input.setAttribute('aria-label',wc(wsFields[key][0],wsFields[key][1]));if(select){input.append(option('',wc('\u0627\u062E\u062A\u0631\u2026','Choose\u2026')));if(fieldType==='round')(config?.rounds||[]).filter(r=>r.farm===row.farm).forEach(r=>input.append(option(String(r.number),String(r.number))));if(fieldType==='category')(config?.categories||[]).forEach(c=>input.append(option(c,wsCategory(c))));if(fieldType==='worker')(config?.workers||[]).filter(w=>w.farm===row.farm).forEach(w=>input.append(option(w.id,w.name)));}else{input.type=fieldType;if(fieldType==='number'){input.min='0';input.step=['chicks','deaths','birds'].includes(key)?'1':'any';}if(fieldType==='text')input.maxLength=key==='notes'?2000:200;}input.value=row[key]??'';inputs[key]=input;td.append(input)}tr.append(td)}
  if(attribution){const td=document.createElement('td');td.textContent=row.createdByName||wc('\u0633\u062C\u0644 \u0633\u0627\u0628\u0642','Existing record');tr.append(td)}
  const action=document.createElement('td');if(editing){const save=document.createElement('button'),cancel=document.createElement('button');save.type=cancel.type='button';save.textContent=wc('\u062D\u0641\u0638','Save');cancel.textContent=wc('\u0625\u0644\u063A\u0627\u0621','Cancel');save.onclick=async()=>{save.disabled=true;cancel.disabled=true;const value={...row};for(const[k,input]of Object.entries(inputs))value[k]=input.value;try{if(kind==='expense'){if(!['Chicks','Feed \u2013 Starter','Feed \u2013 Grower'].includes(value.category))value.quantity='';if(!['Worker wages','Worker bonus'].includes(value.category))value.worker='';if(value.category!=='Other')value.label='';}if(['rounds','farm','worker','equipmentType'].includes(kind))await rpc('saveWorkspace',{...value,kind:kind==='rounds'?'round':kind,requestId:crypto.randomUUID()});else await rpc('saveEntry',{...value,edit:true,requestId:crypto.randomUUID()});workspaceEditing=null;await load();await loadWorkspace();workspaceStatus.textContent=wc('\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u0641\u064A Google Sheets.','Saved to Google Sheets.')}catch(e){workspaceStatus.textContent=e.message;save.disabled=false;cancel.disabled=false}};cancel.onclick=()=>{workspaceEditing=null;renderWorkspace()};action.append(save,cancel);}else if(wsCanEdit(kind==='rounds'?'round':kind)){const edit=document.createElement('button');edit.type='button';edit.textContent=wc('\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062E\u0627\u0646\u0627\u062A','Edit cells');edit.onclick=()=>{workspaceEditing={kind,id:row.id};renderWorkspace()};action.append(edit)}else action.textContent=wc('\u0644\u0644\u0639\u0631\u0636 \u0641\u0642\u0637','View only');tr.append(action);body.append(tr);
  if(editing&&kind==='expense'){const sync=()=>{const c=inputs.category.value;if(inputs.quantity)inputs.quantity.disabled=!['Chicks','Feed \u2013 Starter','Feed \u2013 Grower'].includes(c);if(inputs.worker)inputs.worker.disabled=!['Worker wages','Worker bonus'].includes(c);if(inputs.label)inputs.label.disabled=c!=='Other';};inputs.category.onchange=sync;sync();}
 }
 if(!filtered.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=hrow.children.length;td.textContent=wc('\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u062C\u062F\u0648\u0644 \u0628\u0639\u062F.','No records in this table yet.');tr.append(td);body.append(tr)}
 for(const tr of body.children)for(const [i,td]of [...tr.children].entries())if(!td.colSpan||td.colSpan===1)td.dataset.label=hrow.children[i]?.textContent||'';
 table.append(head,body);wrap.append(table);if(filtered.length>workspaceLimit){const more=document.createElement('button');more.type='button';more.textContent=wc('\u0639\u0631\u0636 \u0627\u0644\u0645\u0632\u064A\u062F','Show more');more.onclick=()=>{workspaceLimit+=500;renderWorkspace()};wrap.append(more)}return wrap;
}
function wsPartnerTable(group){
 const block=document.createElement('div'),heading=document.createElement('h3'),table=document.createElement('table'),body=document.createElement('tbody'),inputs=[];heading.textContent=wc('\u0634\u0631\u0643\u0627\u0621 \u0627\u0644\u0623\u0631\u0628\u0627\u062D \u2014 ','Profit partners \u2014 ')+group.farm;block.append(heading);const hint=document.createElement('p');hint.textContent=wc('\u0627\u0644\u062D\u0635\u0635 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u062A\u064F\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u062C\u0645\u064A\u0639 \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631\u060C \u0628\u0645\u0627 \u0641\u064A\u0647\u0627 \u0627\u0644\u062F\u0648\u0631\u0627\u062A \u0627\u0644\u0633\u0627\u0628\u0642\u0629. \u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 100%.','Current shares apply to all reports, including past rounds. Shares must total 100%.');block.append(hint);group.rows.forEach((p,i)=>{const tr=document.createElement('tr'),name=document.createElement('td'),share=document.createElement('td');if(config?.user?.admin){const ni=document.createElement('input'),si=document.createElement('input');ni.value=p.name;ni.maxLength=100;ni.setAttribute('aria-label',wc('\u0627\u0633\u0645 \u0627\u0644\u0634\u0631\u064A\u0643 ','Partner name ')+(i+1));si.type='number';si.min=0;si.max=100;si.step='.01';si.value=String(Math.round(p.share*10000)/100);si.setAttribute('aria-label',wc('\u0627\u0644\u062D\u0635\u0629 (%)','Share (%)'));name.append(ni);share.append(si);inputs.push({name:ni,share:si})}else{name.textContent=p.name;share.textContent=p.share*100+'%'}tr.append(name,share);body.append(tr)});table.append(body);block.append(table);if(config?.user?.admin){const save=document.createElement('button');save.type='button';save.textContent=wc('\u062D\u0641\u0638 \u062D\u0635\u0635 \u0627\u0644\u0634\u0631\u0643\u0627\u0621','Save partner shares');save.onclick=async()=>{save.disabled=true;try{await rpc('savePartnerSettings',{farm:group.farm,partners:inputs.map(p=>({name:p.name.value,share:Number(p.share.value)/100})),expectedRevision:group.expectedRevision,requestId:crypto.randomUUID()});await loadWorkspace();workspaceStatus.textContent=wc('\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0634\u0631\u0643\u0627\u0621.','Partners saved.')}catch(e){workspaceStatus.textContent=e.message;save.disabled=false}};block.append(save)}return block;
}
function renderWorkspace(){
 recordsAccess.textContent=group==='recordsView'?wc('\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u062A\u0633\u062C\u064A\u0644','Back to entry'):wc('\u0627\u0644\u062C\u062F\u0627\u0648\u0644','Tables');workspaceTitle.textContent=wc('\u062C\u062F\u0627\u0648\u0644 \u0627\u0644\u0645\u0632\u0631\u0639\u0629','Farm tables');workspaceHint.textContent=wc('\u0646\u0641\u0633 \u0628\u064A\u0627\u0646\u0627\u062A Google Sheets. \u0627\u0641\u062A\u062D \u0623\u064A \u062A\u0628\u0648\u064A\u0628 \u0644\u0639\u0631\u0636 \u062C\u062F\u0648\u0644\u0647 \u0645\u0628\u0627\u0634\u0631\u0629\u061B \u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u062D\u0633\u0628 \u0635\u0644\u0627\u062D\u064A\u0627\u062A\u0643.','The same Google Sheets data. Open any tab to see its table; editing follows your permissions.');workspaceRefresh.textContent=wc('\u062A\u062D\u062F\u064A\u062B \u0645\u0646 Google Sheets','Refresh from Google Sheets');workspaceSearch.placeholder=wc('\u0628\u062D\u062B \u0627\u062E\u062A\u064A\u0627\u0631\u064A \u0641\u064A \u0627\u0644\u062C\u062F\u0648\u0644\u2026','Optional table search\u2026');workspaceSearch.setAttribute('aria-label',wc('\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u062C\u062F\u0648\u0644','Search table'));for(const tab of workspaceTypes){let button=workspaceTabButtons.get(tab);if(!button){button=document.createElement('button');button.type='button';button.onclick=()=>{workspaceTab=tab;workspaceEditing=null;workspaceLimit=500;workspaceSearch.value='';workspaceFilter='';renderWorkspace()};workspaceTabButtons.set(tab,button);workspaceTabs.append(button)}button.textContent=wc(...wsLabels[tab]);button.setAttribute('aria-pressed',String(workspaceTab===tab));}workspaceContent.replaceChildren();if(!workspaceData)return;
 const farmNames=workspaceData.farms.map(f=>f.farm);if(!farmNames.includes(workspaceFarm)){workspaceFarm=farmNames.includes($('farm').value)?$('farm').value:farmNames[0]||'';workspaceRound='current';}
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Casablanca'}).format(new Date()),current=workspaceCurrentRound(workspaceData.rounds,workspaceFarm,today);
 workspaceFarmLabel.firstChild?.nodeType===3&&workspaceFarmLabel.firstChild.remove();workspaceFarmLabel.prepend(document.createTextNode(wc('\u0627\u0644\u0645\u0632\u0631\u0639\u0629','Farm')));workspaceRoundLabel.firstChild?.nodeType===3&&workspaceRoundLabel.firstChild.remove();workspaceRoundLabel.prepend(document.createTextNode(wc('\u0627\u0644\u062F\u0648\u0631\u0629','Round')));
 workspaceFarmSelect.replaceChildren(...farmNames.map(f=>option(f,f)));workspaceFarmSelect.value=workspaceFarm;
 workspaceRoundSelect.replaceChildren(option('current',wc('\u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629','Current round')+(current?' \xB7 '+current.number:wc(' \u2014 \u0644\u0627 \u062A\u0648\u062C\u062F \u062F\u0648\u0631\u0629 \u062D\u0627\u0644\u064A\u0629',' \u2014 No current round'))),option('all',wc('\u062C\u0645\u064A\u0639 \u0627\u0644\u062F\u0648\u0631\u0627\u062A','All rounds')),...workspaceData.rounds.filter(r=>r.farm===workspaceFarm).sort((a,b)=>Number(b.number)-Number(a.number)).map(r=>option(String(r.number),wc('\u0627\u0644\u062F\u0648\u0631\u0629 ','Round ')+r.number)));workspaceRoundSelect.value=workspaceRound;
 const roundScoped=['expense','sale','mortality'].includes(workspaceTab);workspaceRoundLabel.classList.toggle('hidden',!roundScoped);workspaceScopeNote.textContent=roundScoped?wc('\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0648\u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u062A\u064A\u0646 \u0641\u0642\u0637.','Only records for the selected farm and round.'):workspaceTab==='equipment'?wc('\u0645\u0639\u062F\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629\u061B \u0645\u0634\u062A\u0631\u0643\u0629 \u0628\u064A\u0646 \u0627\u0644\u062F\u0648\u0631\u0627\u062A.','Equipment for the selected farm; shared across rounds.'):workspaceTab==='rentPayment'?wc('\u062F\u0641\u0639\u0627\u062A \u0643\u0631\u0627\u0621 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629\u061B \u063A\u064A\u0631 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u062F\u0648\u0631\u0629 \u0648\u0627\u062D\u062F\u0629.','Rent payments for the selected farm; not tied to one round.'):wc('\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629.','Data for the selected farm.');
 if(workspaceTab==='settings'){
  for(const[k,label,rows]of [['farm',wc('\u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0648\u0627\u0644\u0643\u0631\u0627\u0621 \u0648\u0627\u0644\u0639\u0642\u062F','Farm, rent and lease'),workspaceData.farms.filter(r=>r.farm===workspaceFarm)],['worker',wc('\u0627\u0644\u0639\u0645\u0627\u0644 \u0648\u0623\u0633\u0639\u0627\u0631 \u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0623\u062C\u0648\u0631','Workers and wage estimate rates'),workspaceData.workers.filter(r=>r.farm===workspaceFarm)],['equipmentType',wc('\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0645\u0639\u062F\u0627\u062A','Equipment types'),workspaceData.equipmentTypes]]){const heading=document.createElement('h3');heading.textContent=label;workspaceContent.append(heading,wsTable(k,rows));}for(const group of workspaceData.partners.filter(r=>r.farm===workspaceFarm))workspaceContent.append(wsPartnerTable(group));
 }else{const selectedRound=workspaceRound==='current'?(current?.number??null):workspaceRound;const rows=workspaceTab==='rounds'?workspaceData.rounds.filter(r=>r.farm===workspaceFarm):workspaceScopedRows(workspaceData.records.filter(r=>r.type===workspaceTab),workspaceFarm,roundScoped?selectedRound:'all');workspaceContent.append(wsTable(workspaceTab,rows));}
}
async function loadWorkspace(){const token=++workspaceLoading;workspaceStatus.textContent=wc('\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u062C\u062F\u0627\u0648\u0644 \u0645\u0646 Google Sheets\u2026','Loading tables from Google Sheets\u2026');workspaceRefresh.disabled=true;try{const result=await rpc('getWorkspace');if(token!==workspaceLoading)return;workspaceData=result;workspaceStatus.textContent=wc('\u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u062B: ','Last refreshed: ')+new Date(result.loadedAt).toLocaleTimeString(lang==='ar'?'ar-MA':'en-GB',{hour:'2-digit',minute:'2-digit'});renderWorkspace()}catch(e){if(token===workspaceLoading)workspaceStatus.textContent=e.message}finally{if(token===workspaceLoading)workspaceRefresh.disabled=false}}
workspaceRefresh.onclick=()=>{workspaceEditing=null;loadWorkspace()};workspaceSearch.oninput=()=>{workspaceFilter=workspaceSearch.value;workspaceLimit=500;workspaceEditing=null;renderWorkspace()};
recordsAccess.onclick=()=>{if(group==='recordsView'){group=workspaceOriginal.group;type=workspaceOriginal.type;}else{workspaceOriginal={group,type};group='recordsView';type=undefined;}render();if(group==='recordsView')loadWorkspace();window.scrollTo({top:0,behavior:'smooth'})};
const beforeWorkspaceRender=render;render=function(){beforeWorkspaceRender();const active=group==='recordsView';document.body.classList.toggle('workspace-screen',active);recordsAccess.classList.toggle('hidden',!config?.connected||!config?.permissions?.view);recordsAccess.setAttribute('aria-pressed',String(active));recordsPanel.classList.toggle('hidden',!active);if(active){$('entryPanel').classList.add('hidden');$('farmSetupNotice').classList.add('hidden')}renderWorkspace()};
const workspaceResponsiveStyle=document.createElement('style');workspaceResponsiveStyle.textContent=\`
body:not(.auth-screen) header{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto auto;gap:12px!important;align-items:center;padding:14px 20px!important;position:relative;z-index:10}
body:not(.auth-screen) header .brand{min-width:0;grid-column:1;grid-row:1}
body:not(.auth-screen) header #recordsAccess{grid-column:2;grid-row:1;width:auto;white-space:nowrap;font-size:14px;padding:10px 16px}
body:not(.auth-screen) header #language{grid-column:3;grid-row:1;width:auto}
body:not(.auth-screen) header #accountMenu{grid-column:4;grid-row:1}
body:not(.auth-screen) #accountMenu>summary{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;padding:10px 16px;min-height:44px}
body:not(.auth-screen) .account-menu-body{top:calc(100% + 16px);width:min(300px,calc(100vw - 40px));padding:16px}
body:not(.auth-screen) #identity{display:flex!important;flex-direction:column;align-items:stretch;gap:5px;text-align:start;white-space:normal}
body:not(.auth-screen) #identity small{display:block;direction:ltr;text-align:start;font-size:12px;line-height:1.6}
body:not(.auth-screen) .account-menu-body button{min-height:44px;border:0;margin:6px 0;background:transparent}
body:not(.auth-screen) .account-menu-body button:hover{background:#eef2e9}
.workspace-tabs{flex-wrap:wrap!important;overflow:visible!important;gap:6px!important}.workspace-tabs button{padding:10px 15px!important}
.workspace-content table{min-width:0!important;table-layout:fixed}.workspace-content td,.workspace-content th{min-width:0!important;overflow-wrap:anywhere;padding:10px!important;font-size:14px}.workspace-content td input,.workspace-content td select{min-width:0!important;width:100%}.workspace-content td button{min-width:0!important;width:auto!important;padding:8px 12px}.workspace-content td:last-child{min-width:90px}
@media(max-width:1100px){.workspace-table-scroll{max-height:none!important;overflow:visible!important;border:0!important;border-radius:0!important}.workspace-table-scroll table,.workspace-table-scroll tbody{display:block;width:100%}.workspace-table-scroll thead{display:none}.workspace-table-scroll tbody{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px}.workspace-table-scroll tr{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;border:1px solid #e0e7dc;border-radius:18px;background:#fffefa;padding:14px;min-width:0}.workspace-table-scroll td{display:flex;flex-direction:column;gap:6px;background:transparent!important;border:0!important;padding:10px 0!important;min-width:0}.workspace-table-scroll td:before{content:attr(data-label);font-size:12px;color:#62786d;font-weight:500}.workspace-table-scroll td:last-child{grid-column:1/-1;flex-direction:row;border-top:1px solid #e4e9df!important;padding-top:12px!important}.workspace-table-scroll td:last-child:before{display:none}.workspace-table-scroll td[colspan]{grid-column:1/-1}.workspace-table-scroll td[colspan]:before{display:none}}
@media(max-width:600px){body:not(.auth-screen) header{grid-template-columns:1fr auto auto;gap:8px!important;padding:12px 16px!important}body:not(.auth-screen) header .brand{grid-column:1/3;grid-row:1!important}body:not(.auth-screen) header #accountMenu{grid-column:3;grid-row:1}body:not(.auth-screen) header #recordsAccess{grid-column:1/3;grid-row:2;justify-self:start}body:not(.auth-screen) header #language{grid-column:3;grid-row:2}#recordsPanel{padding:18px!important}.workspace-tabs button{flex:1 0 auto}.workspace-toolbar{gap:10px}.workspace-table-scroll tbody{grid-template-columns:1fr}body:not(.auth-screen) header .brand{flex-basis:auto!important}}
\`;document.head.append(workspaceResponsiveStyle);
const workspaceStyle=document.createElement('style');workspaceStyle.textContent='body.workspace-screen main{max-width:1500px}body.workspace-screen #groups,body.workspace-screen #status,body.workspace-screen #setup,body.workspace-screen .queue-panel,body.workspace-screen footer,body.workspace-screen #offlineHelp{display:none!important}#recordsAccess{min-height:44px;border:0;border-radius:999px;padding:8px 16px;background:#edf2e8;color:#194e3e}#recordsPanel{padding:24px;border-radius:24px;background:#fffefa}.workspace-toolbar{display:flex;gap:12px;align-items:center;margin:18px 0}.workspace-toolbar button{width:auto;white-space:nowrap}.workspace-toolbar input{flex:1;min-width:160px}.workspace-tabs{display:flex;gap:8px;overflow-x:auto;margin:20px 0;padding:6px}.workspace-tabs button{width:auto;min-height:44px;white-space:nowrap;padding:10px 20px;border:0;border-radius:999px;background:#eef2e9}.workspace-tabs button[aria-pressed=true]{background:#194e3e;color:white}.workspace-table-scroll{overflow:auto;max-height:65vh;border:1px solid #e0e7dc;border-radius:16px;margin:14px 0 28px}.workspace-content table{width:100%;min-width:850px;border-collapse:separate;border-spacing:0}.workspace-content th{position:sticky;top:0;z-index:1;background:#eaf0e5;text-align:start;padding:12px}.workspace-content td{padding:12px;text-align:start;border-bottom:1px solid #e4e9df;vertical-align:top;min-width:110px}.workspace-content tr:nth-child(even) td{background:#f7f9f3}.workspace-content td input,.workspace-content td select{min-width:135px}.workspace-content td button{min-width:100px;min-height:44px;margin-bottom:6px}.workspace-content h3{margin-top:30px}body.workspace-screen #recordsPanel{margin-top:22px}@media(max-width:640px){.workspace-toolbar{flex-direction:column;align-items:stretch}.workspace-toolbar button{width:100%}#recordsPanel{padding:16px}}@media(max-width:520px){body.workspace-screen header{flex-wrap:wrap;gap:6px 12px}body.workspace-screen header .brand{flex:1 0 100%}}@media print{#recordsPanel,#recordsAccess{display:none!important}}';document.head.append(workspaceStyle);\r
\r

// Keep workspace colors together, after the structural rules, to avoid competing surfaces.
const workspacePalette=document.createElement('style');workspacePalette.textContent=\`
html:has(body.workspace-screen){background:#bfcbbf}
body.workspace-screen{background:#bfcbbf;color:#183c33;min-height:100vh}
body.workspace-screen main{padding-top:24px;padding-bottom:48px}
body.workspace-screen header{background:#f7f8f2!important;border:1px solid #aabaaa;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
body.workspace-screen #recordsPanel{background:#fbfcf7;border:1px solid #aabaaa;box-shadow:none;margin-top:20px;border-radius:24px}
body.workspace-screen .workspace-tabs{border-bottom:1px solid #dce3d7;padding:0 0 16px;margin:20px 0 12px}
body.workspace-screen .workspace-tabs button{background:#e9eee4;color:#365543}
body.workspace-screen .workspace-tabs button[aria-pressed=true]{background:#194e3e;color:#fff}
body.workspace-screen #recordsAccess{background:#194e3e;color:#fff}
body.workspace-screen .workspace-table-scroll{background:#fffefa;border-color:#d8e0d2;border-radius:14px;box-shadow:none}
body.workspace-screen .workspace-content th{background:#e8eee1;color:#294c3a}
body.workspace-screen .workspace-content td{border-color:#e6ebdf}
body.workspace-screen .workspace-content tr:nth-child(even) td{background:#f5f7f0}
body.workspace-screen .workspace-toolbar input{background:#edf1e8;border:1px solid #dce3d5}
body.workspace-screen .workspace-toolbar button{background:#fffefa;border:1px solid #cbd7c5}
@media(max-width:1100px){body.workspace-screen .workspace-table-scroll{background:transparent}body.workspace-screen .workspace-table-scroll tr{background:#fffefa;border-color:#d8e0d2}body.workspace-screen .workspace-content tr:nth-child(even) td{background:transparent}}
@media(max-width:600px){body.workspace-screen main{padding:16px 12px 32px}body.workspace-screen #recordsPanel{border-radius:20px;margin-top:16px}body.workspace-screen header{border-radius:20px}}
\`;document.head.append(workspacePalette);\r

const workspaceScopeStyle=document.createElement('style');workspaceScopeStyle.textContent='.workspace-scope{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;max-width:720px}.workspace-scope label{margin:12px 0 0!important;display:block;min-width:0}.workspace-scope select{margin-top:8px;min-width:0;max-width:100%}.workspace-scope+p{font-size:13px;margin:10px 0}.workspace-scope .hidden{display:none!important}@media(max-width:600px){.workspace-scope{grid-template-columns:1fr;gap:0}}';document.head.append(workspaceScopeStyle);\r

// Opt-in device measurements only; nothing is sent or stored remotely.
if(new URLSearchParams(location.search).has('layoutDebug')){
 const box=document.createElement('pre');box.id='layoutDebug';box.dir='ltr';box.style.cssText='position:fixed;z-index:99999;left:8px;right:8px;bottom:8px;max-height:36vh;overflow:auto;margin:0;padding:10px;background:#10291ff2;color:white;border:1px solid white;border-radius:10px;font:11px/1.5 monospace;text-align:left;white-space:pre-wrap;pointer-events:none';document.body.append(box);
 const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scroll:e.scrollWidth,dir:c.direction,pad:c.paddingInline}};
 const inspect=()=>{const vv=visualViewport,wide=[...document.querySelectorAll('body *')].filter(e=>e!==box&&!e.closest('#layoutDebug')&&e.getClientRects().length&&getComputedStyle(e).position!=='fixed').map(e=>({e,r:e.getBoundingClientRect()})).filter(x=>x.r.left< -1||x.r.right>innerWidth+1).slice(0,4).map(x=>({node:x.e.id||x.e.className||x.e.tagName,left:Math.round(x.r.left),right:Math.round(x.r.right)}));box.textContent=JSON.stringify({build:'device-audit-1',tab:workspaceTab,inner:innerWidth,client:document.documentElement.clientWidth,doc:document.documentElement.scrollWidth,scrollX:Math.round(scrollX),visual:vv?{width:Math.round(vv.width),offset:Math.round(vv.offsetLeft),scale:vv.scale}:null,html:rect(document.documentElement),body:rect(document.body),main:rect(document.querySelector('main')),panel:rect(recordsPanel),scope:rect(workspaceScope),wide})};
 let diagnosticPending=false;const schedule=()=>{if(diagnosticPending)return;diagnosticPending=true;setTimeout(()=>{diagnosticPending=false;inspect()},250)};
 new MutationObserver(schedule).observe(recordsPanel,{childList:true,subtree:true,attributes:true});addEventListener('resize',schedule);addEventListener('scroll',schedule,{passive:true});visualViewport?.addEventListener('resize',schedule);visualViewport?.addEventListener('scroll',schedule);inspect();
}\r
\r
\r
\r

// Small spacing adjustment confined to the title-to-farm area.
const workspaceTitleSpacing=document.createElement('style');workspaceTitleSpacing.textContent='#recordsPanel>h2{margin-bottom:4px}#recordsPanel>h2+p{margin:6px 0 8px;line-height:1.6}.workspace-scope label{margin-top:6px!important}';document.head.append(workspaceTitleSpacing);\r
let authView='choice';
const AUTH_COPY={ar:{choice:['\u0623\u0647\u0644\u0627\u064B \u0628\u0643','\u0633\u062C\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0632\u0631\u0639\u062A\u0643.'],signin:['\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644','\u0623\u062F\u062E\u0644 \u0628\u0631\u064A\u062F\u0643 \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631.'],signup:['\u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628','\u0627\u0628\u062F\u0623 \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0628\u0631\u064A\u062F\u0643 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A.'],reset:['\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631','\u0633\u0646\u0631\u0633\u0644 \u0644\u0643 \u0631\u0627\u0628\u0637\u0627\u064B \u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u062C\u062F\u064A\u062F\u0629.'],verify:['\u062A\u062D\u0642\u0642 \u0645\u0646 \u0628\u0631\u064A\u062F\u0643','\u0627\u0641\u062A\u062D \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0639\u064A\u0644\u060C \u062B\u0645 \u0639\u062F \u0625\u0644\u0649 \u0647\u0646\u0627.'],google:'\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0639 Google',email:'\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0628\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A',emailLabel:'\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A',password:'\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631',minimum:'12 \u062D\u0631\u0641\u0627\u064B \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644',submit:'\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644',create:'\u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628',forgot:'\u0646\u0633\u064A\u062A \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631\u061F',resetAction:'\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0627\u0628\u0637',back:'\u0631\u062C\u0648\u0639',verified:'\u062A\u0645 \u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0628\u0631\u064A\u062F',resend:'\u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0639\u064A\u0644',working:'\u062C\u0627\u0631 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629\u2026',signout:'\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C',googleFailed:'\u062A\u0639\u0630\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0639\u0628\u0631 Google. \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.',domainFailed:'\u062A\u0633\u062C\u064A\u0644 Google \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0647\u0630\u0627 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0628\u0639\u062F.',signInFailed:'\u062A\u0639\u0630\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631.',signUpFailed:'\u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062D\u0633\u0627\u0628. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0628\u0631\u064A\u062F\u0643 \u0648\u0627\u062E\u062A\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0645\u0646 12 \u062D\u0631\u0641\u0627\u064B \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.',resetSent:'\u0625\u0630\u0627 \u0643\u0627\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0645\u0633\u062C\u0644\u0627\u064B\u060C \u0641\u0633\u062A\u0635\u0644\u0643 \u0631\u0633\u0627\u0644\u0629 \u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631.',verifySent:'\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0639\u064A\u0644. \u0631\u0627\u062C\u0639 \u0628\u0631\u064A\u062F\u0643.',notVerified:'\u0627\u0644\u0628\u0631\u064A\u062F \u0644\u0645 \u064A\u062A\u0645 \u062A\u0641\u0639\u064A\u0644\u0647 \u0628\u0639\u062F. \u0627\u0641\u062A\u062D \u0631\u0627\u0628\u0637 \u0627\u0644\u062A\u0641\u0639\u064A\u0644 \u0623\u0648\u0644\u0627\u064B.',failed:'\u062A\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0637\u0644\u0628. \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.',loading:'\u062C\u0627\u0631 \u062A\u062C\u0647\u064A\u0632 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644\u2026',loadFailed:'\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644. \u0623\u0639\u062F \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0635\u0641\u062D\u0629.'},en:{choice:['Welcome back','Sign in to your farm.'],signin:['Sign in','Enter your email and password.'],signup:['Create account','Get started with your email address.'],reset:['Reset password','We\u2019ll email you a link to choose a new password.'],verify:['Check your email','Open the verification email, then return here.'],google:'Continue with Google',email:'Continue with email',emailLabel:'Email address',password:'Password',minimum:'At least 12 characters',submit:'Sign in',create:'Create account',forgot:'Forgot password?',resetAction:'Send reset link',back:'Back',verified:'I\u2019ve verified my email',resend:'Resend verification email',working:'Connecting\u2026',signout:'Sign out',googleFailed:'Could not sign in with Google. Try again.',domainFailed:'Google sign-in is not configured for this address yet.',signInFailed:'Could not sign in. Check your email and password.',signUpFailed:'Could not create an account. Check your email and use at least 12 characters.',resetSent:'If that email has an account, a password reset link is on its way.',verifySent:'Verification email sent. Check your inbox.',notVerified:'Your email is not verified yet. Open the verification link first.',failed:'Could not complete the request. Try again.',loading:'Preparing sign-in\u2026',loadFailed:'Could not load sign-in. Reload this page.'}};
const authText=k=>AUTH_COPY[lang][k];
function renderAuth(){
 const copy=AUTH_COPY[lang],titles=copy[authView];$('authTitle').textContent=titles[0];$('authSubtitle').textContent=titles[1];
 const email=['signin','signup','reset'].includes(authView);$('authChoices').classList.toggle('hidden',authView!=='choice');$('authEmail').classList.toggle('hidden',!email);$('authVerify').classList.toggle('hidden',authView!=='verify');$('authBack').classList.toggle('hidden',authView==='choice'||authView==='verify');$('authPassword').classList.toggle('hidden',authView==='reset');$('loginPassword').required=authView!=='reset';$('loginPassword').autocomplete=authView==='signup'?'new-password':'current-password';$('passwordHint').classList.toggle('hidden',authView!=='signup');$('createAccount').classList.toggle('hidden',authView!=='signin');$('resetPassword').classList.toggle('hidden',authView!=='signin');
 const labels={googleSignIn:'google',emailContinue:'email',loginEmailLabel:'emailLabel',loginPasswordLabel:'password',passwordHint:'minimum',createAccount:'create',resetPassword:'forgot',authBack:'back',verificationDone:'verified',verifyAgain:'resend',signOut:'signout'};Object.entries(labels).forEach(([id,key])=>$(id).textContent=copy[key]);$('authSubmit').textContent=authView==='signup'?copy.create:authView==='reset'?copy.resetAction:copy.submit;
}
function setAuthView(view){authView=view;$('loginPassword').value='';$('loginStatus').textContent='';renderAuth();}
function showAuth(user){document.body.classList.add('auth-screen');document.querySelectorAll('main > :not(header):not(#loginPanel)').forEach(e=>e.classList.add('auth-hidden'));$('signOut').classList.add('hidden');$('loginPanel').classList.remove('hidden');if(user){$('verifyEmailAddress').textContent=user.email||'';authView='verify'}renderAuth();}
async function enterApp(){document.body.classList.remove('auth-screen');$('loginPanel').classList.add('hidden');document.querySelectorAll('.auth-hidden').forEach(e=>e.classList.remove('auth-hidden'));$('signOut').classList.remove('hidden');await load();}
const authLanguageChange=$('language').onclick;$('language').onclick=()=>{authLanguageChange();renderAuth()};
async function startAuthentication(){
 showAuth(null);$('googleSignIn').disabled=true;$('emailContinue').disabled=true;$('loginStatus').textContent=authText('loading');
 try{
 const response=await fetch('/auth/config');if(!response.ok)throw Error();const cfg=await response.json();if(!cfg.enabled){document.body.classList.remove('auth-screen');$('loginPanel').classList.add('hidden');document.querySelectorAll('.auth-hidden').forEach(e=>e.classList.remove('auth-hidden'));await load();return}
 const appSdk=await import('https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js');
 const sdk=await import('https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js');
 const auth=sdk.getAuth(appSdk.initializeApp(cfg));window.trackerAuth=auth;const status=$('loginStatus');
 $('emailContinue').onclick=()=>setAuthView('signin');$('createAccount').onclick=()=>setAuthView('signup');$('resetPassword').onclick=()=>setAuthView('reset');$('authBack').onclick=()=>setAuthView(authView==='signin'?'choice':'signin');
 $('googleSignIn').onclick=async()=>{const button=$('googleSignIn');button.disabled=true;button.textContent=authText('working');status.textContent='';try{const provider=new sdk.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await sdk.signInWithPopup(auth,provider);}catch(e){status.textContent=['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code)?'':authText(e.code==='auth/unauthorized-domain'?'domainFailed':'googleFailed');}finally{button.disabled=false;renderAuth()}};
 $('loginForm').onsubmit=async e=>{e.preventDefault();const button=$('authSubmit');if(button.disabled)return;button.disabled=true;button.textContent=authText('working');status.textContent='';const mode=authView;try{const email=$('loginEmail').value.trim();if(mode==='reset'){await sdk.sendPasswordResetEmail(auth,email);status.textContent=authText('resetSent');}else if(mode==='signup'){const result=await sdk.createUserWithEmailAndPassword(auth,email,$('loginPassword').value);$('loginPassword').value='';showAuth(result.user);await sdk.sendEmailVerification(result.user);status.textContent=authText('verifySent');}else{await sdk.signInWithEmailAndPassword(auth,email,$('loginPassword').value);$('loginPassword').value='';}}catch{status.textContent=authText(mode==='signup'?'signUpFailed':mode==='reset'?'failed':'signInFailed')}finally{button.disabled=false;renderAuth()}};
 $('verifyAgain').onclick=async()=>{try{if(auth.currentUser)await sdk.sendEmailVerification(auth.currentUser);status.textContent=authText('verifySent')}catch{status.textContent=authText('failed')}};
 $('verificationDone').onclick=async()=>{try{await auth.currentUser?.reload();await auth.currentUser?.getIdToken(true);if(auth.currentUser?.emailVerified)await enterApp();else status.textContent=authText('notVerified')}catch{status.textContent=authText('failed')}};
 $('signOut').onclick=async()=>{await sdk.signOut(auth);location.reload()};
 $('googleSignIn').disabled=false;$('emailContinue').disabled=false;
 sdk.onAuthStateChanged(auth,async user=>{status.textContent='';if(user?.emailVerified)await enterApp();else{if(!user)authView='choice';showAuth(user)}});
 }catch{$('loginPanel').classList.remove('hidden');$('loginStatus').textContent=authText('loadFailed');}
}
startAuthentication();\r

<\/script></body></html>
`;
var SCHEMA_SQL = "CREATE TABLE IF NOT EXISTS members(email TEXT PRIMARY KEY,name TEXT NOT NULL,permissions TEXT NOT NULL,disabled INTEGER NOT NULL DEFAULT 0);\nCREATE TABLE IF NOT EXISTS metadata(id TEXT PRIMARY KEY,table_name TEXT NOT NULL,created_by TEXT NOT NULL,created_name TEXT NOT NULL,created_at TEXT NOT NULL,updated_by TEXT NOT NULL,updated_name TEXT NOT NULL,updated_at TEXT NOT NULL,revision INTEGER NOT NULL,deleted_at TEXT,before_delete TEXT);\nCREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,actor TEXT NOT NULL,actor_name TEXT NOT NULL,operation TEXT NOT NULL,record_id TEXT NOT NULL,at TEXT NOT NULL,before_json TEXT,after_json TEXT);\nCREATE TABLE IF NOT EXISTS locks(name TEXT PRIMARY KEY,token TEXT NOT NULL,expires INTEGER NOT NULL);\nCREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY,actor TEXT NOT NULL,actor_name TEXT NOT NULL,operation TEXT NOT NULL,writes_json TEXT NOT NULL,metadata_json TEXT NOT NULL,state TEXT NOT NULL,at TEXT NOT NULL);\nCREATE TABLE IF NOT EXISTS settings(name TEXT PRIMARY KEY,value TEXT NOT NULL);\nCREATE TABLE IF NOT EXISTS sheet_tabs(title TEXT PRIMARY KEY,sheet_id INTEGER,rows TEXT NOT NULL);\nCREATE TABLE IF NOT EXISTS mirror(seq INTEGER PRIMARY KEY AUTOINCREMENT,spreadsheet TEXT NOT NULL,body TEXT NOT NULL,at TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,last_error TEXT,state TEXT NOT NULL DEFAULT 'pending');\n";
var EMPTY = createCore({}, /* @__PURE__ */ new Set());
var schema = EMPTY.schema;
var tabs = EMPTY.tabs;
var TYPES = { workerPayment: "Worker Payments", farmSetup: "Farms", rentPayment: "Rent Payments", expense: "Expenses", sale: "Sales", mortality: "Mortality", equipment: "Equipment", workerBonus: "Worker Bonuses", overhead: "Overhead Rates", workerPay: "Worker Pay", start: "Rounds", arrival: "Rounds", close: "Rounds", workerName: "Workers", equipmentType: "Equipment Types" };
var json = /* @__PURE__ */ __name((data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }), "json");
var memberList = /* @__PURE__ */ __name(async (db) => (await db.prepare("SELECT * FROM members").all()).results.map((r) => ({ ...r, disabled: !!r.disabled, permissions: JSON.parse(r.permissions) })), "memberList");
var initialized;
async function init(db) {
  if (!db) throw Error("DATABASE_CONNECTION_REQUIRED");
  initialized ??= db.exec(SCHEMA_SQL).catch((e) => {
    initialized = null;
    throw e;
  });
  await initialized;
}
__name(init, "init");
function actor(identity, members, action) {
  return authorize({ verified: true, email: identity.email, name: identity.name }, members, action);
}
__name(actor, "actor");
async function acquire(db, name = "sheet") {
  const token = crypto.randomUUID(), now = Date.now();
  const r = await db.prepare("INSERT INTO locks(name,token,expires) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET token=excluded.token,expires=excluded.expires WHERE locks.expires < ? RETURNING token").bind(name, token, now + 45e3, now).first();
  if (!r || r.token !== token) throw Error("BUSY_RETRY");
  return token;
}
__name(acquire, "acquire");
async function release(db, token, name = "sheet") {
  await db.prepare("DELETE FROM locks WHERE name=? AND token=?").bind(name, token).run();
}
__name(release, "release");
async function audit(db, user, operation, id, before, after) {
  await db.prepare("INSERT INTO audit VALUES(?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(), user.email, user.name, operation, id, (/* @__PURE__ */ new Date()).toISOString(), before === null ? null : JSON.stringify(before), after === null ? null : JSON.stringify(after)).run();
}
__name(audit, "audit");
async function commitJournal(env, journal) {
  const saved = JSON.parse(journal.writes_json);
  const target = Array.isArray(saved) ? { GOOGLE_SHEET_ID: SHEET, SHEET_MODEL_VERSION: "1" } : { GOOGLE_SHEET_ID: saved.spreadsheetId, SHEET_MODEL_VERSION: saved.modelVersion };
  await writeSheet({ ...env, ...target }, Array.isArray(saved) ? saved : saved.ranges);
  const statements = [];
  for (const m of JSON.parse(journal.metadata_json)) {
    statements.push(env.DB.prepare("INSERT INTO metadata(id,table_name,created_by,created_name,created_at,updated_by,updated_name,updated_at,revision,deleted_at,before_delete) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET updated_by=excluded.updated_by,updated_name=excluded.updated_name,updated_at=excluded.updated_at,revision=excluded.revision,deleted_at=excluded.deleted_at,before_delete=excluded.before_delete").bind(m.id, m.n, m.createdBy, m.createdName, m.createdAt, journal.actor, journal.actor_name, m.now, m.revision, m.deletedAt || null, m.beforeDelete || null));
    statements.push(env.DB.prepare("INSERT INTO audit VALUES(?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(), journal.actor, journal.actor_name, journal.operation, m.id, m.now, m.before === null ? null : JSON.stringify(m.before), m.after === null ? null : JSON.stringify(m.after)));
  }
  statements.push(env.DB.prepare("UPDATE requests SET state='complete' WHERE id=?").bind(journal.id));
  await env.DB.batch(statements);
}
__name(commitJournal, "commitJournal");
// Errors that will happen again however often the same write is retried.
// A journal entry that hits one is marked failed, so it cannot block every
// later write; anything else stays pending and is retried before the next write.
var PERMANENT_ERRORS = /* @__PURE__ */ new Set(["SHEET_REQUEST_FAILED", "INVALID_FRESH_WRITE_RANGE", "LEGACY_SUMMARY_WRITE_BLOCKED"]);
var TRANSIENT_ERRORS = /* @__PURE__ */ new Set(["GOOGLE_RATE_LIMIT", "GOOGLE_UNAVAILABLE", "GOOGLE_AUTH_FAILED", "SHEET_ACCESS_REQUIRED"]);
async function commitOrFail(env, journal) {
  try {
    await commitJournal(env, journal);
  } catch (e) {
    if (!PERMANENT_ERRORS.has(String(e.message))) throw e;
    await env.DB.prepare("UPDATE requests SET state='failed' WHERE id=? AND state='pending'").bind(journal.id).run();
    return e;
  }
}
__name(commitOrFail, "commitOrFail");
async function recoverPending(env) {
  const rows = (await env.DB.prepare("SELECT * FROM requests WHERE state='pending' ORDER BY at").all()).results;
  for (const row of rows) await commitOrFail(env, row);
}
// A request that failed for good may be sent again once its cause is fixed,
// so it does not count as already done.
async function priorRequest(db, id) {
  const prior = await db.prepare("SELECT * FROM requests WHERE id=?").bind(id).first();
  if (prior?.state !== "failed") return prior;
  await db.prepare("DELETE FROM requests WHERE id=? AND state='failed'").bind(id).run();
  return null;
}
__name(priorRequest, "priorRequest");
__name(recoverPending, "recoverPending");
async function journalId(body, operation) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(operation + "\n" + JSON.stringify(body)));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(journalId, "journalId");
async function journalWrite(env, id, user, operation, writes, metadata) {
  const record = { id, actor: user.email, actor_name: user.name, operation, writes_json: JSON.stringify({ spreadsheetId: env.GOOGLE_SHEET_ID || SHEET, modelVersion: env.SHEET_MODEL_VERSION || "1", ranges: writes }), metadata_json: JSON.stringify(metadata), state: "pending", at: (/* @__PURE__ */ new Date()).toISOString() };
  await env.DB.prepare("INSERT INTO requests VALUES(?,?,?,?,?,?,?,?)").bind(...Object.values(record)).run();
  const failure = await commitOrFail(env, record);
  if (failure) throw failure;
}
__name(journalWrite, "journalWrite");
async function annotate(db, records) {
  const meta = (await db.prepare("SELECT * FROM metadata WHERE deleted_at IS NULL").all()).results;
  return records.map((r) => {
    const m = meta.find((x) => x.id === r.id);
    return { ...r, createdByName: m?.created_name || "\u0633\u062C\u0644 \u0633\u0627\u0628\u0642", createdBy: m?.created_by || "", updatedByName: m?.updated_name || "", updatedAt: m?.updated_at || "" };
  });
}
__name(annotate, "annotate");
function changedRows(before, after) {
  return after.map((r, i) => JSON.stringify(r) !== JSON.stringify(before[i]) ? i : -1).filter((i) => i >= 0);
}
__name(changedRows, "changedRows");
function summaryRanges(core) {
  if (core.data.__freshWorkbook) return [];
  const a = core.calculate();
  const names = a.names;
  const roundLabels = ["Farm", "Round", "Status", "Days", "Direct MAD", "Starter MAD", "Grower MAD", "Finisher MAD", "Time overhead MAD", "Equipment MAD", "Total cost MAD", "Revenue MAD", "Profit MAD", "Placed", "Deaths", "Survivors", "Livability", "Sold", "Live kg", "Average kg", "Feed kg", "FCR", "Cost / bird MAD", ...names.map((n) => n + " profit MAD")];
  const farmLabels = ["Farm", "Revenue MAD", "Round costs MAD", "Waiting MAD", "Allocated profit MAD", "Equipment purchased MAD", "Equipment allocated MAD", "Unallocated equipment MAD", "Profit after full equipment MAD", ...names.map((n) => n + " allocated profit MAD"), "Setup status"];
  const ranges = [["Round Summary", roundLabels, a.out], ["Farm Summary", farmLabels, a.farms]].flatMap(([n, labels, rows]) => [
    { range: quoted(tabs[n]) + "!A1", values: [core.headers(labels), labels] },
    { range: quoted(tabs[n]) + "!A3", values: rows.map(serialize) }
  ]).filter((r) => r.values.length);
  const o = core.data.__reportOptions;
  if (o) {
    let r;
    try {
      r = core.customReport(o);
    } catch (error) {
      r = { valid: false, issues: [error.message] };
    }
    const report = quoted(tabs["Print Report"]), valid = r.valid;
    ranges.push(
      { range: report + "!C9", values: [[r.revenue ?? "\u2014"], [r.direct ?? "\u2014"], [valid ? r.selectedRent : "\u2014"], [r.equipment ?? "\u2014"], [r.selectedWages ?? "\u2014"], [""], [valid ? r.cost : "\u2014"], [valid ? r.profit : "\u2014"]] },
      { range: report + "!A6", values: [[valid ? "\u062A\u0642\u0631\u064A\u0631 \u0645\u062D\u062F\u062B \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u062D\u0633\u0628 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0633\u062C\u0644\u0629" : r.issues.join("\n")]] },
      { range: report + "!A2", values: [["\u0623\u062F\u0627\u0621 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u2022 " + o.farm + " \u2022 " + new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca" }).format(/* @__PURE__ */ new Date())]] }
    );
    const partners = core.data.Partners.filter((p) => p[0] === o.farm);
    if (partners.length) ranges.push({ range: report + "!C20", values: partners.map((p) => [valid ? r.profit * Number(p[2]) : "\u2014"]) });
  }
  return ranges;
}
__name(summaryRanges, "summaryRanges");
async function persistMutation(env, raw, core, changed, user, operation, requestId) {
  const writes = [], metadata = [];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  for (const n of changed) {
    for (const i of changedRows(raw[n] || [], core.data[n])) {
      const row = core.data[n][i], id = String(row[0]);
      let old = await env.DB.prepare("SELECT * FROM metadata WHERE id=?").bind(id).first();
      const existed = !!raw[n]?.[i]?.[0];
      const createdBy = old?.created_by || (existed ? "legacy" : user.email), createdName = old?.created_name || (existed ? "\u0633\u062C\u0644 \u0633\u0627\u0628\u0642" : user.name), createdAt = old?.created_at || (existed ? "" : now), revision = (old?.revision || 0) + 1;
      const meta = [createdName, createdBy, createdAt, user.name, user.email, now, revision];
      writes.push({ range: quoted(tabs[n] || n) + "!A" + (i + 3), values: [serialize(row).concat(meta)] });
      const column = colName(schema[n].length + 1);
      writes.push({ range: quoted(tabs[n] || n) + "!" + column + "1", values: [["\u0623\u0636\u0627\u0641\u0647", "\u0628\u0631\u064A\u062F \u0627\u0644\u0645\u0633\u062C\u0644", "\u0648\u0642\u062A \u0627\u0644\u0625\u0636\u0627\u0641\u0629", "\u0639\u062F\u0644\u0647", "\u0628\u0631\u064A\u062F \u0627\u0644\u0645\u0639\u062F\u0644", "\u0648\u0642\u062A \u0627\u0644\u062A\u0639\u062F\u064A\u0644", "\u0627\u0644\u0625\u0635\u062F\u0627\u0631"], ["Created by name", "Created by", "Created at", "Updated by name", "Updated by", "Updated at", "Revision"]] });
      metadata.push({ n, id, createdBy, createdName, createdAt, now, revision, before: raw[n]?.[i] || null, after: row });
    }
  }
  if (core.data.__freshWorkbook && changed.has("Worker Pay")) {
    for (const i of changedRows(raw["Worker Pay"] || [], core.data["Worker Pay"])) {
      const row = core.data["Worker Pay"][i], index = core.data.Workers.findIndex((w) => w[0] === row[2]);
      if (index >= 0) writes.push({ range: quoted("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629") + "!C" + (15 + index), values: [[row[4]]] });
    }
  }
  writes.push(...summaryRanges(core));
  await journalWrite(env, requestId, user, operation, writes, metadata);
}
__name(persistMutation, "persistMutation");
function colName(n) {
  let out = "";
  while (n) {
    n--;
    out = String.fromCharCode(65 + n % 26) + out;
    n = Math.floor(n / 26);
  }
  return out;
}
__name(colName, "colName");
async function runApi(request, env, identity) {
  await init(env.DB);
  const url = new URL(request.url), method = request.method;
  if (method === "POST" && request.headers.get("Origin") !== url.origin) return json({ error: "INVALID_ORIGIN" }, 403);
  const body = method === "POST" ? await request.json() : {}, operation = url.pathname.slice(5);
  if (method === "POST" && ["save", "remove", "restore", "partners", "workspace-save"].includes(operation) && !/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId || "")) throw Error("REQUEST_ID_REQUIRED");
  let members = await memberList(env.DB);
  if (operation === "members" && method === "GET") {
    const user = actor(identity, members, "manage");
    if (!user.admin) throw Error("FORBIDDEN");
    return json(members);
  }
  if (operation === "audit" && method === "GET") {
    const user = actor(identity, members, "manage");
    if (!user.admin) throw Error("FORBIDDEN");
    return json((await env.DB.prepare("SELECT actor_name,operation,record_id,at FROM audit ORDER BY at DESC LIMIT 100").all()).results);
  }
  if (operation === "member" && method === "POST") {
    const token = await acquire(env.DB);
    try {
      members = await memberList(env.DB);
      const user = actor(identity, members, "manage");
      const member = changeMember({ verified: true, ...identity }, members, body);
      const prior = members.find((m) => m.email === member.email) || null;
      await env.DB.prepare("INSERT INTO members VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name,permissions=excluded.permissions,disabled=excluded.disabled").bind(member.email, member.name, JSON.stringify(member.permissions), member.disabled ? 1 : 0).run();
      await audit(env.DB, user, "permissions", member.email, prior, member);
      return json({ ok: true });
    } finally {
      await release(env.DB, token);
    }
  }
  if (operation === "config" && method === "GET") {
    const user = actor(identity, members, "open"), permissions = user.admin ? { view: true, add: true, edit: true, remove: true } : members.find((m) => m.email === user.email).permissions;
    if (!env.GOOGLE_SERVICE_ACCOUNT) return json({ user, permissions, connected: false, farms: [], rounds: [], workers: [], equipmentTypes: [] });
    const raw = await loadSheet(env, schema, tabs), core = createCore(raw, /* @__PURE__ */ new Set());
    return json({ ...core.getConfig(), expenseEstimate: permissions.view ? raw.Farms.map((f) => ({ farm: f[0], annualRent: typeof f[6] === "number" ? f[6] : null, equipment: raw.Equipment.filter((r) => r[0] && r[1] === f[0]).reduce((n, r) => n + (Number(r[4]) || 0), 0), dailyWages: raw.Workers.filter((w) => w[1] === f[0]).every((w) => typeof raw.__currentWorkerRates?.[w[0]] === "number") ? raw.Workers.filter((w) => w[1] === f[0]).reduce((n, w) => n + raw.__currentWorkerRates[w[0]], 0) : null })) : [], expenseSummary: permissions.view ? expenseSummary(raw) : [], user, permissions, connected: true });
  }
  if (operation === "workspace" && method === "GET") {
    actor(identity, members, "view");
    const raw = await loadSheet(env, schema, tabs), core = createCore(raw, /* @__PURE__ */ new Set()), metadata = (await env.DB.prepare("SELECT * FROM metadata WHERE deleted_at IS NULL").all()).results;
    return json(await workspaceSnapshot(raw, core, metadata));
  }
  if (operation === "workspace-save" && method === "POST") {
    const token = await acquire(env.DB);
    try {
      members = await memberList(env.DB);
      const user = actor(identity, members, "edit");
      if (body.kind !== "round" && !user.admin) throw Error("FORBIDDEN");
      await recoverPending(env);
      const requestId = await journalId(body, "workspace-save"), prior = await priorRequest(env.DB, requestId);
      if (prior) {
        if (prior.actor !== user.email) throw Error("RECORD_ACTOR_MISMATCH");
        return json({ ok: true, duplicate: true });
      }
      const raw = await loadSheet(env, schema, tabs), changed = /* @__PURE__ */ new Set(), core = createCore(raw, changed);
      const result = await applyWorkspacePatch(core, changed, body);
      await persistMutation(env, raw, core, changed, user, "edit", requestId);
      return json(result);
    } finally {
      await release(env.DB, token);
    }
  }
  if (operation === "records" && method === "POST") {
    actor(identity, members, "view");
    const raw = await loadSheet(env, schema, tabs), core = createCore(raw, /* @__PURE__ */ new Set()), page = historyPage(core.getRecent(true), body);
    page.rows = await annotate(env.DB, page.rows);
    return json(page);
  }
  if (operation === "partner-settings" && method === "POST") {
    const user = actor(identity, members, "open");
    if (!user.admin) throw Error("FORBIDDEN");
    const raw = await loadSheet(env, schema, tabs), rows = raw.Partners.filter((r) => r[0] === body.farm);
    return json({ partners: rows.map((r) => ({ name: r[1], share: Number(r[2]) })), expectedRevision: await partnerRevision(rows) });
  }
  if (operation === "partners" && method === "POST") {
    const token = await acquire(env.DB);
    try {
      members = await memberList(env.DB);
      const user = actor(identity, members, "edit");
      if (!user.admin) throw Error("FORBIDDEN");
      await recoverPending(env);
      const requestId = await journalId(body, "partners"), prior = await priorRequest(env.DB, requestId);
      if (prior) {
        if (prior.actor !== user.email) throw Error("RECORD_ACTOR_MISMATCH");
        return json({ ok: true, duplicate: true });
      }
      const raw = await loadSheet(env, schema, tabs), indexed = raw.Partners.map((r, i) => ({ r, i })).filter((x) => x.r[0] === body.farm), rows = indexed.map((x) => x.r);
      if (!rows.length) throw Error("\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 / Choose a farm");
      if (body.expectedRevision !== await partnerRevision(rows)) throw Error("\u062A\u063A\u064A\u0631\u062A \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0634\u0631\u0643\u0627\u0621\u061B \u0623\u0639\u062F \u062A\u062D\u0645\u064A\u0644\u0647\u0627 / Partner settings changed; reload");
      const next = validatePartnerChanges(rows, body.partners), now = (/* @__PURE__ */ new Date()).toISOString(), writes = [], metadata = [];
      indexed.forEach(({ r, i }, j) => {
        const after = r.slice();
        after[1] = next[j].name;
        after[2] = next[j].share;
        if (JSON.stringify(after) === JSON.stringify(r)) return;
        writes.push({ range: quoted(tabs.Partners) + "!B" + (i + 3), values: [[after[1], after[2]]] });
        metadata.push({ n: "Partners", id: "partner:" + body.farm + ":" + i, createdBy: "legacy", createdName: "\u0633\u062C\u0644 \u0633\u0627\u0628\u0642", createdAt: "", now, revision: 1, before: r, after });
      });
      await journalWrite(env, requestId, user, "partners", writes, metadata);
      return json({ ok: true });
    } finally {
      await release(env.DB, token);
    }
  }
  if (operation === "recent" && method === "GET") {
    actor(identity, members, "view");
    const raw = await loadSheet(env, schema, tabs), core = createCore(raw, /* @__PURE__ */ new Set());
    return json(await annotate(env.DB, core.getRecent()));
  }
  if (operation === "report" && method === "POST") {
    const user = actor(identity, members, "view");
    if (body.exportSheet && !user.admin) throw Error("FORBIDDEN");
    const raw = await loadSheet(env, schema, tabs), core = createCore(raw, /* @__PURE__ */ new Set()), result = { ...core.customReport(body), rentPaid: raw["Rent Payments"].filter((r) => r[1] === body.farm).reduce((sum, r) => sum + Number(r[3] || 0), 0) };
    let detail, sheetUrl;
    if (body.detailed || body.exportSheet) {
      const metadata = (await env.DB.prepare("SELECT * FROM metadata WHERE deleted_at IS NULL").all()).results;
      detail = detailedReport(raw, result, body, metadata);
      if (body.exportSheet) sheetUrl = await writeDetailedSheet(env, detail, result, body);
    }
    return json({ result, detail, sheetUrl, partners: raw.Partners.filter((p) => p[0] === body.farm) });
  }
  if (operation === "save" && method === "POST") {
    const token = await acquire(env.DB);
    try {
      members = await memberList(env.DB);
      const user = actor(identity, members, body.edit || body.type === "workerName" || body.type === "farmSetup" || body.type === "arrival" || body.type === "close" ? "edit" : "add");
      await recoverPending(env);
      const requestId = await journalId(body, "save");
      const prior = await priorRequest(env.DB, requestId);
      if (prior) {
        if (prior.actor !== user.email) throw Error("RECORD_ACTOR_MISMATCH");
        return json({ ok: true, duplicate: true });
      }
      if (!TYPES[body.type]) throw Error("INVALID_TYPE");
      if (["workerName", "farmSetup"].includes(body.type) && !user.admin) throw Error("FORBIDDEN");
      if (body.type === "equipment") body.item = body.equipmentType;
      const raw = await loadSheet(env, schema, tabs), changed = /* @__PURE__ */ new Set(), core = createCore(raw, changed);
      if (raw.__freshWorkbook && body.type === "overhead") throw Error("\u0627\u0633\u062A\u062E\u062F\u0645 \u0625\u0639\u062F\u0627\u062F \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0644\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0643\u0631\u0627\u0621 / Use Farm setup to change rent");
      const result = core.saveEntry(body);
      if (changed.size) await persistMutation(env, raw, core, changed, user, body.edit ? "edit" : "add", requestId);
      return json(result);
    } finally {
      await release(env.DB, token);
    }
  }
  if (operation === "remove" && method === "POST") {
    const token = await acquire(env.DB);
    try {
      members = await memberList(env.DB);
      const user = actor(identity, members, "remove");
      await recoverPending(env);
      const requestId = await journalId(body, "remove");
      if (await priorRequest(env.DB, requestId)) return json({ ok: true, duplicate: true });
      const raw = await loadSheet(env, schema, tabs), changed = /* @__PURE__ */ new Set(), core = createCore(raw, changed);
      const n = TYPES[body.type];
      if (!n || !["expense", "sale", "mortality", "equipment", "workerBonus", "workerPayment"].includes(body.type)) throw Error("CANNOT_REMOVE_THIS_TYPE");
      const i = raw[n].findIndex((r) => r[0] === body.id);
      if (i < 0) throw Error("RECORD_NOT_FOUND");
      const recent = core.getRecent().find((r) => r.id === body.id);
      if (!recent || recent.expectedRevision !== body.expectedRevision) throw Error("STALE_RECORD");
      const prior = raw[n][i];
      core.data[n][i] = Array(schema[n].length).fill("");
      const old = await env.DB.prepare("SELECT * FROM metadata WHERE id=?").bind(body.id).first(), now = (/* @__PURE__ */ new Date()).toISOString();
      await journalWrite(env, requestId, user, "remove", [{ range: quoted(tabs[n]) + "!A" + (i + 3), values: [Array(schema[n].length + 7).fill("")] }, ...summaryRanges(core)], [{ n, id: body.id, createdBy: old?.created_by || "legacy", createdName: old?.created_name || "\u0633\u062C\u0644 \u0633\u0627\u0628\u0642", createdAt: old?.created_at || "", now, revision: (old?.revision || 0) + 1, before: prior, after: null, deletedAt: now, beforeDelete: JSON.stringify(prior) }]);
      return json({ ok: true });
    } finally {
      await release(env.DB, token);
    }
  }
  if (operation === "data-source" && method === "GET") {
    const user = actor(identity, members, "manage");
    if (!user.admin) throw Error("FORBIDDEN");
    return json(await dataSourceStatus(env));
  }
  if (operation === "data-source" && method === "POST") {
    const token = await acquire(env.DB);
    try {
      members = await memberList(env.DB);
      const user = actor(identity, members, "manage");
      if (!user.admin) throw Error("FORBIDDEN");
      const current = await dataSource(env);
      if (body.source === "d1") {
        if (current === "d1") throw Error("ALREADY_USING_D1");
        await recoverPending(env);
        if (await env.DB.prepare("SELECT id FROM requests WHERE state='pending' LIMIT 1").first()) throw Error("BUSY_RETRY");
        const imported = await importSheetToStore(env);
        await audit(env.DB, user, "data-source", "d1", { source: current }, { source: "d1", ...imported });
      } else if (body.source === "sheet") {
        if (current !== "d1") throw Error("ALREADY_USING_SHEET");
        // Going back is only safe once Google has every write D1 has.
        await flushMirror(env);
        const status = await dataSourceStatus(env);
        if (status.pending || status.failed) throw Error("MIRROR_NOT_EMPTY");
        await env.DB.prepare("UPDATE settings SET value='sheet' WHERE name='data_source'").run();
        await audit(env.DB, user, "data-source", "sheet", { source: current }, { source: "sheet" });
      } else if (body.source === "retry") {
        await env.DB.prepare("UPDATE mirror SET state='pending' WHERE state='failed'").run();
        await flushMirror(env);
      } else throw Error("INVALID_SOURCE");
      return json(await dataSourceStatus(env));
    } finally {
      await release(env.DB, token);
    }
  }
  if (operation === "trash" && method === "GET") {
    const user = actor(identity, members, "manage");
    if (!user.admin) throw Error("FORBIDDEN");
    return json((await env.DB.prepare("SELECT id,table_name,deleted_at FROM metadata WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC").all()).results);
  }
  if (operation === "restore" && method === "POST") {
    const token = await acquire(env.DB);
    try {
      members = await memberList(env.DB);
      const user = actor(identity, members, "manage");
      if (!user.admin) throw Error("FORBIDDEN");
      await recoverPending(env);
      const requestId = await journalId(body, "restore");
      if (await priorRequest(env.DB, requestId)) return json({ ok: true, duplicate: true });
      const meta = await env.DB.prepare("SELECT * FROM metadata WHERE id=? AND deleted_at IS NOT NULL").bind(body.id).first();
      if (!meta) throw Error("RECORD_NOT_FOUND");
      const raw = await loadSheet(env, schema, tabs), changed = /* @__PURE__ */ new Set(), core = createCore(raw, changed);
      if (raw[meta.table_name].some((r) => r[0] === body.id)) throw Error("RECORD_ALREADY_EXISTS");
      const restored = JSON.parse(meta.before_delete);
      dateFields(schema[meta.table_name], restored);
      core.data[meta.table_name].push(restored);
      validateRestore(core.data);
      changed.add(meta.table_name);
      await persistMutation(env, raw, core, changed, user, "restore", requestId);
      return json({ ok: true });
    } finally {
      await release(env.DB, token);
    }
  }
  return json({ error: "NOT_FOUND" }, 404);
}
__name(runApi, "runApi");
function dateFields(labels, row) {
  labels.forEach((l, i) => {
    if (["Date", "Effective date", "Start", "End", "Arrival", "Week ending", "Recorded at"].includes(l) && typeof row[i] === "string" && /^\d{4}-\d{2}-\d{2}T/.test(row[i])) row[i] = new Date(row[i]);
  });
}
__name(dateFields, "dateFields");
function expenseSummary(data) {
  const totals = /* @__PURE__ */ new Map();
  const add = /* @__PURE__ */ __name((farm, round, total, feed = 0) => {
    const key = farm + "|" + round;
    const row = totals.get(key) || { farm, round, total: 0, feed: 0 };
    row.total += Number(total) || 0;
    row.feed += Number(feed) || 0;
    totals.set(key, row);
  }, "add");
  data.Expenses.filter((r) => r[0]).forEach((r) => add(r[2], r[3], ["Worker wages", "\u0623\u062C\u0648\u0631 \u0627\u0644\u0639\u0645\u0627\u0644 \u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0629"].includes(r[4]) ? 0 : r[7], /^Feed|^علف/.test(r[4]) ? r[7] : 0));
  data["Worker Bonuses"].filter((r) => r[0] && !data.Expenses.some((x) => x[0] === r[0])).forEach((r) => add(r[1], r[2], r[5]));
  (data["Worker Payments"] || []).filter((r) => r[0] && !data.Expenses.some((x) => x[0] === r[0])).forEach((r) => add(r[1], r[2], 0));
  data.Equipment.filter((r) => r[0]).forEach((r) => add(r[1], "equipment", r[4]));
  return [...totals.values()];
}
__name(expenseSummary, "expenseSummary");
function validateRestore(data) {
  for (const r of data.Rounds) {
    const sold = data.Sales.filter((x) => x[2] === r[1] && String(x[3]) === String(r[2])).reduce((n, x) => n + Number(x[4]), 0);
    const dead = data.Mortality.filter((x) => x[1] === r[1] && String(x[2]) === String(r[2])).reduce((n, x) => n + Number(x[4]), 0);
    if (sold + dead > Number(r[5])) throw Error("RESTORE_EXCEEDS_CHICKS");
  }
  const keys = /* @__PURE__ */ new Set();
  for (const r of data.Mortality.filter((r2) => r2[0])) {
    const key = [r[1], r[2], String(r[3])].join("|");
    if (keys.has(key)) throw Error("RESTORE_DUPLICATE_MORTALITY");
    keys.add(key);
  }
}
__name(validateRestore, "validateRestore");
var worker_bundle_default = { async scheduled(event, env, ctx) {
  // Cron trigger: keeps copying queued writes to Google even when nobody is using the app.
  await init(env.DB);
  await flushMirror(env);
}, async fetch(request, env, ctx) {
  adminOverride = env.ADMIN_EMAIL ? normalizeEmail(env.ADMIN_EMAIL) : null;
  try {
    const authUrl = new URL(request.url);
    if (authUrl.pathname === "/auth/config") return json({ enabled: !!env.FIREBASE_PROJECT_ID, apiKey: env.FIREBASE_API_KEY || "", projectId: env.FIREBASE_PROJECT_ID || "", authDomain: env.FIREBASE_AUTH_DOMAIN || "" });
    if (env.FIREBASE_PROJECT_ID && !authUrl.pathname.startsWith("/api/")) return new Response(HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline' https://www.gstatic.com https://apis.google.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://*.firebaseapp.com; frame-src https://*.firebaseapp.com; base-uri 'none'; object-src 'none'; frame-ancestors 'none'" } });
    if (!env.FIREBASE_PROJECT_ID && !ctx.access) return new Response("Sign-in required. Cloudflare Access must protect this app.", { status: 403, headers: { "Cache-Control": "no-store" } });
    const identity = env.FIREBASE_PROJECT_ID ? await verifyFirebaseToken(request, env) : await ctx.access.getIdentity();
    if (!identity?.email) return json({ error: "UNAUTHENTICATED" }, 401);
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const response = await runApi(request, env, identity);
      // Copy any queued writes to the Google Sheet after answering.
      ctx.waitUntil?.(flushMirror(env).catch(() => {
      }));
      return response;
    }
    await init(env.DB);
    actor(identity, await memberList(env.DB), "open");
    return new Response(HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'" } });
  } catch (e) {
    const message = String(e.message || e);
    const status = ["FORBIDDEN", "OWNER_ACCESS_PROTECTED"].includes(message) ? 403 : message === "UNAUTHENTICATED" ? 401 : message === "BUSY_RETRY" ? 409 : message === "GOOGLE_RATE_LIMIT" ? 429 : message.includes("CONNECTION_REQUIRED") || TRANSIENT_ERRORS.has(message) ? 503 : 400;
    return json({ error: message }, status);
  }
} };
export {
  worker_bundle_default as default
};
//# sourceMappingURL=worker.bundle.js.map

