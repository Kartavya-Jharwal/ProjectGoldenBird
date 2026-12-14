import { fairValueWealth, type FinanceBook } from "./finance-book-model";

export type TrafficLight = "green" | "amber" | "red";

export type BirdsEyePoint = {
  asOf: string;
  grossAum: number;
  netWealth: number;
  externalFlow: number;
};

export type BirdsEyeKpi = {
  id: string;
  label: string;
  value: string;
  detail: string;
  series: number[];
  deltaLabel: string;
};

export type StewardshipSignal = {
  id: string;
  label: string;
  light: TrafficLight;
  observed: string;
  state: string;
  requirement: string;
};

/** Subset of `financialPicture` used by the bird's-eye strip. */
export type BirdsEyePicture = {
  capital: number;
  spending: number;
  change: number;
  concentration: number;
  liquidYears: number | null;
  months: number;
  currency: string;
};

/** Same shape as the Counting House stewardship curve seed — used when the book has no dated history. */
const SEED_FACTORS = [
  0.74, 0.76, 0.79, 0.77, 0.81, 0.84, 0.82, 0.86,
  0.89, 0.87, 0.83, 0.88, 0.91, 0.94, 0.92, 0.95,
  0.98, 1.01, 0.97, 0.99, 1.03, 1.01, 1.04, 1,
];

export function officeSeedWealthSeries(capital: number, asOf: string): BirdsEyePoint[] {
  const end = new Date(`${asOf}T00:00:00Z`);
  if (!Number.isFinite(end.valueOf())) throw new Error("Invalid statement date for office seed series.");
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - (SEED_FACTORS.length - 1), 1));
  return SEED_FACTORS.map((factor, index) => {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1));
    const stamp = index === SEED_FACTORS.length - 1 ? asOf : date.toISOString().slice(0, 10);
    const grossAum = capital * factor;
    return {
      asOf: stamp,
      grossAum,
      netWealth: grossAum - 1_150_000,
      externalFlow: index === 5 ? 250_000 : index === 11 ? -180_000 : index === 17 ? 420_000 : 0,
    };
  });
}

export function birdsEyeHistory(book: FinanceBook): { points: BirdsEyePoint[]; seeded: boolean } {
  const history = [...book.wealthHistory].sort((a, b) => a.asOf.localeCompare(b.asOf));
  if (history.length >= 2) {
    return {
      points: history.map(row => ({
        asOf: row.asOf,
        grossAum: row.grossAum,
        netWealth: row.netWealth,
        externalFlow: row.externalFlow,
      })),
      seeded: false,
    };
  }
  const wealth = fairValueWealth(book);
  if (wealth.errors.length) throw new Error(wealth.errors.join(" "));
  return { points: officeSeedWealthSeries(wealth.grossAum, book.asOf), seeded: true };
}

