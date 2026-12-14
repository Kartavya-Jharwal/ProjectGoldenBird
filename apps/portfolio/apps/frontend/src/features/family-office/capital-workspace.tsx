import { OfficeCommitments } from "./birdhouse-commitments";
import { MetricGrid } from "./metric-grid";
import { CurrencyPicker } from "./currency-picker";
import { useDisplayMoney } from "./display-money";
import { useState, lazy, Suspense } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "@/components/office-charts";
import { Button } from "@fb/ui";
import { useScenario, NumberField } from "./finance-ui";
import { financeBookKey, financeBookSchema, financeBookDefaults, fairValueWealth, dcfValue, cashForecast, type FinanceBook } from "./finance-book-model";
import { calculateIht, ihtKey, ihtSchema } from "./estate-iht-model";
import { selectedProfileId } from "@/features/profiles/session";
import { FamilyOfficeShell } from "./family-office-shell";
import { DetailPanel, VisualPanel, Stat, chartTooltip, chartEdgePadding } from "./visual-primitives";
import { CompanyBooksPanel, FamilyOfficeConsolidation } from "./company-books-panel";
import { FinancialStatementSheets } from "./financial-statement-sheets";
import { Boardroom } from "./sfo-boardroom";
const DetailedBook = lazy(() => import("./finance-book-workspace"));

export function useOfficeCapital() { return useScenario(financeBookKey(), financeBookSchema, financeBookDefaults); }

function CurrencyDesk({ book }: { book: FinanceBook }) {
  const { currency, quote } = useDisplayMoney(book.currency);
  const wealth = fairValueWealth(book);
  const byCurrency = new Map<string, number>();
  for (const position of wealth.positions) {
    const record = book.balances.find(row => row.id === position.id);
    const code = record?.currency ?? book.currency;
    byCurrency.set(code, (byCurrency.get(code) ?? 0) + position.value);
  }
  const rows = [...byCurrency].sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((sum, [, value]) => sum + value, 0) || 1;
  const sleeveCodes = [...new Set(wealth.positions.map(p => book.balances.find(row => row.id === p.id)?.currency ?? book.currency))].sort();
  return <section className="fo-currency-desk" aria-labelledby="currency-desk-title">
    <div className="fo-currency-desk-copy">
      <h2 id="currency-desk-title">Reporting and display currency</h2>
      <p>Books stay in original currency. Consolidated figures report in <strong>{book.currency}</strong> at the saved FX table. Display can switch to INR or SGD without rewriting the ledger.</p>
    </div>
    <div className="fo-currency-desk-rates">
      <p className="fo-currency-desk-label">FX into {book.currency} · {book.asOf}</p>
      <ul>{book.fx.map(rate => <li key={rate.currency}><span>{rate.currency}</span><strong>{rate.closing.toFixed(4)}</strong><small>avg {rate.average.toFixed(4)}</small></li>)}</ul>
      {quote && book.currency === "GBP" && currency !== "GBP" && <p className="text-xs text-muted-foreground">Display · Frankfurter {quote.date}: £1 = {currency === "INR" ? `₹${quote.rates.INR}` : `SGD ${quote.rates.SGD}`}</p>}
    </div>
    <div className="fo-currency-desk-mix">
      <p className="fo-currency-desk-label">Stewardship assets by currency of record · {sleeveCodes.join(" · ")}</p>
      <ul>{rows.map(([code, value], index) => <li key={code}>
        <span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: `var(--chart-${index + 1})` }} />{code}</span>
        <span className="tabular-nums">{(value / total * 100).toFixed(1)}%</span>
      </li>)}</ul>
    </div>
  </section>;
}

