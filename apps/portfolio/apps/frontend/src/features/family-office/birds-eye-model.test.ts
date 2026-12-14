import { describe, expect, it } from "vitest";
import { financeBookDefaults, fairValueWealth } from "./finance-book-model";
import { financialPicture } from "./birdhouse-finance";
import {
  birdsEyeHistory,
  birdsEyeKpis,
  birdsEyeStewardshipSignals,
  officeSeedWealthSeries,
} from "./birds-eye-model";
import { goldenBirdOfficeBook } from "./stewardship-scenario";

describe("birds-eye-model", () => {
  it("labels office seed history when the book has no dated valuations", () => {
    const book = financeBookDefaults;
    const { points, seeded } = birdsEyeHistory(book);
    expect(seeded).toBe(true);
    expect(points.length).toBe(24);
    expect(points.at(-1)?.asOf).toBe(book.asOf);
    expect(points.at(-1)?.grossAum).toBeCloseTo(fairValueWealth(book).grossAum, 0);
  });

  it("uses recorded wealth history when present", () => {
    const book = goldenBirdOfficeBook();
    const { points, seeded } = birdsEyeHistory(book);
    expect(seeded).toBe(false);
    expect(points.length).toBeGreaterThan(12);
    expect(points[0]?.asOf < points.at(-1)!.asOf).toBe(true);
  });

  it("builds KPI tiles and traffic-light stewardship signals from the picture", () => {
    const book = financeBookDefaults;
    const picture = financialPicture(book, 0, 1);
    const { points } = birdsEyeHistory(book);
    const kpis = birdsEyeKpis(picture, points, n => `£${Math.round(n)}`);
    expect(kpis).toHaveLength(4);
    expect(kpis.every(k => k.series.length >= 2)).toBe(true);

    const green = birdsEyeStewardshipSignals(picture, { openMilestones: 2, overdueMilestones: 0 });
    expect(green.map(s => s.id)).toEqual([
      "liquid-cover",
      "business-concentration",
      "scenario-shock",
      "stewardship-milestones",
    ]);
    expect(green.find(s => s.id === "scenario-shock")?.light).toBe("green");

    const stressed = birdsEyeStewardshipSignals(
      { ...picture, change: picture.capital * -0.12 },
      { openMilestones: 5, overdueMilestones: 1 },
    );
    expect(stressed.find(s => s.id === "scenario-shock")?.light).toBe("red");
    expect(stressed.find(s => s.id === "stewardship-milestones")?.light).toBe("red");
  });

  it("keeps office seed series tied to statement date", () => {
    const series = officeSeedWealthSeries(10_000_000, "2026-11-05");
    expect(series.at(-1)?.asOf).toBe("2026-11-05");
    expect(series.at(-1)?.grossAum).toBe(10_000_000);
  });
});
