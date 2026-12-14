import { expect, it } from "vitest";
import { financeDefaults } from "./finance-model";
import { birdseyeReading } from "./presentation-model";

it("reads a market move and a spending change in plain figures", () => {
  const base = birdseyeReading(financeDefaults, 0, 1);
  const down = birdseyeReading(financeDefaults, -20, 1);
  const lean = birdseyeReading(financeDefaults, 0, 0.5);
  expect(down.capital).toBeLessThan(base.capital);
  expect(down.change).toBeLessThan(0);
  expect(lean.spending).toBeCloseTo(base.spending / 2);
  expect(lean.liquidYears).toBeGreaterThan(base.liquidYears ?? 0);
});