export function CapitalStats({ book }: {
    book: FinanceBook;
}) {
  const w = fairValueWealth(book);
  const last = cashForecast(book).filter(row => row.entity === "holding").at(-1);
  const { money, shortMoney } = useDisplayMoney(book.currency);
  const sleeves = [...new Set(w.positions.map(p => book.balances.find(row => row.id === p.id)?.currency ?? book.currency))].sort().join(" · ");
  return <MetricGrid items={[
    { label: "Assets under stewardship", value: shortMoney(w.grossAum), detail: money(w.grossAum) + " across " + w.positions.length + " positions · reported " + book.currency + " · " + book.asOf },
    { label: "Treasury liquidity", value: shortMoney(w.liquidAssets), detail: money(w.liquidAssets) + " in cash and listed investments" },
    { label: "Operating-business concentration", value: w.businessConcentration === null ? "—" : (w.businessConcentration * 100).toFixed(1) + "%", detail: money(w.business) + " in operating businesses · " + money(w.fairValue) + " consolidated family capital" },
    { label: "12-month cash headroom", value: last ? shortMoney(last.headroom) : "—", detail: last ? last.month + " · " + money(last.closing) + " closing cash less " + money(last.reserveBase) + " protected reserve · sleeves " + sleeves : "No holding company forecast" },
  ]}/>;
}

export function CapitalAllocation({ book }: {
    book: FinanceBook;
}) {
  const { money: gbp, shortMoney } = useDisplayMoney(book.currency);
  const w = fairValueWealth(book);
  const buckets = new Map<string, number>();
  for (const p of w.positions) {
    const name = p.entity === "huf" ? "Hindu undivided family" : p.category === "operating-business" ? "Operating companies" : p.category === "listed" ? "Liquid investments" : p.category === "private" ? "Private investments" : "Treasury cash";
    buckets.set(name, (buckets.get(name) ?? 0) + p.value);
  }
  const data = [...buckets].map(([name, value]) => ({ name, value }));
  return <VisualPanel title="Capital allocation" to="/office/finance">
    <p className="mb-3 text-sm text-muted-foreground">Consolidated fair-value mix · {book.currency} reporting</p>
    <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie isAnimationActive={false} data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={3}>{data.map((p, i) => <Cell key={p.name} fill={`var(--chart-${i + 1})`}/>)}</Pie><Tooltip formatter={v => gbp(Number(v))} contentStyle={chartTooltip}/></PieChart></ResponsiveContainer></div>
    <div className="space-y-2">{data.map((p, i) => <div key={p.name} className="flex items-center justify-between gap-2 text-sm"><span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: `var(--chart-${i + 1})` }}/>{p.name}</span><span>{shortMoney(p.value)}</span></div>)}</div>
  </VisualPanel>;
}

export function CapitalHistory({ book }: {
    book: FinanceBook;
}) {
  const { money: gbp, axis } = useDisplayMoney(book.currency);
  const data = [...book.wealthHistory].sort((a, b) => a.asOf.localeCompare(b.asOf));
  return <VisualPanel title="Capital through time">
    {data.length < 2 ? <p className="text-sm text-muted-foreground">Record at least two dated valuations to draw the stewardship curve.</p> : <>
      <p className="mb-3 text-sm text-muted-foreground">Gross AUM and family capital · monthly observations · {book.currency}</p>
      <div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)"/>
        <XAxis padding={chartEdgePadding} tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} dataKey="asOf" tickFormatter={v => String(v).slice(2, 7)} minTickGap={28}/>
        <YAxis tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} width={64} tickFormatter={axis}/>
        <Tooltip formatter={v => gbp(Number(v))} contentStyle={chartTooltip}/>
        <Legend formatter={value => <span className="text-foreground">{value}</span>}/>
        <Area isAnimationActive={false} name="Assets under stewardship" dataKey="grossAum" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={.16} strokeWidth={2.5}/>
        <Area isAnimationActive={false} name="Family capital" dataKey="netWealth" stroke="var(--chart-5)" fill="var(--chart-5)" fillOpacity={.08} strokeWidth={2}/>
      </AreaChart></ResponsiveContainer></div>
    </>}
  </VisualPanel>;
}

