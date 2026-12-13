import { afterEach, expect, it, vi } from "vitest";

const quote = { base: "GBP", date: "2026-12-11", rates: { INR: 119.75, SGD: 1.6794 } };
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("rejects incomplete, invalid and non-GBP quotes", async () => {
  const { rates } = await import("./display-money");
  for (const invalid of [{ base: "USD" }, { date: "yesterday" }, { rates: { INR: 1 } }, { rates: { INR: 0, SGD: 2 } }]) {
    expect(rates.safeParse({ ...quote, ...invalid }).success).toBe(false);
  }
});

it("checks once per tab, reuses the saved quote and keeps it offline", async () => {
  const storage = () => {
    const values = new Map<string, string>();
    return { getItem: (key: string) => values.get(key), setItem: (key: string, value: string) => values.set(key, value), values };
  };
  const local = storage();
  vi.stubGlobal("localStorage", local);
  vi.stubGlobal("sessionStorage", storage());
  const request = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => quote }).mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", request);
  const first = await import("./display-money");
  await Promise.all([first.loadRates(), first.loadRates()]);
  first.choose("INR");
  first.choose("SGD");
  vi.resetModules();
  await (await import("./display-money")).loadRates();
  expect(request).toHaveBeenCalledTimes(1);
  expect(JSON.parse(local.getItem("goldenbird:rates")!)).toEqual(quote);
  vi.stubGlobal("sessionStorage", storage());
  vi.resetModules();
  await (await import("./display-money")).loadRates();
  expect(request).toHaveBeenCalledTimes(2);
  expect(JSON.parse(local.getItem("goldenbird:rates")!)).toEqual(quote);
});
