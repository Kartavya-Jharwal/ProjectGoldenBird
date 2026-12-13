import { financeBookDefaults, financeBookSchema, type FinanceBook } from "./finance-book-model";
import type { AccountingSystem } from "./company-books";

/** The family office consolidates operating companies under Golden Bird Holdings Ltd.
 * Each company has its own three statements. The holding company picks up earnings
 * and dividends, and consolidation removes those internal lines. Drivers feed income;
 * net income, depreciation, working capital, capex and debt roll into the balance
 * sheet and cash flow. Closing cash is the cash-flow result, and each entity balances. */
const taxRate = 0.25;
const listedSleeve = 7_200_000;
const privateSleeve = 800_000;
const holdingDebt = 1_000_000;
const ownerDistribution = 200_000;

const hospitalityDrivers = {
  revenue: 8_400_000,
  directShare: 0.32,
  staffShare: 0.28,
  otherShare: 0.18,
  depreciation: 480_000,
  interest: 144_000,
  capex: 650_000,
  dividend: 400_000,
  debtRepayment: 200_000,
  opening: { cash: 700_000, receivables: 620_000, inventory: 180_000, ppe: 11_400_000, payables: 540_000, debt: 2_400_000 },
  closing: { receivables: 700_000, inventory: 210_000, payables: 610_000 },
};

const propertyDrivers = {
  revenue: 2_400_000,
  directShare: 0.20,
  staffShare: 0.15,
  otherShare: 0.18,
  depreciation: 180_000,
  interest: 96_000,
  capex: 200_000,
  dividend: 0,
  debtRepayment: 100_000,
  opening: { cash: 250_000, receivables: 120_000, inventory: 0, ppe: 6_400_000, payables: 80_000, debt: 1_600_000 },
  closing: { receivables: 150_000, inventory: 0, payables: 110_000 },
};

export type StatementLine = {
  id: string;
  account: string;
  kind?: "asset" | "liability" | "equity" | "income" | "expense";
  category?: "cash" | "listed" | "private" | "operating" | "receivable" | "debt" | "payable" | "capital";
  flow?: "operating" | "investing" | "financing";
  amount: number;
  elimination: string;
};

export type EntityStatements = {
  id: string;
  name: string;
  system: AccountingSystem;
  openingCash: number;
  openingEquity: number;
  distributions: number;
  netIncome: number;
  closingCash: number;
  closingEquity: number;
  ebitda: number;
  unleveredFreeCashFlow: number;
  balances: StatementLine[];
  income: StatementLine[];
  movements: StatementLine[];
  checks: { balance: number; cash: number; equity: number };
};

export type GoldenBirdStatements = {
  asOf: string;
  currency: "GBP";
  hospitality: EntityStatements;
  property: EntityStatements;
  huf: EntityStatements;
  solutions: EntityStatements;
  holding: EntityStatements;
  subsidiaries: EntityStatements[];
  dividend: number;
  earningsPickup: number;
  consolidatedNetIncome: number;
};

type Drivers = typeof hospitalityDrivers;

const round = (value: number) => Math.round(value);

function checks(entity: Omit<EntityStatements, "checks">): EntityStatements["checks"] {
  const assets = entity.balances.filter(row => row.kind === "asset").reduce((sum, row) => sum + row.amount, 0);
  const claims = entity.balances.filter(row => row.kind !== "asset").reduce((sum, row) => sum + row.amount, 0);
  const movement = entity.movements.reduce((sum, row) => sum + row.amount, 0);
  return {
    balance: assets - claims,
    cash: entity.closingCash - entity.openingCash - movement,
    equity: entity.closingEquity - entity.openingEquity - entity.netIncome + entity.distributions,
  };
}

