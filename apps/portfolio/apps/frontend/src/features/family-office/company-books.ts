import { consolidateBook, fairValueWealth, forecastPolicyFacts, type FinanceBook } from "./finance-book-model";
import { evaluateRules, type EffectivePolicy, type PolicyFinding, type RuleKind } from "./policy-engine";
import { investmentPolicyFacts } from "./policy-dashboard";
import type { InvestmentInput } from "./investment-model";

export type AccountingSystem = "Tally" | "Zoho Books" | "QuickBooks";
export type IngestTone = "warning" | "success" | "info";

/** Tally is the book. The other systems are ingest layers, shown as callouts. */
export const ingestLayers: { system: AccountingSystem; site: string; logo: string; role: string; tone: IngestTone }[] = [
  { system: "Tally", site: "https://tallysolutions.com/", logo: "tally.svg", role: "Books on this page", tone: "warning" },
  { system: "Zoho Books", site: "https://www.zoho.com/books/", logo: "zoho.svg", role: "Ingest layer", tone: "success" },
  { system: "QuickBooks", site: "https://quickbooks.intuit.com/", logo: "quickbooks.svg", role: "Ingest layer", tone: "info" },
];

export const accountingSources: { system: AccountingSystem; entityId: string; site: string; logo: string; office: string }[] = [
  { system: "Tally", entityId: "holding", site: "https://tallysolutions.com/", logo: "tally.svg", office: "Umbrella company" },
  { system: "Tally", entityId: "business", site: "https://tallysolutions.com/", logo: "tally.svg", office: "Hospitality" },
  { system: "Tally", entityId: "huf", site: "https://tallysolutions.com/", logo: "tally.svg", office: "Hindu undivided family" },
  { system: "Tally", entityId: "solutions", site: "https://tallysolutions.com/", logo: "tally.svg", office: "Consulting and other trades" },
  { system: "Tally", entityId: "property", site: "https://tallysolutions.com/", logo: "tally.svg", office: "Real estate" },
];

export type LedgerRow = {
  id: string;
  account: string;
  group: string;
  statement: "Balance sheet" | "Income statement" | "Cash flow";
  amount: number;
};

export type CompanyBook = {
  id: string;
  name: string;
  system: AccountingSystem;
  rows: LedgerRow[];
};

/** Every business entity on this page is kept in Tally. */
export function accountingSystem(_entity?: { id: string; name: string }): AccountingSystem {
  return "Tally";
}

export function accountingSource(entity: { id: string }) {
  return accountingSources.find(source => source.entityId === entity.id) ?? accountingSources[0];
}

function tallyGroup(account: string, kind: string, category?: string) {
  if (kind === "income") return /revenue|rooms|sales/i.test(account) ? "Sales accounts" : "Indirect income";
  if (kind === "expense") return /direct/i.test(account) ? "Direct expenses" : "Indirect expenses";
  if (category === "cash") return "Bank accounts";
  if (category === "receivable") return "Sundry debtors";
  if (category === "payable") return "Sundry creditors";
  if (category === "debt") return "Loans (liability)";
  if (category === "capital" || kind === "equity") return "Capital account";
  if (/stock|stores|inventory/i.test(account)) return "Stock-in-hand";
  if (category === "operating") return "Fixed assets";
  if (category === "listed" || category === "private") return "Investments";
  return "Current assets";
}

function accountType(account: string, kind: string, category?: string) {
  if (kind === "income") return "Income";
  if (kind === "expense") return "Expense";
  if (category === "cash") return "Bank";
  if (category === "receivable") return "Accounts receivable";
  if (category === "payable") return "Accounts payable";
  if (category === "debt") return "Long term liability";
  if (category === "capital" || kind === "equity") return "Equity";
  if (/stock|stores|inventory/i.test(account)) return "Other current asset";
  if (category === "operating") return "Fixed asset";
  if (category === "listed" || category === "private") return "Other asset";
  return "Other current asset";
}

/** Ledger labels over the saved book. Amounts are not copied from a second source. */
export function companyBooks(book: FinanceBook): CompanyBook[] {
  const order = (id: string) => ({ holding: 0, business: 1, huf: 2, solutions: 3, property: 4 } as Record<string, number>)[id] ?? 5;
  const ranked = [...book.entities].sort((a, b) => order(a.id) - order(b.id));
  return ranked.map(entity => {
    const system = accountingSystem(entity);
    const label = (account: string, kind: string, category?: string) => system === "Tally" ? tallyGroup(account, kind, category) : accountType(account, kind, category);
    const rows: LedgerRow[] = [
      ...book.balances.filter(row => row.entity === entity.id).map(row => ({ id: row.id, account: row.account, group: label(row.account, row.kind, row.category), statement: "Balance sheet" as const, amount: row.kind === "asset" ? row.amount : -row.amount })),
      ...book.income.filter(row => row.entity === entity.id).map(row => ({ id: row.id, account: row.account, group: label(row.account, row.kind), statement: "Income statement" as const, amount: row.kind === "income" ? row.amount : -row.amount })),
      ...book.movements.filter(row => row.entity === entity.id).map(row => ({ id: row.id, account: row.account, group: row.category === "operating" ? "Operating" : row.category === "investing" ? "Investing" : "Financing", statement: "Cash flow" as const, amount: row.amount })),
    ];
    return { id: entity.id, name: entity.name, system, rows };
  });
}

