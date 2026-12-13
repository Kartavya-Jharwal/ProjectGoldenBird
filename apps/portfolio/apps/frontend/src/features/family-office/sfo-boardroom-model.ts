import { cashForecast, consolidateBook, fairValueWealth, type FinanceBook } from "./finance-book-model";
import { investmentDefaults, type InvestmentInput } from "./investment-model";

export type BoardroomStep = { name: string; amount: number };
export type BoardroomTier = { name: string; detail: string; value: number };
export type BoardroomSale = { name: string; revenue: number; profit: number };
export type BoardroomMonth = { month: string; called: number; distributed: number; cash: number; receipts: number; burn: number };

/** Figures for the single-page brief. Every amount is read from the saved book. */
export function boardroomBrief(book: FinanceBook, investment: InvestmentInput | null = null) {
  const consolidated = consolidateBook(book);
  const wealth = fairValueWealth(book);
  const fx = (currency: string, kind: "average" | "closing") => book.fx.find(row => row.currency === currency)![kind];
  const incomeBase = (row: { amount: number; currency: string }) => row.amount * fx(row.currency, "average");
  const portfolioIncome = book.income.filter(row => row.kind === "income" && /portfolio income/i.test(row.account)).reduce((sum, row) => sum + incomeBase(row), 0);
  const officeCost = book.income.filter(row => row.kind === "expense" && /office cost/i.test(row.account)).reduce((sum, row) => sum + incomeBase(row), 0);
  const tax = book.income.filter(row => row.kind === "expense" && /tax/i.test(row.account)).reduce((sum, row) => sum + incomeBase(row), 0);
  const portfolioBase = wealth.positions.filter(row => row.category === "listed" || row.category === "private").reduce((sum, row) => sum + row.value, 0);
  const portfolioReturn = portfolioBase > 0 ? portfolioIncome / portfolioBase * 100 : null;
  const mandateFee = investment && investment.securities.reduce((sum, row) => sum + row.current, 0) > 0
    ? investment.securities.reduce((sum, row) => sum + row.fee * row.current, 0) / investment.securities.reduce((sum, row) => sum + row.current, 0)
    : null;
  const feeDrag = mandateFee ?? (portfolioBase > 0 ? officeCost / portfolioBase * 100 : null);
  const taxDrag = portfolioBase > 0 ? tax / portfolioBase * 100 : null;
  const inflation = investment?.inflation ?? investmentDefaults.inflation;
  const netRealReturn = portfolioReturn !== null && feeDrag !== null && taxDrag !== null ? portfolioReturn - feeDrag - taxDrag - inflation : null;
  const owners = new Set(book.wealthOwnerIds);
  const forecast = cashForecast(book).filter(row => owners.has(row.entity));
  const burn = forecast.reduce((sum, row) => sum + row.operating * fx(row.currency, "closing"), 0);
  const familyDrawForecast = forecast.reduce((sum, row) => sum + row.distributions * fx(row.currency, "closing"), 0);
  const unfunded = [...book.balances, ...book.movements].filter(row => /unfunded|capital call/i.test(row.account)).reduce((sum, row) => sum + Math.abs(row.amount) * fx(row.currency, "closing"), 0);
  const obligations = burn + familyDrawForecast + unfunded;
  const liquidityCoverage = obligations > 0 ? wealth.liquidAssets / obligations : null;
  const officeExpenseRatio = wealth.grossAum > 0 ? officeCost / wealth.grossAum * 100 : null;
  const cashBuffer = wealth.positions.filter(row => row.category === "cash").reduce((sum, row) => sum + row.value, 0);
  const projectedDistributions = consolidated.flows.filter(row => row.base > 0 && /dividend received/i.test(row.account)).reduce((sum, row) => sum + row.base, 0);
  const capitalCallCoverage = unfunded > 0 ? (projectedDistributions + cashBuffer) / unfunded : null;
  const operatingCash = consolidated.flows.filter(row => row.category === "operating").reduce((sum, row) => sum + row.base, 0);
  const familyDraw = consolidated.flows.filter(row => row.category === "financing" && /distribution/i.test(row.account) && row.base < 0).reduce((sum, row) => sum + -row.base, 0);
  const philanthropy = consolidated.flows.filter(row => /philanthrop|grant/i.test(row.account)).reduce((sum, row) => sum + Math.abs(row.base), 0);
  const plannedGrants = forecast.reduce((sum, row) => sum + row.philanthropy * fx(row.currency, "closing"), 0);
  const netCashAfterDraw = operatingCash - familyDraw - philanthropy;
  const tierOf = (category: string) => category === "cash" || category === "listed" ? "Tier 1 · T+2 days" : category === "receivable" ? "Tier 2 · 30–90 days" : "Tier 3 · Illiquid";
  const tierDetail = { "Tier 1 · T+2 days": "Cash and listed investments", "Tier 2 · 30–90 days": "Receivables", "Tier 3 · Illiquid": "Private investments and business entities" };
  const tiers: BoardroomTier[] = Object.entries(tierDetail).map(([name, detail]) => ({ name, detail, value: wealth.positions.filter(row => tierOf(row.category) === name).reduce((sum, row) => sum + row.value, 0) }));
  const sales: BoardroomSale[] = book.entities.map(entity => {
    const rows = book.income.filter(row => row.entity === entity.id && !row.elimination.startsWith("equity-"));
    const revenue = rows.filter(row => row.kind === "income").reduce((sum, row) => sum + incomeBase(row), 0);
    const costs = rows.filter(row => row.kind === "expense").reduce((sum, row) => sum + incomeBase(row), 0);
    return { name: entity.name, revenue, profit: revenue - costs };
  }).filter(row => row.revenue > 0);
  const opening = consolidated.cash - consolidated.flows.reduce((sum, row) => sum + row.base, 0);
  const bucket = (name: string, amount: number) => Math.abs(amount) > 0.5 ? [{ name, amount }] : [];
  const waterfall: BoardroomStep[] = [
    { name: "Opening cash", amount: opening },
    ...bucket("Operating inflows", consolidated.flows.filter(row => row.category === "operating" && row.base > 0).reduce((sum, row) => sum + row.base, 0)),
    ...bucket("Operating outflows", consolidated.flows.filter(row => row.category === "operating" && row.base < 0).reduce((sum, row) => sum + row.base, 0)),
    ...bucket("Investing", consolidated.flows.filter(row => row.category === "investing").reduce((sum, row) => sum + row.base, 0)),
    ...bucket("Family distributions", consolidated.flows.filter(row => row.category === "financing" && /distribution/i.test(row.account)).reduce((sum, row) => sum + row.base, 0)),
    ...bucket("Other financing", consolidated.flows.filter(row => row.category === "financing" && !/distribution/i.test(row.account)).reduce((sum, row) => sum + row.base, 0)),
    { name: "Closing cash", amount: consolidated.cash },
  ];
  const byMonth = new Map<string, BoardroomMonth>();
  for (const row of cashForecast(book)) {
    const current = byMonth.get(row.month) ?? { month: row.month, called: 0, distributed: 0, cash: 0, receipts: 0, burn: 0 };
    const rate = fx(row.currency, "closing");
    current.called += (row.capex + row.ventures) * rate;
    current.distributed += row.distributions * rate;
    current.receipts += row.receiptsBase;
    current.burn += (row.operating + row.distributions + row.philanthropy) * rate;
    if (row.entity === "holding") current.cash = row.closing;
    byMonth.set(row.month, current);
  }
  let called = 0, distributed = 0;
  const months = [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month)).map(row => {
    called += row.called;
    distributed += row.distributed;
    return { ...row, called, distributed };
  });
  return {
    currency: book.currency, grossAum: wealth.grossAum, liquid: wealth.liquidAssets, fairValue: wealth.fairValue,
    netIncome: consolidated.netIncome, portfolioBase, portfolioIncome, portfolioReturn, feeDrag, feeSource: mandateFee === null ? "office" as const : "mandate" as const,
    tax, taxDrag, inflation, netRealReturn, burn, familyDrawForecast, unfunded, obligations, liquidityCoverage,
    officeCost, officeExpenseRatio, cashBuffer, projectedDistributions, capitalCallCoverage,
    operatingCash, familyDraw, philanthropy, plannedGrants, netCashAfterDraw, tiers, sales, waterfall, months,
    liabilities: consolidated.liabilities,
  };
}