export function ValuationVisual({ book, onChange }: {
    book: FinanceBook;
    onChange: (b: FinanceBook) => void;
}) {
  const { money: gbp, shortMoney, axis } = useDisplayMoney(book.currency);
  const d = dcfValue(book.dcf), [editing, setEditing] = useState(false);
  const series = [{ name: "DCF", value: d.equity }, { name: "EBITDA multiple", value: d.multipleEquity }];
  return <VisualPanel title="Operating-business valuation">
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <div className="grid grid-cols-2 gap-3"><Stat label="DCF equity value" value={shortMoney(d.equity)}/><Stat label="Multiple equity value" value={shortMoney(d.multipleEquity)}/></div>
        <div className="mt-5 h-44"><ResponsiveContainer width="100%" height="100%"><BarChart data={series} layout="vertical"><XAxis padding={chartEdgePadding} tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} type="number" tickFormatter={axis}/><YAxis tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} type="category" dataKey="name" width={110}/><Tooltip formatter={v => gbp(Number(v))} contentStyle={chartTooltip}/><Bar isAnimationActive={false} dataKey="value" name="Equity value" radius={4}>{series.map((s, i) => <Cell key={s.name} fill={`var(--chart-${i + 1})`}/>)}</Bar></BarChart></ResponsiveContainer></div>
        <Button variant="outline" onClick={() => setEditing(!editing)}>Adjust valuation assumptions</Button>
        {editing && <div className="mt-4 grid gap-3 sm:grid-cols-2">{([["discount", "WACC %"], ["growth", "Terminal growth %"], ["ebitda", `EBITDA (${book.currency})`], ["multiple", "EV / EBITDA"]] as const).map(([key, label]) => <NumberField key={key} label={label} value={book.dcf[key]} onChange={v => { if (key === "growth" && v >= book.dcf.discount || key === "discount" && v <= book.dcf.growth) return; onChange({ ...book, dcf: { ...book.dcf, [key]: v } }); }}/>)}</div>}
      </div>
      <div>
        <p className="mb-3 text-sm text-muted-foreground">DCF sensitivity · equity value ({book.currency})</p>
        <div className="overflow-x-auto"><table className="w-full text-center text-sm" aria-label="DCF sensitivity"><thead><tr><th className="p-2">WACC / growth</th>{[-1, 0, 1].map(g => <th className="p-2" key={g}>{book.dcf.growth + g}%</th>)}</tr></thead><tbody>{[-1, 0, 1].map((delta, i) => <tr key={delta}><th className="p-2">{book.dcf.discount + delta}%</th>{[-1, 0, 1].map((g, j) => <td key={g} className="border border-background p-2 font-medium" style={{ background: `color-mix(in srgb, var(--chart-1) ${12 + (2 - i + j) * 9}%, var(--card))` }}>{book.dcf.discount + delta > book.dcf.growth + g ? shortMoney(dcfValue(book.dcf, book.dcf.discount + delta, book.dcf.growth + g).equity) : "--"}</td>)}</tr>)}</tbody></table></div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><p><span className="block text-muted-foreground">Terminal value / EV</span>{(d.terminalPV / d.enterprise * 100).toFixed(1)}%</p><p><span className="block text-muted-foreground">Five-year cash-flow PV</span>{shortMoney(d.pv)}</p></div>
      </div>
    </div>
  </VisualPanel>;
}

export function LiquidityVisual({ book }: {
    book: FinanceBook;
}) {
  const { money: gbp, axis } = useDisplayMoney(book.currency);
  const data = cashForecast(book).filter(r => r.entity === "holding");
  return <VisualPanel title="Cash runway and succession reserve">
    <p className="mb-3 text-sm text-muted-foreground">Holding-company treasury vs protected reserve · {book.currency}</p>
    <div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke="var(--border)"/>
      <XAxis padding={chartEdgePadding} tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} dataKey="month" tickFormatter={v => String(v).slice(2)} minTickGap={25}/>
      <YAxis tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} width={60} tickFormatter={axis}/>
      <Tooltip formatter={v => gbp(Number(v))} contentStyle={chartTooltip}/>
      <Legend formatter={value => <span className="text-foreground">{value}</span>}/>
      <Area isAnimationActive={false} name="Treasury cash" dataKey="closing" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={.12} strokeWidth={2}/>
      <Area isAnimationActive={false} name="Protected reserve" dataKey="reserveBase" stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={.08} strokeWidth={2}/>
    </AreaChart></ResponsiveContainer></div>
  </VisualPanel>;
}