function buildOperating(input: {
  id: string;
  name: string;
  system: AccountingSystem;
  prefix: string;
  ownershipKey: string;
  dividendKey: string;
  parent: string;
  revenue: string;
  direct: string;
  staff: string;
  other: string;
  cash: string;
  receivables: string;
  inventory: string;
  ppe: string;
  payables: string;
  debt: string;
  capex: string;
  equity?: string;
  interest?: string;
  tax?: string;
  drivers: Drivers;
}): Omit<EntityStatements, "checks"> {
  const d = input.drivers;
  const direct = round(d.revenue * d.directShare);
  const staff = round(d.revenue * d.staffShare);
  const other = round(d.revenue * d.otherShare);
  const ebitda = d.revenue - direct - staff - other;
  const ebt = ebitda - d.depreciation - d.interest;
  const tax = round(ebt * taxRate);
  const netIncome = ebt - tax;
  const openingEquity = d.opening.cash + d.opening.receivables + d.opening.inventory + d.opening.ppe - d.opening.payables - d.opening.debt;
  const workingCapital = (d.closing.receivables - d.opening.receivables) + (d.closing.inventory - d.opening.inventory) - (d.closing.payables - d.opening.payables);
  const operatingCash = netIncome + d.depreciation - workingCapital;
  const unleveredFreeCashFlow = round((ebitda - d.depreciation) * (1 - taxRate) + d.depreciation - d.capex - workingCapital);
  const closingCash = d.opening.cash + operatingCash - d.capex - d.debtRepayment - d.dividend;
  const closingPpe = d.opening.ppe + d.capex - d.depreciation;
  const closingDebt = d.opening.debt - d.debtRepayment;
  const closingEquity = openingEquity + netIncome - d.dividend;
  const p = input.prefix;
  const income: StatementLine[] = [
    { id: `${p}-REV`, account: input.revenue, kind: "income", amount: d.revenue, elimination: "" },
    { id: `${p}-DIRECT`, account: input.direct, kind: "expense", amount: direct, elimination: "" },
    { id: `${p}-STAFF`, account: input.staff, kind: "expense", amount: staff, elimination: "" },
    { id: `${p}-OTHER`, account: input.other, kind: "expense", amount: other, elimination: "" },
    { id: `${p}-DA`, account: "Depreciation", kind: "expense", amount: d.depreciation, elimination: "" },
    ...(d.interest > 0 ? [{ id: `${p}-INTEREST`, account: input.interest ?? "Interest", kind: "expense" as const, amount: d.interest, elimination: "" }] : []),
    { id: `${p}-TAX`, account: input.tax ?? "Tax", kind: "expense", amount: tax, elimination: "" },
  ];
  const balances: StatementLine[] = [
    { id: `${p}-CASH`, account: input.cash, kind: "asset", category: "cash", amount: closingCash, elimination: "" },
    { id: `${p}-AR`, account: input.receivables, kind: "asset", category: "receivable", amount: d.closing.receivables, elimination: "" },
    ...(d.closing.inventory > 0 ? [{ id: `${p}-STOCK`, account: input.inventory, kind: "asset" as const, category: "operating" as const, amount: d.closing.inventory, elimination: "" }] : []),
    { id: `${p}-PPE`, account: input.ppe, kind: "asset", category: "operating", amount: closingPpe, elimination: "" },
    { id: `${p}-AP`, account: input.payables, kind: "liability", category: "payable", amount: d.closing.payables, elimination: "" },
    ...(closingDebt > 0 ? [{ id: `${p}-DEBT`, account: input.debt, kind: "liability" as const, category: "debt" as const, amount: closingDebt, elimination: "" }] : []),
    { id: `${p}-EQUITY`, account: input.equity ?? "Share capital and retained earnings", kind: "equity", category: "capital", amount: closingEquity, elimination: input.ownershipKey },
  ];
  const movements: StatementLine[] = [
    { id: `${p}-CFO`, account: "Operating cash after tax, depreciation and working capital", flow: "operating", amount: operatingCash, elimination: "" },
    { id: `${p}-CAPEX`, account: input.capex, flow: "investing", amount: -d.capex, elimination: "" },
    ...(d.debtRepayment > 0 ? [{ id: `${p}-DEBT-CF`, account: "Loan repayment", flow: "financing" as const, amount: -d.debtRepayment, elimination: "" }] : []),
    ...(d.dividend > 0 ? [{ id: `${p}-DIV-CF`, account: `Dividend paid to ${input.parent}`, flow: "financing" as const, amount: -d.dividend, elimination: input.dividendKey }] : []),
  ];
  return {
    id: input.id, name: input.name, system: input.system,
    openingCash: d.opening.cash, openingEquity, distributions: d.dividend, netIncome, ebitda, unleveredFreeCashFlow,
    closingCash, closingEquity, balances, income, movements,
  };
}