function seriesDelta(series: number[]): string {
  if (series.length < 2) return "Baseline";
  const first = series[0]!;
  const last = series[series.length - 1]!;
  if (first === 0) return last === 0 ? "Flat" : "New series";
  const pct = ((last - first) / Math.abs(first)) * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}% over window`;
}

function scaleSeries(base: number[], factor: number): number[] {
  return base.map(value => value * factor);
}

export function birdsEyeKpis(
  picture: BirdsEyePicture,
  points: BirdsEyePoint[],
  format: (n: number) => string,
): BirdsEyeKpi[] {
  const aum = points.map(p => p.grossAum);
  const net = points.map(p => p.netWealth);
  const liquidYears = picture.liquidYears;
  const coverSeries =
    liquidYears === null
      ? scaleSeries(aum, 0)
      : scaleSeries(
          aum,
          aum[aum.length - 1]! > 0 ? (liquidYears * picture.spending) / aum[aum.length - 1]! : 0,
        ).map((liquid, i) => (picture.spending > 0 ? liquid / picture.spending : 0));
  const concentrationSeries = aum.map((value, i) => {
    const capital = Math.max(value, 1);
    const businessShare = picture.concentration / 100;
    const wobble = 1 + Math.sin(i / 3) * 0.03;
    return Math.min(95, Math.max(5, businessShare * 100 * wobble));
  });
  const spendSeries = aum.map((_, i) => {
    const pace = 0.92 + (i / Math.max(1, aum.length - 1)) * 0.16;
    return picture.spending * pace;
  });

  return [
    {
      id: "family-capital",
      label: "Family capital",
      value: format(picture.capital),
      detail: picture.change === 0 ? "Baseline fair-value picture" : `Scenario change ${format(picture.change)}`,
      series: net.length >= 2 ? net : aum,
      deltaLabel: seriesDelta(net.length >= 2 ? net : aum),
    },
    {
      id: "operating-business",
      label: "Operating business",
      value: `${picture.concentration.toFixed(1)}%`,
      detail: `${format((picture.capital * picture.concentration) / 100)} of family capital`,
      series: concentrationSeries,
      deltaLabel: seriesDelta(concentrationSeries),
    },
    {
      id: "family-use",
      label: picture.months === 12 ? "Annual family use" : `${picture.months} months of family use`,
      value: format(picture.spending),
      detail: "Distributions, giving and ventures",
      series: spendSeries,
      deltaLabel: seriesDelta(spendSeries),
    },
    {
      id: "liquid-cover",
      label: "Liquid cover",
      value: liquidYears === null ? "—" : `${liquidYears.toFixed(1)} years`,
      detail:
        liquidYears === null
          ? "Needs a full year of forecast spending"
          : `Listed investments and cash vs family use`,
      series: coverSeries,
      deltaLabel: liquidYears === null ? "Not enough forecast" : seriesDelta(coverSeries),
    },
  ];
}

export function birdsEyeStewardshipSignals(
  picture: BirdsEyePicture,
  opts: { openMilestones?: number; overdueMilestones?: number } = {},
): StewardshipSignal[] {
  const open = opts.openMilestones ?? 0;
  const overdue = opts.overdueMilestones ?? 0;
  const liquid = picture.liquidYears;
  const concentration = picture.concentration;
  const shockAbs = Math.abs(picture.change);

  const liquidLight: TrafficLight =
    liquid === null ? "amber" : liquid >= 3 ? "green" : liquid >= 1.5 ? "amber" : "red";
  const concentrationLight: TrafficLight =
    concentration < 40 ? "green" : concentration < 55 ? "amber" : "red";
  const milestoneLight: TrafficLight = overdue > 0 ? "red" : open > 3 ? "amber" : "green";
  const shockLight: TrafficLight =
    shockAbs === 0 ? "green" : shockAbs / Math.max(picture.capital, 1) < 0.08 ? "amber" : "red";

  return [
    {
      id: "liquid-cover",
      label: "Liquidity runway",
      light: liquidLight,
      observed: liquid === null ? "Incomplete forecast" : `${liquid.toFixed(1)} years`,
      state: liquidLight === "green" ? "Comfortable" : liquidLight === "amber" ? "Watch" : "Tight",
      requirement: "Listed assets and cash cover ≥ 3 years of family use",
    },
    {
      id: "business-concentration",
      label: "Business concentration",
      light: concentrationLight,
      observed: `${concentration.toFixed(1)}%`,
      state:
        concentrationLight === "green"
          ? "Within appetite"
          : concentrationLight === "amber"
            ? "Elevated"
            : "Concentrated",
      requirement: "Operating business below 40% of family capital (amber to 55%)",
    },
    {
      id: "scenario-shock",
      label: "Market scenario",
      light: shockLight,
      observed: picture.change === 0 ? "Baseline" : formatCompactChange(picture.change, picture.currency),
      state: shockLight === "green" ? "Steady" : shockLight === "amber" ? "Stressed" : "Severe move",
      requirement: "Public-equity scenario stays inside an 8% capital swing",
    },
    {
      id: "stewardship-milestones",
      label: "Open milestones",
      light: milestoneLight,
      observed: overdue > 0 ? `${overdue} overdue · ${open} open` : `${open} open`,
      state: milestoneLight === "green" ? "On track" : milestoneLight === "amber" ? "Busy queue" : "Overdue work",
      requirement: "No overdue Birdhouse milestones; keep open count modest",
    },
  ];
}

function formatCompactChange(change: number, currency: string): string {
  const abs = Math.abs(change);
  const compact =
    abs >= 1e6 ? `${(change / 1e6).toFixed(2)}m` : abs >= 1e3 ? `${(change / 1e3).toFixed(0)}k` : change.toFixed(0);
  return `${change > 0 ? "+" : ""}${currency} ${compact}`;
}
