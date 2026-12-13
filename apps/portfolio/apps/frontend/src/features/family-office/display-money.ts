import { useSyncExternalStore } from "react";
import { z } from "zod";

export const rates = z.object({
  base: z.literal("GBP"),
  date: z.string().date(),
  rates: z.object({ INR: z.number().finite().positive(), SGD: z.number().finite().positive() }),
});
export const codes = ["GBP", "INR", "SGD"] as const;
type Code = typeof codes[number];
const cache = "goldenbird:rates";
const preference = "goldenbird:display";
const visit = "goldenbird:rate-check";
function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Memory only */ }
}
function cached() {
  try { return rates.parse(JSON.parse(read(cache) ?? "null")); } catch { return null; }
}
let state = {
  code: codes.find(code => code === read(preference)) ?? "GBP",
  quote: cached(), loading: false, failed: false,
};
const listeners = new Set<() => void>();
function publish(change: Partial<typeof state>) {
  state = { ...state, ...change };
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function choose(code: Code) {
  save(preference, code);
  publish({ code });
}
let started = false;
export async function loadRates() {
  if (started) return;
  started = true;
  try {
    const status = sessionStorage.getItem(visit);
    if (status === "failed" || (status === "ok" && state.quote)) {
      publish({ failed: status === "failed" });
      return;
    }
  } catch { /* Module guard handles restricted storage. */ }
  publish({ loading: true });
  try {
    const response = await fetch("https://api.frankfurter.dev/v1/latest?base=GBP&symbols=INR,SGD", {
      signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer", cache: "no-store",
    });
    if (!response.ok) throw new Error("Rates unavailable");
    const quote = rates.parse(await response.json());
    save(cache, JSON.stringify(quote));
    publish({ quote, loading: false });
  } catch {
    publish({ loading: false, failed: true });
  }
  try { sessionStorage.setItem(visit, state.failed ? "failed" : "ok"); } catch { /* Memory only */ }
}

export function useDisplayMoney(source: string) {
  const { code, quote, loading, failed } = useSyncExternalStore(subscribe, () => state);
  const currency = source === "GBP" && quote ? code : source;
  const rate = source === "GBP" && quote && code !== "GBP" ? quote.rates[code] : 1;
  const format = (options: Intl.NumberFormatOptions) => {
    const formatter = new Intl.NumberFormat("en-GB", options);
    return (value: number) => formatter.format(value * rate);
  };
  const tick = format({ notation: "compact", maximumFractionDigits: 1 });
  return { currency, quote, loading, failed, axis: (value: unknown) => tick(Number(value)),
    money: format({ style: "currency", currency, maximumFractionDigits: 0 }),
    shortMoney: format({ style: "currency", currency, notation: "compact", maximumFractionDigits: 2 }) };
}