function buildHospitality() {
  return buildOperating({
    id: "business", name: "Golden Bird Hospitality Ltd", system: "Tally", prefix: "B",
    ownershipKey: "ownership-business", dividendKey: "dividend-business", parent: "Golden Bird Holdings Ltd",
    revenue: "Rooms, food and banqueting revenue", direct: "Direct operating costs", staff: "Staff costs",
    other: "Occupancy and other operating costs", cash: "Operating cash", receivables: "Trade receivables",
    inventory: "Food, beverage and stores", ppe: "Hotel property and equipment", payables: "Trade payables",
    debt: "Term loan", interest: "Interest on the term loan", tax: "Corporation tax", capex: "Hotel refurbishment and equipment", drivers: hospitalityDrivers,
  });
}

function buildProperty() {
  return buildOperating({
    id: "property", name: "Golden Bird Real Estate Ltd", system: "Tally", prefix: "P",
    ownershipKey: "ownership-property", dividendKey: "dividend-property", parent: "Golden Bird Holdings Ltd",
    revenue: "Rental income", direct: "Property operating costs", staff: "Staff costs",
    other: "Rates, insurance and other costs", cash: "Operating cash", receivables: "Rent receivable",
    inventory: "Stores", ppe: "Investment property and equipment", payables: "Trade payables",
    debt: "Property loan", interest: "Interest on the property loan", tax: "Corporation tax", capex: "Property improvements", drivers: propertyDrivers,
  });
}

const hufDrivers = {
  revenue: 720_000,
  directShare: 0.20,
  staffShare: 0.10,
  otherShare: 0.15,
  depreciation: 60_000,
  interest: 0,
  capex: 40_000,
  dividend: 0,
  debtRepayment: 0,
  opening: { cash: 120_000, receivables: 40_000, inventory: 0, ppe: 3_200_000, payables: 30_000, debt: 0 },
  closing: { receivables: 50_000, inventory: 0, payables: 40_000 },
};

const solutionsDrivers = {
  revenue: 960_000,
  directShare: 0.15,
  staffShare: 0.45,
  otherShare: 0.10,
  depreciation: 24_000,
  interest: 12_000,
  capex: 30_000,
  dividend: 0,
  debtRepayment: 20_000,
  opening: { cash: 80_000, receivables: 140_000, inventory: 0, ppe: 120_000, payables: 60_000, debt: 200_000 },
  closing: { receivables: 160_000, inventory: 0, payables: 70_000 },
};

function buildHuf() {
  return buildOperating({
    id: "huf", name: "Golden Bird HUF", system: "Tally", prefix: "U",
    ownershipKey: "", dividendKey: "", parent: "the coparceners",
    revenue: "Ancestral property and family-business income", direct: "Direct costs of the HUF", staff: "Staff costs",
    other: "Property upkeep and other costs", cash: "HUF cash", receivables: "HUF receivables",
    inventory: "Stores", ppe: "Ancestral immovable property", payables: "HUF creditors",
    debt: "HUF borrowing", equity: "HUF capital", tax: "Tax of the HUF", capex: "Ancestral property upkeep", drivers: hufDrivers,
  });
}

function buildSolutions() {
  return buildOperating({
    id: "solutions", name: "Golden Bird Solutions", system: "Tally", prefix: "S",
    ownershipKey: "ownership-solutions", dividendKey: "dividend-solutions", parent: "Golden Bird Holdings Ltd",
    revenue: "Consulting and other trade income", direct: "Project costs", staff: "Professional staff",
    other: "Practice costs", cash: "Practice cash", receivables: "Client receivables",
    inventory: "Stores", ppe: "Practice equipment", payables: "Practice creditors",
    debt: "Practice loan", interest: "Interest on the practice loan", tax: "Corporation tax", capex: "Practice equipment", drivers: solutionsDrivers,
  });
}

const investmentId: Record<string, string> = { business: "H-SUB", property: "H-PROP", solutions: "H-SOL" };

