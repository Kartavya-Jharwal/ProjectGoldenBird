import { preparedBookClassifications, preparedSecurityClassifications, withPreparedClassifications } from "./allocation-metadata";
import { financeBookSchema, financeBookDefaults, consolidateBook, fairValueWealth, type FinanceBook } from "./finance-book-model";
import { investmentSchema, type InvestmentInput } from "./investment-model";
import { ihtSchema, type IhtInput } from "./estate-iht-model";
import type { DistributionInput } from "./golden-bird-rules";
import { goldenBirdManagementBook } from "./three-statement-model";
/** Prepared office book: linked statements, then the dated capital history used by the charts. */
export function goldenBirdOfficeBook(asOf = "2026-11-05") {
    const b = goldenBirdManagementBook(asOf);
    const wealth = fairValueWealth(b);
    // Twenty-four months with a real drawdown, recovery and year-end contribution so AUM curves read as stewardship history, not a flat ramp.
    const factors = [
        .74, .76, .79, .77, .81, .84, .82, .86,
        .89, .87, .83, .88, .91, .94, .92, .95,
        .98, 1.01, .97, .99, 1.03, 1.01, 1.04, 1,
    ];
    const flows = new Map([[5, 250000], [11, -180000], [17, 420000]]);
    b.wealthHistory = factors.map((factor, i) => ({
        asOf: new Date(Date.UTC(2024, 11 + i, 1)).toISOString().slice(0, 10),
        grossAum: wealth.grossAum * factor,
        netWealth: wealth.grossAum * factor - 1_150_000,
        externalFlow: flows.get(i) ?? 0,
        source: "Monthly family capital report",
    }));
    b.wealthHistory[b.wealthHistory.length - 1].asOf = b.asOf;
    b.balances = withPreparedClassifications(b.balances, preparedBookClassifications);
    return financeBookSchema.parse(b);
}
export function stewardshipScenario(base: {
    book: FinanceBook;
    investments: InvestmentInput;
    "statutory-estate": IhtInput;
    "constitution-distribution": DistributionInput;
}) {
    const b = goldenBirdOfficeBook("2026-11-05");
    const wealth = fairValueWealth(b);
    const investments = investmentSchema.parse({
        ...base.investments,
        source: "Family investment mandate · multi-currency sleeve (GBP reporting)",
        initial: 8_000_000,
        spend: 360_000,
        reserve: 900_000,
        paths: 500,
        years: 35,
        target: 5.5,
        riskMax: 14,
        equityMax: 65,
        inflation: 2.6,
        securities: base.investments.securities.map(s => ({
            ...s,
            currency: s.id === "EQ-ENERGY" ? "USD" : s.id === "BOND" ? "EUR" : "GBP",
            volatility: s.id === "EQ-GLOBAL" ? 19 : s.id === "EQ-ENERGY" ? 28 : s.volatility,
            expected: s.id === "EQ-GLOBAL" ? 7.2 : s.id === "EQ-ENERGY" ? 8.5 : s.expected,
        })),
        generationShares: [
            { generation: 1, share: 70 },
            { generation: 2, share: 25 },
            { generation: 3, share: 5 },
        ],
        events: [
            { id: "g2-interest", year: 10, kind: "internal-transfer", amount: 0, fromGeneration: 1, toGeneration: 2, sharePercent: 10, source: "Planned second-generation economic interest" },
            { id: "succession-liquidity", year: 8, kind: "cost", amount: 900_000, fromGeneration: 1, toGeneration: 1, sharePercent: 0, source: "Illustrative succession liquidity call" },
            { id: "family-top-up", year: 4, kind: "contribution", amount: 350_000, fromGeneration: 1, toGeneration: 1, sharePercent: 0, source: "Operating company dividend retained in the liquid sleeve" },
        ],
        eventYear: 18,
        eventCost: 1_400_000,
    });
    const estate = ihtSchema.parse({ ...base["statutory-estate"], source: "Family estate funding plan", assets: base["statutory-estate"].assets.map(a => ({ ...a, value: a.id === "business" ? wealth.fairValue : a.id === "home" ? 1200000 : a.id === "cash" ? 350000 : a.value })), openingFunding: 350000, funding: [{ id: "insurance", label: "Succession insurance", month: 3, amount: 2000000, source: "Trust-held policy" }] });
    const distribution = { ...base["constitution-distribution"], unrestrictedCash: b.balances.find(row => row.id === "H-CASH")!.amount, unfundedDebtAndStatutory: 450000, monthlyFixedCosts: 80000, approvedDignityReserve: 150000, distributableProfitCapacity: 1200000 };
    for (const currency of new Set(investments.securities.map(s=>s.currency))) if(!b.fx.some(row=>row.currency===currency)){const rate=financeBookDefaults.fx.find(row=>row.currency===currency);if(rate)b.fx.push({...rate});}
    investments.securities = withPreparedClassifications(investments.securities,preparedSecurityClassifications);
    const checked = financeBookSchema.parse(b);
    const errors = consolidateBook(checked).errors;
    if (errors.length)
        throw Error(errors.join("; "));
    return { book: checked, investments, "statutory-estate": estate, "constitution-distribution": distribution };
}