export function EstateFundingVisual() {
  const { money: gbp, shortMoney, axis } = useDisplayMoney("GBP");
  let data: ReturnType<typeof calculateIht> | null = null;
  try {
    const raw = localStorage.getItem(ihtKey(selectedProfileId() ?? "static-demo"));
    if (raw) data = calculateIht(ihtSchema.parse(JSON.parse(raw)));
  } catch { /* Estate plan may be unset. */ }
  return <VisualPanel title="Succession liquidity" action="Open estate plan" to="/office/business?tab=estate">{data ? <>
    <div className="mb-4 grid grid-cols-2 gap-3"><Stat label="Estate liability" value={shortMoney(data.totalTax)}/><Stat label="Peak funding gap" value={shortMoney(Math.max(...data.liquiditySchedule.map(r => r.shortfall)))}/></div>
    <div className="h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.liquiditySchedule} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
      <XAxis padding={chartEdgePadding} tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} dataKey="month" tickFormatter={v => `M${v}`}/>
      <YAxis tick={{ fill: "var(--foreground)", fillOpacity: 0.9 }} width={55} tickFormatter={axis}/>
      <Tooltip formatter={v => gbp(Number(v))} contentStyle={chartTooltip}/>
      <Legend formatter={value => <span className="text-foreground">{value}</span>}/>
      <Bar isAnimationActive={false} name="Available funding" dataKey="funding" fill="var(--chart-1)"/>
      <Bar isAnimationActive={false} name="Liability due" dataKey="cumulativeDue" fill="var(--chart-4)"/>
    </BarChart></ResponsiveContainer></div>
  </> : <p>Open the estate plan to configure funding.</p>}</VisualPanel>;
}

export function CapitalWorkspace() {
  const state = useOfficeCapital(), b = state.value;
  return <div className="space-y-4">
    <section className="fo-counting-intro" aria-labelledby="counting-intro-title">
      <p className="fo-lens-eyebrow">Finance first</p>
      <h2 id="counting-intro-title">Institutional capital desk for a single family</h2>
      <p>Start with consolidated wealth, liquidity and valuation — the same desk a family office CIO opens before allocation and scenario work. Multi-currency sleeves consolidate into {b.currency}; display currency is presentation only.</p>
    </section>
    <OfficeCommitments/>
    <CurrencyDesk book={b}/>
    <FamilyOfficeConsolidation book={b} compact/>
    <Boardroom book={b}/>
    <div id="statement-schedules"><DetailPanel title="Statement schedules"><div id="financial-statement-sheets"><FinancialStatementSheets book={b}/></div></DetailPanel></div>
    <CompanyBooksPanel book={b}/>
    <CapitalStats book={b}/>
    <VisualPanel title="Liquidity event sequence">
      <div className="grid gap-4 md:grid-cols-3">
        <section className="grid gap-2"><h3 className="font-semibold">1. Confirm sources and triggers</h3><p className="text-sm text-muted-foreground">Confirm treasury cash, dividends and claims before treating a sale or capital call as available.</p></section>
        <section className="grid gap-2"><h3 className="font-semibold">2. Protect the reserve</h3><p className="text-sm text-muted-foreground">Hold the reserve before discretionary distributions. Negative headroom goes to review before approval.</p></section>
        <section className="grid gap-2"><h3 className="font-semibold">3. Sequence execution</h3><p className="text-sm text-muted-foreground">Pay committed obligations, then approved drawings. Record the owner and the evidence before cash leaves.</p></section>
      </div>
    </VisualPanel>
    {state.error && <p role="alert">{state.error}</p>}
    <div className="grid gap-5 lg:grid-cols-3"><CapitalAllocation book={b}/><div className="lg:col-span-2"><CapitalHistory book={b}/></div></div>
    <ValuationVisual book={b} onChange={state.update}/>
    <div className="grid gap-5 lg:grid-cols-2"><LiquidityVisual book={b}/><EstateFundingVisual /></div>
    <DetailPanel title="Statement detail and financial inputs"><Suspense fallback={<p>Opening financial records...</p>}><DetailedBook /></Suspense></DetailPanel>
  </div>;
}

export default function CapitalPage() {
  return <FamilyOfficeShell title="Capital & liquidity" action={<CurrencyPicker/>}>
    <CapitalWorkspace />
  </FamilyOfficeShell>;
}
