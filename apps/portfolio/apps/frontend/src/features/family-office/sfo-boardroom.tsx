import { MetricGrid } from "./metric-grid";
import { useDisplayMoney } from "./display-money";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "@/components/office-charts";
import { investmentSchema, type InvestmentInput } from "./investment-model";
import { selectedProfileId } from "@/features/profiles/session";
import type { FinanceBook } from "./finance-book-model";
import { ingestLayers } from "./company-books";
import { WorksWith } from "./works-with";
import { boardroomBrief } from "./sfo-boardroom-model";
import { FinancialRecordTable } from "./financial-statement-sheets";
import { VisualPanel, chartEdgePadding, chartTooltip } from "./visual-primitives";

const logoSrc = (file: string) => `${import.meta.env.BASE_URL ?? "/"}assets/accounting/${file}`;
const pct = (value: number | null) => value === null ? "Waiting for a figure" : `${value.toFixed(1)}%`;

function readInvestment(): InvestmentInput | null {
  try {
    const raw = localStorage.getItem(`profile:${selectedProfileId() ?? "static-demo"}:family-office:investment:1`);
    return raw ? investmentSchema.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function Boardroom({ book }: { book: FinanceBook }) {
  const [investment] = useState(readInvestment);
  const brief = boardroomBrief(book, investment);
  const { money, shortMoney, axis } = useDisplayMoney(brief.currency);
  const maxStep = Math.max(...brief.waterfall.map(step => Math.abs(step.amount)), 1);
  const tierTotal = brief.tiers.reduce((sum, tier) => sum + tier.value, 0) || 1;
  return <div className="grid gap-4">
    <WorksWith
      eyebrow="Books and ingest"
      title="How a statement import lands"
      lede="Tally is the book for every business entity. Zoho Books and QuickBooks can hand figures in beside it. They do not become a second set of statements. An Associate can type the book, or an admin can configure an API. Until that API is open, these pages read the saved book."
      tools={ingestLayers.map(layer => ({ name: layer.system, detail: layer.system === "Tally" ? "The book. Every entity on this page is kept here." : "An ingest layer. Figures can arrive beside Tally. The statements stay one book.", mark: layer.system.slice(0, 2), href: layer.site, logo: logoSrc(layer.logo) }))}
      footnote="Product names belong to their owners. No accounting system is contacted from this page."
    />

    <section className="grid gap-2" aria-labelledby="boardroom-title">
      <h2 id="boardroom-title" className="text-lg font-semibold">Boardroom brief</h2>
      <div className="grid gap-2 md:grid-cols-3">
        {[
          ["Income statement", money(brief.netIncome), "Investment income, less office costs and grants."],
          ["Balance sheet", money(brief.fairValue), "Liquid holdings, business entities and liabilities."],
          ["Cash flow", money(brief.netCashAfterDraw), "After family drawings and recorded grants."],
        ].map(([title, figure, copy]) => <article key={title} className="rounded-md border px-3 py-2"><h3 className="text-sm text-muted-foreground">{title}</h3><p className="font-medium">{figure}</p><p className="text-sm text-muted-foreground">{copy}</p></article>)}
      </div>
      <MetricGrid items={[
          ["Net real return", pct(brief.netRealReturn), brief.feeSource === "mandate" ? "Return, less fees, tax and inflation." : "Return, less office cost, tax and inflation."],
          ["Liquidity cover", brief.liquidityCoverage === null ? "Waiting for a figure" : `${brief.liquidityCoverage.toFixed(1)} years`, "Cash and listed holdings over one year of burn."],
          ["Office expense", pct(brief.officeExpenseRatio), "Overhead over assets. Band 0.50–1.00%."],
          ["Capital-call cover", brief.capitalCallCoverage === null ? "No unfunded call" : `${brief.capitalCallCoverage.toFixed(1)}×`, brief.unfunded > 0 ? "Distributions plus cash, over unfunded calls." : `Cash buffer ${money(brief.cashBuffer)}.`],
          ["Cash after drawings", money(brief.netCashAfterDraw), brief.plannedGrants > 0 ? `Forecast grants ${money(brief.plannedGrants)}.` : "Operating cash less family drawings."],
        ].map(([label, value, detail]) => ({ label, value, detail }))}/>
    </section>

    <div className="grid gap-4 lg:grid-cols-2">
      <VisualPanel title="Liquidity bridge">
        <ol className="grid gap-2">
          {brief.waterfall.map(step => <li key={step.name} className="grid grid-cols-[9.5rem_minmax(0,1fr)_auto] items-center gap-2 text-sm">
            <span>{step.name}</span>
            <span className="h-2 rounded-full" style={{ width: `${Math.max(8, Math.abs(step.amount) / maxStep * 100)}%`, background: step.amount < 0 ? "var(--chart-4)" : "var(--chart-1)" }} />
            <span className="tabular-nums">{money(step.amount)}</span>
          </li>)}
        </ol>
      </VisualPanel>
      <VisualPanel title="Liquidity tiers">
        <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
          {brief.tiers.map((tier, index) => <span key={tier.name} style={{ width: `${tier.value / tierTotal * 100}%`, background: `var(--chart-${index + 1})` }} />)}
        </div>
        <ul className="mt-3 grid gap-2">{brief.tiers.map((tier, index) => <li key={tier.name} className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: `var(--chart-${index + 1})` }} />{tier.name}</span><span className="tabular-nums">{shortMoney(tier.value)}</span></li>)}</ul>
      </VisualPanel>
      <VisualPanel title="Calls against distributions">
        <div className="h-44"><ResponsiveContainer width="100%" height="100%"><LineChart data={brief.months}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis padding={chartEdgePadding} dataKey="month" tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} tickFormatter={value => String(value).slice(2)} minTickGap={28} /><YAxis width={48} tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} tickFormatter={axis} /><Tooltip formatter={value => money(Number(value))} contentStyle={chartTooltip} /><Legend formatter={value => <span className="text-foreground">{value}</span>} /><Line isAnimationActive={false} name="Called" dataKey="called" stroke="var(--chart-4)" dot={false} /><Line isAnimationActive={false} name="Distributions" dataKey="distributed" stroke="var(--chart-2)" dot={false} /><Line isAnimationActive={false} name="Treasury cash" dataKey="cash" stroke="var(--chart-1)" dot={false} /></LineChart></ResponsiveContainer></div>
      </VisualPanel>
      <VisualPanel title="Receipts against burn">
        <div className="h-44"><ResponsiveContainer width="100%" height="100%"><LineChart data={brief.months}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis padding={chartEdgePadding} dataKey="month" tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} tickFormatter={value => String(value).slice(2)} minTickGap={28} /><YAxis width={48} tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} tickFormatter={axis} /><Tooltip formatter={value => money(Number(value))} contentStyle={chartTooltip} /><Legend formatter={value => <span className="text-foreground">{value}</span>} /><Line isAnimationActive={false} name="Receipts" dataKey="receipts" stroke="var(--chart-1)" dot={false} /><Line isAnimationActive={false} name="Burn" dataKey="burn" stroke="var(--chart-4)" dot={false} /></LineChart></ResponsiveContainer></div>
      </VisualPanel>
    </div>

    <VisualPanel title="Sales and profitability">
      <div className="grid gap-3">
        <div className="h-36"><ResponsiveContainer width="100%" height="100%"><BarChart data={brief.sales.map(row => ({ name: row.name.replace("Golden Bird Hospitality Ltd", "Hotel").replace("Golden Bird Real Estate Ltd", "Property").replace("Golden Bird Solutions", "Advisory").replace("Golden Bird Holdings Ltd", "Holdings").replace("Golden Bird HUF", "HUF"), revenue: row.revenue }))}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis padding={chartEdgePadding} dataKey="name" tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} interval={0} /><YAxis width={48} tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} tickFormatter={axis} /><Tooltip formatter={value => money(Number(value))} contentStyle={chartTooltip} /><Bar isAnimationActive={false} name="Revenue" dataKey="revenue" fill="var(--chart-1)" /></BarChart></ResponsiveContainer></div>
        <FinancialRecordTable caption="Profit by business entity" headings={["Business entity", "Revenue", "Profit", "Margin"]} rows={brief.sales.map(row => [row.name.replace("Golden Bird ", ""), money(row.revenue), money(row.profit), row.revenue ? `${(row.profit / row.revenue * 100).toFixed(1)}%` : "—"])} />
      </div>
    </VisualPanel>
  </div>;
}
