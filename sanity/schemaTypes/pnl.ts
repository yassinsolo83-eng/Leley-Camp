import { defineField, defineType } from "sanity";
import { PnlPasswordInput } from "../components/PnlPasswordInput";

const num = (name: string, title: string, description?: string) =>
  defineField({ name, title, type: "number", description, initialValue: 0, validation: (r) => r.min(0) });

export const pnlSettings = defineType({
  name: "pnlSettings",
  title: "P&L settings",
  type: "document",
  fields: [
    defineField({ name: "enabled", title: "Page is on", type: "boolean", initialValue: true,
      description: "Turn this off and the P&L page disappears completely (shows 'not found')." }),
    defineField({ name: "secretPath", title: "Secret link part", type: "string",
      description: "The page lives at /pnl/<this text>. Use 25+ random letters and digits (no spaces or slashes). Empty = page is off (not found). Anyone who can read this dataset can read this text, so it is a hiding layer, not a lock. Set a username and password below for real protection.",
      validation: (r) => r.regex(/^[A-Za-z0-9_-]{20,}$/, { name: "letters, digits, - or _ (20+ characters)" }) }),
    defineField({ name: "title", title: "Page title", type: "string", initialValue: "Leley Camp P&L" }),
    defineField({ name: "currency", title: "Currency", type: "string", initialValue: "EGP" }),
    defineField({ name: "cabins", title: "Number of cabins", type: "number", initialValue: 12, validation: (r) => r.required().min(1).integer() }),
    defineField({ name: "defaultYear", title: "Year shown first", type: "number", description: "Leave empty for the newest year." }),
    defineField({ name: "showNetProfit", title: "Show profit rows (GOP, EBITDA, net profit)", type: "boolean", initialValue: true }),
    defineField({ name: "showMonthly", title: "Show month-by-month columns", type: "boolean", initialValue: true, description: "Off shows the yearly total only." }),
    defineField({ name: "note", title: "Note under the table", type: "text", rows: 3 }),
    defineField({ name: "username", title: "Username", type: "string",
      description: "Login is only required when BOTH a username and a password are set. Leave either empty and the page opens with the secret link alone." }),
    defineField({ name: "passwordHash", title: "Password", type: "string",
      description: "Type a new password and press Set password. Only a scrambled version is saved. Use a long passphrase. Press Remove password to open the page without a login.",
      components: { input: PnlPasswordInput } }),
    defineField({ name: "sessionHours", title: "Stay signed in for (hours)", type: "number", initialValue: 12, validation: (r) => r.min(1).max(720) }),
  ],
  preview: { prepare: () => ({ title: "P&L settings" }) },
});

export const pnlMonth = defineType({
  name: "pnlMonth",
  title: "Month",
  type: "object",
  fields: [
    defineField({ name: "month", title: "Month (1-12)", type: "number", validation: (r) => r.required().min(1).max(12).integer() }),
    num("occupancyPct", "Occupancy %", "Share of cabin-nights sold."),
    num("adr", "Average nightly rate", "Per occupied cabin-night."),
    num("fbPerNight", "Food & beverage per occupied night"),
    num("activitiesPerNight", "Activities & trips per occupied night"),
    num("fbCostPct", "Food & beverage cost %"),
    num("activitiesCostPct", "Activities cost %"),
    num("suppliesPerNight", "Guest supplies & laundry per occupied night"),
    num("commissionPct", "Booking platform commission %", "Taken from accommodation revenue."),
    num("staff", "Staff"),
    num("utilities", "Electricity, generator fuel & water"),
    num("maintenance", "Maintenance"),
    num("marketing", "Marketing & website"),
    num("otherOpex", "Other operating expenses"),
    num("lease", "Land lease"),
    num("licensesInsurance", "Licenses & insurance"),
    num("depreciation", "Depreciation"),
    num("interest", "Loan interest"),
    num("taxPct", "Tax %"),
  ],
  preview: { select: { m: "month", o: "occupancyPct" }, prepare: ({ m, o }) => ({ title: `Month ${m ?? "?"}`, subtitle: `${o ?? 0}% occupancy` }) },
});

export const pnlYear = defineType({
  name: "pnlYear",
  title: "P&L year",
  type: "document",
  fields: [
    defineField({ name: "year", title: "Year", type: "number", validation: (r) => r.required().min(2020).max(2100).integer() }),
    defineField({ name: "months", title: "Months", type: "array", of: [{ type: "pnlMonth" }],
      description: "One row per month. Months you leave out count as zero. All totals and profit are worked out on the page." }),
  ],
  orderings: [{ title: "Year, newest first", name: "yearDesc", by: [{ field: "year", direction: "desc" }] }],
  preview: { select: { y: "year" }, prepare: ({ y }) => ({ title: `P&L ${y ?? ""}` }) },
});
