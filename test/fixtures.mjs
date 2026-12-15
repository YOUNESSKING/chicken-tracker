import { serial } from "./harness.mjs";
export const TAB = {
  "Worker Payments": "دفعات أجور العمال", "Rent Payments": "دفعات الكراء", "Equipment Types": "أنواع المعدات",
  Farms: "المزارع", Partners: "الشركاء", Rounds: "الدورات", Expenses: "المصاريف", Equipment: "المعدات",
  Mortality: "النفوق", Sales: "المبيعات", Workers: "العمال", "Worker Pay": "أجور العمال",
  "Worker Bonuses": "مكافآت العمال", "Overhead Rates": "الكراء والأجور",
};
const header = [[], []];
// Tabs the older layout writes its summaries to.
const SUMMARY_TABS = ["ملخص الدورات", "ملخص المزرعة", "تقرير للطباعة"];
// A farm whose lease (as entered in the app) started 2026-03-01.
export function farmTabs({ leaseStart = "2026-03-01", leaseEnd = "2027-02-28" } = {}) {
  const t = Object.fromEntries([...Object.values(TAB), ...SUMMARY_TABS].map((n) => [n, header.map((r) => r.slice())]));
  t[TAB.Farms].push(["Tiznit", leaseStart ? serial(leaseStart) : "", leaseEnd ? serial(leaseEnd) : "", 0, 0, 1, 36000, ""]);
  t[TAB.Partners].push(["Tiznit", "Youness", 1, ""]);
  t[TAB.Rounds].push(["round-1-id-000000000", "Tiznit", 1, serial("2026-03-01"), "", 0, "", ""]);
  return t;
}
export const rent = (over = {}) => ({
  requestId: crypto.randomUUID(), id: crypto.randomUUID(), type: "rentPayment", farm: "Tiznit", round: "",
  notes: "", amount: "3000", date: "2026-04-01", rentPeriodFrom: "2026-03-01", rentPeriodThrough: "2026-03-31", ...over,
});

// The newer workbook layout (SHEET_MODEL_VERSION=2) used in production.
export const FRESH = { settings: "إعدادات المزرعة", report: "التقرير", reportOptions: "خيارات التقرير" };
export function freshTabs(opts) {
  const t = farmTabs(opts);
  for (const n of [TAB["Worker Bonuses"], ...SUMMARY_TABS]) delete t[n];
  t[FRESH.report] = [[], []];
  t[FRESH.reportOptions] = [[], [], []];
  t[FRESH.settings] = [[], []];
  return t;
}
