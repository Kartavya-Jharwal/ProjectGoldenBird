import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "@/components/office-charts";
import { cardSurfaceClassName } from "@fb/ui";
import { useDisplayMoney } from "./display-money";
import { readFinanceBook } from "./finance-book-model";
import {
  birdsEyeHistory,
  birdsEyeKpis,
  birdsEyeStewardshipSignals,
  type BirdsEyeKpi,
  type BirdsEyePicture,
  type BirdsEyePoint,
  type StewardshipSignal,
  type TrafficLight,
} from "./birds-eye-model";
import { decodeStewardship, seedStewardship, stewardshipKey } from "./office-stewardship-model";
import { dateOnly } from "./operations-model";
import { selectedProfileId } from "@/features/profiles/session";
import { chartEdgePadding, chartTooltip } from "./visual-primitives";
import { PolicySignalStrip } from "./policy-signal-strip";

function sparkPath(series: number[]): string {
  if (series.length < 2) return "";
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const width = 100;
  const height = 28;
  return series
    .map((value, index) => {
      const x = (index / (series.length - 1)) * width;
      const y = height - ((value - min) / span) * height;
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function BirdsEyeSparkline({ series, label }: { series: number[]; label: string }) {
  const d = sparkPath(series);
  if (!d) return <span className="birds-eye-spark birds-eye-spark--empty" aria-hidden="true" />;
  return (
    <svg className="birds-eye-spark" viewBox="0 0 100 28" role="img" aria-label={`${label} trend`}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BirdsEyeKpiTiles({ items }: { items: BirdsEyeKpi[] }) {
  return (
    <ul className="birds-eye-kpis" aria-label="Bird's-eye KPIs">
      {items.map(item => (
        <li key={item.id} className={`${cardSurfaceClassName} birds-eye-kpi`}>
          <div className="birds-eye-kpi-head">
            <span>{item.label}</span>
            <BirdsEyeSparkline series={item.series} label={item.label} />
          </div>
          <strong className="birds-eye-kpi-value">{item.value}</strong>
          <span className="birds-eye-kpi-delta">{item.deltaLabel}</span>
          <span className="birds-eye-kpi-detail">{item.detail}</span>
        </li>
      ))}
    </ul>
  );
}

function lightWord(light: TrafficLight): string {
  return light === "green" ? "Green" : light === "amber" ? "Amber" : "Red";
}

function BirdsEyeTrafficLights({ signals }: { signals: StewardshipSignal[] }) {
  return (
    <section className="birds-eye-lights" aria-label="Stewardship traffic-light KPIs">
      <div className="birds-eye-lights-head">
        <h2>Stewardship signals</h2>
        <Link to="/office/overview">Full stewardship studio ↗</Link>
      </div>
      <ul>
        {signals.map(signal => (
          <li key={signal.id} data-birds-eye-light={signal.light}>
            <span className="birds-eye-light" aria-hidden="true" />
            <div>
              <span className="birds-eye-light-label">{signal.label}</span>
              <strong>{signal.observed}</strong>
              <span className="birds-eye-light-state">
                {lightWord(signal.light)} · {signal.state}
              </span>
              <span className="birds-eye-light-limit">{signal.requirement}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="sr-only">
        Green is within appetite. Amber means watch or near a limit. Red means a stewardship threshold is breached or work is overdue.
      </p>
    </section>
  );
}

function BirdsEyeTrend({
  points,
  seeded,
  currency,
}: {
  points: BirdsEyePoint[];
  seeded: boolean;
  currency: string;
}) {
  const { money, axis } = useDisplayMoney(currency);
  const tickEvery = Math.max(1, Math.ceil(points.length / 5));
  return (
    <section className={`${cardSurfaceClassName} birds-eye-trend`} aria-label="Assets under stewardship trend">
      <div className="birds-eye-trend-head">
        <h2>Assets under stewardship</h2>
        <p>
          {seeded
            ? "Office seed curve · Counting House history not yet recorded"
            : `Dated valuations · ${currency}`}
        </p>
      </div>
      <div className="birds-eye-trend-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="asOf"
              padding={chartEdgePadding}
              minTickGap={28}
              interval={tickEvery - 1}
              tick={{ fill: "var(--foreground)", fillOpacity: 0.92, fontSize: 12 }}
              tickFormatter={value => String(value).slice(2, 7)}
            />
            <YAxis
              width={56}
              tick={{ fill: "var(--foreground)", fillOpacity: 0.92, fontSize: 12 }}
              tickFormatter={axis}
            />
            <Tooltip
              formatter={(value: number) => money(Number(value))}
              labelFormatter={label => String(label)}
              contentStyle={chartTooltip}
            />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="grossAum"
              name="Gross AUM"
              stroke="var(--chart-1)"
              fill="var(--chart-1)"
              fillOpacity={0.16}
              strokeWidth={2.5}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {seeded && (
        <p className="birds-eye-seed-note">
          Demonstration series labeled as office seed until wealth history is saved on Financial statements.
        </p>
      )}
    </section>
  );
}

function readMilestoneCounts(today = dateOnly()): { open: number; overdue: number } {
  const profile = selectedProfileId() ?? "static-demo";
  try {
    const raw = localStorage.getItem(stewardshipKey(profile));
    const links = raw ? decodeStewardship(raw) : seedStewardship(today);
    const openGoals = links.goals.filter(goal => goal.status === "Open");
    return {
      open: openGoals.length,
      overdue: openGoals.filter(goal => goal.targetDate < today).length,
    };
  } catch {
    const links = seedStewardship(today);
    const openGoals = links.goals.filter(goal => goal.status === "Open");
    return { open: openGoals.length, overdue: openGoals.filter(goal => goal.targetDate < today).length };
  }
}

export function BirdsEyeOverview({ picture }: { picture: BirdsEyePicture }) {
  const book = readFinanceBook();
  const { points, seeded } = birdsEyeHistory(book);
  const { shortMoney } = useDisplayMoney(picture.currency);
  const kpis = birdsEyeKpis(picture, points, shortMoney);
  const milestones = readMilestoneCounts();
  const signals = birdsEyeStewardshipSignals(picture, {
    openMilestones: milestones.open,
    overdueMilestones: milestones.overdue,
  });

  return (
    <div className="office-eye">
      <BirdsEyeKpiTiles items={kpis} />
      <div className="office-eye-board">
        <BirdsEyeTrend points={points} seeded={seeded} currency={picture.currency} />
        <BirdsEyeTrafficLights signals={signals} />
      </div>
      <PolicySignalStrip />
    </div>
  );
}