function buildHolding(subsidiaries: Omit<EntityStatements, "checks">[]): Omit<EntityStatements, "checks"> {
  const openingCash = 3_600_000;
  const portfolioIncome = 600_000;
  const officeCost = 160_000;
  const openingInvestment = subsidiaries.reduce((sum, company) => sum + company.openingEquity, 0);
  const openingEquity = openingCash + listedSleeve + privateSleeve + openingInvestment - holdingDebt;
  const earningsPickup = subsidiaries.reduce((sum, company) => sum + company.netIncome, 0);
  const netIncome = portfolioIncome - officeCost + earningsPickup;
  const dividends = subsidiaries.reduce((sum, company) => sum + company.distributions, 0);
  const closingCash = openingCash + portfolioIncome - officeCost + dividends - ownerDistribution;
  const closingEquity = openingEquity + netIncome - ownerDistribution;
  const income: StatementLine[] = [
    { id: "H-RETURN", account: "Listed and private portfolio income", kind: "income", amount: portfolioIncome, elimination: "" },
    { id: "H-OFFICE", account: "Family office costs", kind: "expense", amount: officeCost, elimination: "" },
    ...subsidiaries.map(company => ({
      id: company.id === "business" ? "H-PICKUP" : `H-${company.id.toUpperCase()}-PICKUP`,
      account: `Share of ${company.name} earnings`,
      kind: "income" as const,
      amount: company.netIncome,
      elimination: `equity-${company.id}`,
    })),
  ];
  const balances: StatementLine[] = [
    { id: "H-CASH", account: "Treasury cash", kind: "asset", category: "cash", amount: closingCash, elimination: "" },
    { id: "H-LISTED", account: "Liquid investment sleeve", kind: "asset", category: "listed", amount: listedSleeve, elimination: "" },
    { id: "H-PRIVATE", account: "Private investment sleeve", kind: "asset", category: "private", amount: privateSleeve, elimination: "" },
    ...subsidiaries.map(company => ({
      id: investmentId[company.id] ?? `H-${company.id.toUpperCase()}`,
      account: `${company.name} investment`,
      kind: "asset" as const,
      category: "private" as const,
      amount: company.closingEquity,
      elimination: company.balances.find(row => row.kind === "equity")!.elimination,
    })),
    { id: "H-DEBT", account: "Holding debt", kind: "liability", category: "debt", amount: holdingDebt, elimination: "" },
    { id: "H-EQUITY", account: "Family capital and reserves", kind: "equity", category: "capital", amount: closingEquity, elimination: "" },
  ];
  const movements: StatementLine[] = [
    { id: "H-CF", account: "Portfolio income received", flow: "operating", amount: portfolioIncome, elimination: "" },
    { id: "H-COST", account: "Family office costs paid", flow: "operating", amount: -officeCost, elimination: "" },
    ...subsidiaries.filter(company => company.distributions > 0).map(company => ({
      id: company.id === "business" ? "H-DIV-CF" : `H-${company.id.toUpperCase()}-DIV-CF`,
      account: `Dividend received from ${company.name}`,
      flow: "operating" as const,
      amount: company.distributions,
      elimination: company.movements.find(row => row.elimination.startsWith("dividend-"))!.elimination,
    })),
    { id: "H-DIST", account: "Owner distributions", flow: "financing", amount: -ownerDistribution, elimination: "" },
  ];
  return {
    id: "holding", name: "Golden Bird Holdings Ltd", system: "Tally",
    openingCash, openingEquity, distributions: ownerDistribution, netIncome, ebitda: portfolioIncome - officeCost, unleveredFreeCashFlow: 0,
    closingCash, closingEquity, balances, income, movements,
  };
}

export function goldenBirdStatements(asOf = "2026-11-05"): GoldenBirdStatements {
  const hospitalityCore = buildHospitality();
  const propertyCore = buildProperty();
  const hufCore = buildHuf();
  const solutionsCore = buildSolutions();
  const holdingCore = buildHolding([hospitalityCore, propertyCore, solutionsCore]);
  const hospitality = { ...hospitalityCore, checks: checks(hospitalityCore) };
  const property = { ...propertyCore, checks: checks(propertyCore) };
  const huf = { ...hufCore, checks: checks(hufCore) };
  const solutions = { ...solutionsCore, checks: checks(solutionsCore) };
  const holding = { ...holdingCore, checks: checks(holdingCore) };
  return {
    asOf, currency: "GBP", hospitality, property, huf, solutions, holding,
    subsidiaries: [hospitality, property, solutions],
    dividend: hospitality.distributions,
    earningsPickup: hospitality.netIncome + property.netIncome + solutions.netIncome,
    consolidatedNetIncome: holding.netIncome + huf.netIncome,
  };
}

