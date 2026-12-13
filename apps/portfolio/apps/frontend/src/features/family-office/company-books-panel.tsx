import { useState } from "react";
import type { FinanceBook } from "./finance-book-model";
import { readEffectivePolicy } from "./policy-engine";
import { investmentSchema } from "./investment-model";
import { selectedProfileId } from "@/features/profiles/session";
import { accountingSource, companyBooks, statementIntegrityFlags, statementIpsFlags, type CompanyBook } from "./company-books";
import { goldenBirdStatements, preparedStatementsMatch } from "./three-statement-model";
import { FinancialRecordTable } from "./financial-statement-sheets";

const money = (value: number, currency: string) => new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
const flagLabel = { pass: "Within the check", breach: "Needs reconciliation", missing: "Waiting for a figure", review: "Near the limit" };
const logoSrc = (file: string) => `${import.meta.env.BASE_URL ?? "/"}assets/accounting/${file}`;

function FlagList({ flags }: { flags: ReturnType<typeof statementIntegrityFlags> }) {
  return <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{flags.map(flag => <li key={flag.id} className="rounded-md border bg-card px-3 py-2"><p className="text-sm text-muted-foreground">{flag.name}</p><p className="font-medium">{flagLabel[flag.status]}</p><p className="text-sm">{flag.detail}</p></li>)}</ul>;
}

function Umbrella({ book }: { book: FinanceBook }) {
  const holding = book.entities.find(entity => entity.id === "holding");
  return <div className="grid gap-3 rounded-md border bg-card p-4">
    <p className="font-semibold">{holding?.name ?? "Golden Bird Holdings Ltd"}</p>
      <p className="max-w-3xl text-sm leading-6">The holding company owns the operating companies. The HUF is its own business entity, so its capital is not cancelled here. Solutions is the consulting firm and the other trades. All of them are in Tally.</p>
  </div>;
}

export function FamilyOfficeConsolidation({ book, compact = false }: { book: FinanceBook; compact?: boolean }) {
  return <section className="grid gap-4" aria-labelledby="umbrella-title">
    <div>
      <h2 id="umbrella-title" className="text-xl font-semibold">Umbrella holding company</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">One set of statements for the holding company and the other business entities.</p>
    </div>
    <Umbrella book={book} />
    {compact && <a className="text-sm font-medium underline" href="#statement-schedules">Open the statement schedules</a>}
  </section>;
}

function SourceNode({ company, mode, onMode }: { company: CompanyBook; mode: "associate" | "api"; onMode: (mode: "associate" | "api") => void }) {
  const source = accountingSource(company);
  return <li className="grid gap-2 rounded-md border bg-card p-3">
    {mode === "api" && <p className="rounded-md border border-(--warning-subtle-border) bg-(--warning-subtle) px-3 py-2 text-sm text-(--warning-subtle-foreground)">Ask an admin to configure the {company.system} API. These statements still read the saved book.</p>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 items-center rounded bg-white px-2"><img src={logoSrc(source.logo)} alt={company.system} className="h-6 w-auto" /></span>
        <div>
          <h3 className="font-semibold">{company.name}</h3>
          <p className="text-sm text-muted-foreground">{source.office}</p>
        </div>
      </div>
      <a className="text-sm underline" href={source.site} target="_blank" rel="noreferrer">{company.system} website</a>
    </div>
    <fieldset className="grid gap-2 text-sm">
      <legend className="font-medium">How this node is kept</legend>
      <label className="flex items-center gap-2"><input type="radio" name={`source-${company.id}`} checked={mode === "associate"} onChange={() => onMode("associate")} /> Associate enters {company.system}</label>
      <label className="flex items-center gap-2"><input type="radio" name={`source-${company.id}`} checked={mode === "api"} onChange={() => onMode("api")} /> Connect {company.system} by API</label>
    </fieldset>
  </li>;
}

export function CompanyBooksPanel({ book }: { book: FinanceBook }) {
  const companies = companyBooks(book);
  const [modes, setModes] = useState<Record<string, "associate" | "api">>({});
  const profile = selectedProfileId() ?? "static-demo";
  let policy = null;
  let policyError = "";
  try { policy = readEffectivePolicy(localStorage, profile); } catch (error) { policyError = error instanceof Error ? error.message : "The investment policy needs review."; }
  let investment = null;
  try {
    const raw = localStorage.getItem(`profile:${profile}:family-office:investment:1`);
    investment = raw ? investmentSchema.parse(JSON.parse(raw)) : null;
  } catch { investment = null; }
  const prepared = preparedStatementsMatch(book) ? goldenBirdStatements(book.asOf) : null;
  const ips = policyError
    ? [{ id: "ips-review", name: "Investment policy", status: "breach" as const, detail: policyError }]
    : statementIpsFlags(book, policy, investment);
  const apiSystems = [...new Set(companies.filter(company => modes[company.id] === "api").map(company => company.system))];
  return <section id="company-books" className="grid gap-3" aria-labelledby="company-books-title">
    {apiSystems.length > 0 && <p role="status" className="rounded-md border border-(--warning-subtle-border) bg-(--warning-subtle) px-3 py-2 text-sm text-(--warning-subtle-foreground)">Ask an admin to configure the API for {apiSystems.join(", ")}. No connection is open.</p>}
    <div>
      <h2 id="company-books-title" className="text-xl font-semibold">Accounting nodes</h2>
      <p className="mt-1 text-sm text-muted-foreground">Each business entity is a Tally node. An Associate enters it, or an admin configures the API.</p>
    </div>
    <ul className="grid gap-2 lg:grid-cols-2">{companies.map(company => <SourceNode key={company.id} company={company} mode={modes[company.id] ?? "associate"} onMode={mode => setModes(current => ({ ...current, [company.id]: mode }))} />)}</ul>
    <div className="grid gap-3"><h3 className="font-medium">Statement links</h3><FlagList flags={statementIntegrityFlags(book)} /></div>
    <div className="grid gap-3"><h3 className="font-medium">Investment policy on this cash flow</h3><p className="text-sm text-muted-foreground">What can go into the investment policy is read from this cash flow: the reserve, the distribution, and the allocation of family capital.</p><FlagList flags={ips} /></div>
    {prepared && <details className="rounded-md border p-4"><summary className="cursor-pointer font-medium">Drivers behind this year</summary>
      <div className="mt-3 grid gap-3">
        <FinancialRecordTable caption="Drivers behind the consolidated statements" headings={["Driver", prepared.currency]} rows={[
          ["Hospitality revenue", money(prepared.hospitality.income.find(row => row.id === "B-REV")!.amount, prepared.currency)],
          ["HUF income", money(prepared.huf.income.find(row => row.id === "U-REV")!.amount, prepared.currency)],
          ["Consulting and other trades", money(prepared.solutions.income.find(row => row.id === "S-REV")!.amount, prepared.currency)],
          ["Real estate revenue", money(prepared.property.income.find(row => row.id === "P-REV")!.amount, prepared.currency)],
          ["Depreciation charged", money(prepared.subsidiaries.concat(prepared.huf).reduce((sum, entity) => sum + (entity.income.find(row => row.id.endsWith("-DA"))?.amount ?? 0), 0), prepared.currency)],
          ["Dividends up to the holding company", money(prepared.dividend, prepared.currency)],
          ["Family office portfolio income", money(prepared.holding.income.find(row => row.id === "H-RETURN")!.amount, prepared.currency)],
          ["Earnings pickups eliminated", money(prepared.earningsPickup, prepared.currency)],
          ["Group net income", money(prepared.consolidatedNetIncome, prepared.currency)],
        ]} />
      </div>
    </details>}
  </section>;
}
