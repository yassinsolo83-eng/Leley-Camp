// P&L maths, following the hotel (USALI-style) layout:
// revenue -> cost of sales -> gross profit -> operating expenses -> GOP
// -> fixed charges -> EBITDA -> depreciation, interest, tax -> net profit.

export type MonthInput = {
  month: number; // 1-12
  occupancyPct: number;
  adr: number; // average nightly rate per occupied cabin
  fbPerNight: number; // food & beverage revenue per occupied cabin-night
  activitiesPerNight: number; // activities & trips revenue per occupied cabin-night
  fbCostPct: number;
  activitiesCostPct: number;
  suppliesPerNight: number; // guest supplies and laundry per occupied cabin-night
  commissionPct: number; // booking platform commission on accommodation revenue
  staff: number;
  utilities: number;
  maintenance: number;
  marketing: number;
  otherOpex: number;
  lease: number;
  licensesInsurance: number;
  depreciation: number;
  interest: number;
  taxPct: number;
};

export type MonthResult = {
  month: number;
  availableNights: number;
  occupiedNights: number;
  occupancyPct: number;
  adr: number;
  revpar: number;
  roomsRevenue: number;
  fbRevenue: number;
  activitiesRevenue: number;
  totalRevenue: number;
  fbCost: number;
  activitiesCost: number;
  supplies: number;
  commission: number;
  totalCostOfSales: number;
  grossProfit: number;
  staff: number;
  utilities: number;
  maintenance: number;
  marketing: number;
  otherOpex: number;
  totalOpex: number;
  gop: number;
  lease: number;
  licensesInsurance: number;
  ebitda: number;
  depreciation: number;
  interest: number;
  tax: number;
  netProfit: number;
};

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function computeMonth(year: number, cabins: number, m: MonthInput): MonthResult {
  const availableNights = n(cabins) * daysInMonth(year, m.month);
  const occupiedNights = (availableNights * n(m.occupancyPct)) / 100;
  const roomsRevenue = occupiedNights * n(m.adr);
  const fbRevenue = occupiedNights * n(m.fbPerNight);
  const activitiesRevenue = occupiedNights * n(m.activitiesPerNight);
  const totalRevenue = roomsRevenue + fbRevenue + activitiesRevenue;
  const fbCost = (fbRevenue * n(m.fbCostPct)) / 100;
  const activitiesCost = (activitiesRevenue * n(m.activitiesCostPct)) / 100;
  const supplies = occupiedNights * n(m.suppliesPerNight);
  const commission = (roomsRevenue * n(m.commissionPct)) / 100;
  const totalCostOfSales = fbCost + activitiesCost + supplies + commission;
  const grossProfit = totalRevenue - totalCostOfSales;
  const totalOpex = n(m.staff) + n(m.utilities) + n(m.maintenance) + n(m.marketing) + n(m.otherOpex);
  const gop = grossProfit - totalOpex;
  const ebitda = gop - n(m.lease) - n(m.licensesInsurance);
  const ebt = ebitda - n(m.depreciation) - n(m.interest);
  const tax = ebt > 0 ? (ebt * n(m.taxPct)) / 100 : 0;
  return {
    month: m.month, availableNights, occupiedNights, occupancyPct: n(m.occupancyPct), adr: n(m.adr),
    revpar: availableNights ? roomsRevenue / availableNights : 0,
    roomsRevenue, fbRevenue, activitiesRevenue, totalRevenue,
    fbCost, activitiesCost, supplies, commission, totalCostOfSales, grossProfit,
    staff: n(m.staff), utilities: n(m.utilities), maintenance: n(m.maintenance), marketing: n(m.marketing), otherOpex: n(m.otherOpex),
    totalOpex, gop, lease: n(m.lease), licensesInsurance: n(m.licensesInsurance), ebitda,
    depreciation: n(m.depreciation), interest: n(m.interest), tax, netProfit: ebt - tax,
  };
}

const SUM_KEYS: (keyof MonthResult)[] = [
  "availableNights", "occupiedNights", "roomsRevenue", "fbRevenue", "activitiesRevenue", "totalRevenue",
  "fbCost", "activitiesCost", "supplies", "commission", "totalCostOfSales", "grossProfit",
  "staff", "utilities", "maintenance", "marketing", "otherOpex", "totalOpex", "gop",
  "lease", "licensesInsurance", "ebitda", "depreciation", "interest", "tax", "netProfit",
];

export function totals(rows: MonthResult[]): MonthResult {
  const t = { month: 0 } as Record<string, number>;
  for (const k of SUM_KEYS) t[k] = rows.reduce((s, r) => s + (r[k] as number), 0);
  t.occupancyPct = t.availableNights ? (t.occupiedNights / t.availableNights) * 100 : 0;
  t.adr = t.occupiedNights ? t.roomsRevenue / t.occupiedNights : 0;
  t.revpar = t.availableNights ? t.roomsRevenue / t.availableNights : 0;
  return t as unknown as MonthResult;
}

// Made-up placeholder numbers, used until the first "P&L year" is created in Studio.
const SEASON = [55, 60, 65, 70, 60, 55, 70, 85, 80, 90, 85, 75];
export function demoMonths(): MonthInput[] {
  return SEASON.map((occ, i) => ({
    month: i + 1, occupancyPct: occ, adr: 1200, fbPerNight: 400, activitiesPerNight: 150,
    fbCostPct: 35, activitiesCostPct: 40, suppliesPerNight: 60, commissionPct: 12,
    staff: 180000, utilities: 45000, maintenance: 25000, marketing: 20000, otherOpex: 15000,
    lease: 30000, licensesInsurance: 10000, depreciation: 0, interest: 0, taxPct: 0,
  }));
}

export function zeroMonth(month: number): MonthInput {
  return {
    month, occupancyPct: 0, adr: 0, fbPerNight: 0, activitiesPerNight: 0, fbCostPct: 0, activitiesCostPct: 0,
    suppliesPerNight: 0, commissionPct: 0, staff: 0, utilities: 0, maintenance: 0, marketing: 0, otherOpex: 0,
    lease: 0, licensesInsurance: 0, depreciation: 0, interest: 0, taxPct: 0,
  };
}