/** Figures the capital and statements screens read from the consolidated book. */
export function consolidationFacts(book: FinanceBook) {
  const consolidated = consolidateBook(book);
  const depreciation = book.income.filter(row => /depreciation/i.test(row.account)).reduce((sum, row) => sum + row.amount, 0);
  const tax = book.income.filter(row => /tax/i.test(row.account)).reduce((sum, row) => sum + row.amount, 0);
  const distributions = book.entities.filter(entity => book.wealthOwnerIds.includes(entity.id)).reduce((sum, entity) => sum + entity.distributions, 0);
  const dividends = book.movements.filter(row => row.elimination.startsWith("dividend-") && row.amount > 0).reduce((sum, row) => sum + row.amount, 0);
  return {
    netIncome: consolidated.netIncome,
    depreciation,
    tax,
    distributions,
    retained: consolidated.netIncome - distributions,
    dividends,
    cash: consolidated.cash,
    equity: consolidated.equity,
    assets: consolidated.assets,
    liabilities: consolidated.liabilities,
  };
}

export type BookFlag = { id: string; name: string; status: "pass" | "breach" | "missing" | "review"; detail: string };

export function statementIntegrityFlags(book: FinanceBook): BookFlag[] {
  try {
    const consolidated = consolidateBook(book);
    const failed = consolidated.entityChecks.filter(row => Math.abs(row.balance) > 0.01 || Math.abs(row.cashResidual) > 0.01 || Math.abs(row.equityResidual) > 0.01);
    return [
      { id: "balance", name: "Balance sheet", status: Math.abs(consolidated.balanceResidual) <= 0.01 && failed.length === 0 ? "pass" : "breach", detail: failed.length ? failed.map(row => row.name).join(", ") : "Assets equal liabilities and equity after eliminations." },
      { id: "cash", name: "Cash bridge", status: consolidated.entityChecks.every(row => Math.abs(row.cashResidual) <= 0.01) ? "pass" : "breach", detail: "Closing cash equals opening cash plus the cash-flow statement." },
      { id: "equity", name: "Earnings to equity", status: consolidated.entityChecks.every(row => Math.abs(row.equityResidual) <= 0.01) ? "pass" : "breach", detail: "Closing equity equals opening equity plus net income less distributions." },
    ];
  } catch (error) {
    return [{ id: "statements", name: "Three statements", status: "missing", detail: error instanceof Error ? error.message : "The saved book could not be read." }];
  }
}

/** Facts the activated policy scores. Allocation stays on the mandate; cash, concentration and office cost are read from this book. */
export function capitalPolicyFacts(book: FinanceBook, investment: InvestmentInput) {
  const wealth = fairValueWealth(book);
  const operating = wealth.positions.filter(position => position.category === "operating-business").reduce((sum, position) => sum + position.value, 0);
  const officeCost = book.income.filter(row => row.kind === "expense" && /office cost/i.test(row.account)).reduce((sum, row) => sum + row.amount, 0);
  return {
    ...investmentPolicyFacts(investment),
    ...forecastPolicyFacts(book),
    operatingPercent: wealth.grossAum > 0 ? operating / wealth.grossAum * 100 : undefined,
    feePercent: wealth.grossAum > 0 ? officeCost / wealth.grossAum * 100 : undefined,
  };
}

/** IPS lights for this book. Allocation percentages stay on the investment mandate; reserve, distributions, concentration and office cost are read from the statements. */
export function statementIpsFlags(book: FinanceBook, policy: EffectivePolicy | null, investment: InvestmentInput | null): BookFlag[] {
  if (!policy) return [{ id: "ips", name: "Investment policy", status: "missing", detail: "Activate the reviewed investment policy to score these books." }];
  if (!investment) return [{ id: "ips", name: "Investment policy", status: "missing", detail: "Save the investment mandate before scoring allocation limits." }];
  let reserveAmount: number | undefined;
  let distributionPercent: number | undefined;
  try {
    const facts = forecastPolicyFacts(book);
    reserveAmount = facts.reserveAmount;
    distributionPercent = facts.distributionPercent;
  } catch (error) {
    return [{ id: "ips-facts", name: "Statement facts", status: "breach", detail: error instanceof Error ? error.message : "Statement facts are not ready for the IPS." }];
  }
  const findings: PolicyFinding[] = evaluateRules(policy, { ...capitalPolicyFacts(book, investment), reserveAmount, distributionPercent }, ["cash-minimum", "equity-maximum", "illiquid-maximum", "distribution-maximum", "operating-maximum", "fee-maximum", "reserve-minimum", "excluded-sector"]);
  const labels: Record<RuleKind, string> = { "cash-minimum": "Cash allocation", "equity-maximum": "Public equities", "illiquid-maximum": "Illiquid assets", "distribution-maximum": "Distributions", "operating-maximum": "Operating companies", "fee-maximum": "Family office costs", "reserve-minimum": "Succession reserve", "excluded-sector": "Values screen", "approval-threshold": "Independent approval" };
  return findings.map(finding => {
    const rule = policy.rules.find(row => row.id === finding.ruleId);
    const near = finding.status === "pass" && finding.kind !== "excluded-sector" && rule && Math.abs(Number(finding.observed) - rule.value) <= Math.max(0.1, rule.value * 0.1);
    return {
      id: finding.ruleId,
      name: labels[finding.kind],
      status: finding.status === "breach" ? "breach" : finding.status === "missing" ? "missing" : near ? "review" : "pass",
      detail: finding.kind === "excluded-sector" ? `${finding.requirement}. Holdings: ${finding.observed}.` : finding.kind === "reserve-minimum" ? `${finding.requirement}. Forecast reserve ${Number(finding.observed).toLocaleString("en-GB", { style: "currency", currency: policy.currency, maximumFractionDigits: 0 })}.` : `${finding.requirement}. Observed ${finding.observed}%.`,
    };
  });
}