function forecastMonths(asOf: string) {
  const [year, month] = asOf.split("-").map(Number);
  return Array.from({ length: 12 }, (_, index) => new Date(Date.UTC(year, month + index, 1)).toISOString().slice(0, 7));
}

/** Project the linked model into the office book. Sheets, consolidation,
 * valuation, forecasts and IPS facts read this book and no second ledger. */
export function goldenBirdManagementBook(asOf = "2026-11-05"): FinanceBook {
  const model = goldenBirdStatements(asOf);
  const currency = "GBP" as const;
  const entities = [model.holding, model.hospitality, model.huf, model.solutions, model.property];
  const row = <T extends StatementLine>(entity: string, line: T) => ({
    id: line.id, entity, account: line.account, currency, amount: line.amount, elimination: line.elimination,
  });
  const fcf = [model.hospitality.unleveredFreeCashFlow];
  for (let year = 0; year < 4; year++) fcf.push(round(fcf[year] * 1.06));
  return financeBookSchema.parse({
    source: "Consolidated family-office statements for Golden Bird Holdings Ltd. Every business entity is a Tally sample. Zoho Books and QuickBooks are ingest layers, not separate ledgers. The HUF is its own business entity and is not a subsidiary. No live accounting connection is open.",
    asOf, currency, wealthHistory: [], wealthOwnerIds: ["holding", "huf"], valuationAccountId: "H-SUB",
    fx: financeBookDefaults.fx.map(rate => ({ ...rate })),
    entities: entities.map(entity => ({
      id: entity.id, name: entity.name, currency, restrictedCash: false,
      openingCash: entity.openingCash, openingEquity: entity.openingEquity, capitalContributions: 0, distributions: entity.distributions,
    })),
    balances: entities.flatMap(entity => entity.balances.map(line => ({ ...row(entity.id, line), kind: line.kind!, category: line.category! }))),
    income: entities.flatMap(entity => entity.income.map(line => ({ ...row(entity.id, line), kind: line.kind! }))),
    movements: entities.flatMap(entity => entity.movements.map(line => ({ ...row(entity.id, line), category: line.flow! }))),
    forecast: forecastMonths(asOf).flatMap(month => ([
      { month, entity: "holding", currency, receipts: 50_000, operating: 14_000, capex: 5_000, distributions: 20_000, philanthropy: 5_000, ventures: 4_000, succession: 0, reserve: 800_000 },
      { month, entity: "business", currency, receipts: 750_000, operating: 620_000, capex: 55_000, distributions: 0, philanthropy: 0, ventures: 0, succession: 0, reserve: 400_000 },
      { month, entity: "property", currency, receipts: 200_000, operating: 140_000, capex: 20_000, distributions: 0, philanthropy: 0, ventures: 0, succession: 0, reserve: 200_000 },
      { month, entity: "huf", currency, receipts: 60_000, operating: 40_000, capex: 5_000, distributions: 0, philanthropy: 0, ventures: 0, succession: 0, reserve: 150_000 },
      { month, entity: "solutions", currency, receipts: 80_000, operating: 62_000, capex: 3_000, distributions: 0, philanthropy: 0, ventures: 0, succession: 0, reserve: 80_000 },
    ])),
    dcf: {
      source: "Unlevered free cash flow from the hospitality three-statement model, grown at 6% before a 2% terminal rate",
      currency, fcf, discount: 10, growth: 2, debt: model.hospitality.balances.find(line => line.id === "B-DEBT")!.amount,
      cash: model.hospitality.closingCash, ebitda: model.hospitality.ebitda, multiple: 8, ownership: 100,
    },
  });
}

export function preparedStatementsMatch(book: FinanceBook) {
  const prepared = goldenBirdManagementBook(book.asOf);
  const signature = (value: FinanceBook) => JSON.stringify([
    value.balances.map(row => [row.id, row.amount, row.elimination]),
    value.income.map(row => [row.id, row.amount, row.elimination]),
    value.movements.map(row => [row.id, row.amount, row.elimination]),
  ]);
  return signature(book) === signature(prepared);
}
