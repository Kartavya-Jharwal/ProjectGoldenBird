import { expect, it } from "vitest";
import { investmentDefaults } from "./investment-model";
import { goldenBirdManagementBook } from "./three-statement-model";
import { boardroomBrief } from "./sfo-boardroom-model";

it("reads the boardroom metrics from the consolidated book", () => {
  const brief = boardroomBrief(goldenBirdManagementBook(), investmentDefaults);
  expect(brief.portfolioIncome).toBe(600000);
  expect(brief.officeCost).toBe(160000);
  expect(brief.portfolioReturn).toBeCloseTo(7.5);
  expect(brief.feeSource).toBe("mandate");
  expect(brief.netRealReturn).toBeCloseTo(brief.portfolioReturn! - brief.feeDrag! - brief.taxDrag! - brief.inflation);
  expect(brief.liquidityCoverage).toBeCloseTo(brief.liquid / brief.obligations);
  expect(brief.officeExpenseRatio).toBeCloseTo(brief.officeCost / brief.grossAum * 100);
  expect(brief.capitalCallCoverage).toBeNull();
  expect(brief.unfunded).toBe(0);
  expect(brief.netCashAfterDraw).toBeCloseTo(brief.operatingCash - brief.familyDraw - brief.philanthropy);
  const movement = brief.waterfall.filter(step => step.name !== "Opening cash" && step.name !== "Closing cash").reduce((sum, step) => sum + step.amount, 0);
  const opening = brief.waterfall.find(step => step.name === "Opening cash")!.amount;
  const closing = brief.waterfall.find(step => step.name === "Closing cash")!.amount;
  expect(opening + movement).toBeCloseTo(closing);
  expect(brief.sales.map(row => row.name)).toEqual(["Golden Bird Holdings Ltd", "Golden Bird Hospitality Ltd", "Golden Bird HUF", "Golden Bird Solutions", "Golden Bird Real Estate Ltd"]);
  expect(brief.tiers.reduce((sum, tier) => sum + tier.value, 0)).toBeCloseTo(brief.grossAum);
  expect(brief.months).toHaveLength(12);
  expect(brief.months.at(-1)!.called).toBeGreaterThan(0);
});
