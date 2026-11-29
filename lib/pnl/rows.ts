import type { MonthResult } from "./compute";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type Row = { label: string; get: (r: MonthResult) => number; kind?: "section" | "total" | "pct" | "plain" | "profit" };

export const ROWS: Row[] = [
  { label: "Occupancy %", get: (r) => r.occupancyPct, kind: "pct" },
  { label: "Occupied cabin-nights", get: (r) => r.occupiedNights },
  { label: "Average nightly rate", get: (r) => r.adr },
  { label: "RevPAR", get: (r) => r.revpar },
  { label: "Revenue", get: () => 0, kind: "section" },
  { label: "Accommodation", get: (r) => r.roomsRevenue },
  { label: "Food & beverage", get: (r) => r.fbRevenue },
  { label: "Activities & trips", get: (r) => r.activitiesRevenue },
  { label: "Total revenue", get: (r) => r.totalRevenue, kind: "total" },
  { label: "Cost of sales", get: () => 0, kind: "section" },
  { label: "Food & beverage cost", get: (r) => r.fbCost },
  { label: "Activities cost", get: (r) => r.activitiesCost },
  { label: "Guest supplies & laundry", get: (r) => r.supplies },
  { label: "Booking platform commission", get: (r) => r.commission },
  { label: "Total cost of sales", get: (r) => r.totalCostOfSales, kind: "total" },
  { label: "Gross profit", get: (r) => r.grossProfit, kind: "profit" },
  { label: "Operating expenses", get: () => 0, kind: "section" },
  { label: "Staff", get: (r) => r.staff },
  { label: "Electricity, fuel & water", get: (r) => r.utilities },
  { label: "Maintenance", get: (r) => r.maintenance },
  { label: "Marketing & website", get: (r) => r.marketing },
  { label: "Other", get: (r) => r.otherOpex },
  { label: "Total operating expenses", get: (r) => r.totalOpex, kind: "total" },
  { label: "GOP (gross operating profit)", get: (r) => r.gop, kind: "profit" },
  { label: "Fixed charges", get: () => 0, kind: "section" },
  { label: "Land lease", get: (r) => r.lease },
  { label: "Licenses & insurance", get: (r) => r.licensesInsurance },
  { label: "EBITDA", get: (r) => r.ebitda, kind: "profit" },
  { label: "Depreciation", get: (r) => r.depreciation },
  { label: "Loan interest", get: (r) => r.interest },
  { label: "Tax", get: (r) => r.tax },
  { label: "Net profit", get: (r) => r.netProfit, kind: "profit" },
  { label: "Net margin %", get: (r) => (r.totalRevenue ? (r.netProfit / r.totalRevenue) * 100 : 0), kind: "pct" },
];
export const PROFIT_ROWS = new Set(["GOP (gross operating profit)", "EBITDA", "Net profit", "Net margin %"]);

