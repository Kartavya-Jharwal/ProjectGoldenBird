import { useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@fb/ui";
import { choose, codes, useDisplayMoney } from "./display-money";

const names = {
  GBP: ["United Kingdom", "British pound"],
  INR: ["India", "Indian rupee"],
  SGD: ["Singapore", "Singapore dollar"],
};
function Flag({ code }: { code: string }) {
  return <svg aria-hidden className="size-5 shrink-0 rounded-full ring-1 ring-border" viewBox="0 0 24 24" fill="var(--flag-white)">
    <path d="M0 0h24v24H0z"/>
    {code === "GBP" ? <>
      <path fill="var(--flag-uk-blue)" d="M0 0h24v24H0z"/>
      <path stroke="var(--flag-white)" strokeWidth="5" d="M0 4l24 16M0 20L24 4"/>
      <path stroke="var(--flag-uk-red)" strokeWidth="2" d="M0 4l24 16M0 20L24 4"/>
      <path stroke="var(--flag-white)" strokeWidth="8" d="M12 0v24M0 12h24"/>
      <path stroke="var(--flag-uk-red)" strokeWidth="5" d="M12 0v24M0 12h24"/>
    </> : code === "INR" ? <>
      <path fill="var(--flag-india-orange)" d="M0 0h24v8H0z"/>
      <path fill="var(--flag-india-green)" d="M0 16h24v8H0z"/>
      <circle cx="12" cy="12" r="3" stroke="var(--flag-india-blue)"/>
      <path stroke="var(--flag-india-blue)" strokeWidth=".6" d="M12 9v6M9 12h6M10 10l4 4M10 14l4-4"/>
    </> : <>
      <path fill="var(--flag-singapore-red)" d="M0 0h24v12H0z"/>
      <path d="M11 3a4 4 0 1 0 0 8a4.5 4.5 0 0 1 0-8"/>
      {[ [13,4], [10.5,6], [15.5,6], [11.5,9], [14.5,9] ].map(([x,y]) => <circle key={x} cx={x} cy={y} r=".85"/>)}
    </>}
  </svg>;
}

export function CurrencyPicker({ source = "GBP" }: { source?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { currency, quote, loading, failed } = useDisplayMoney(source);
  if (source !== "GBP") return <span>{source}</span>;
  const matches = codes.filter(code => [code, ...names[code]].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="flex flex-wrap items-center gap-2 text-sm">
    <Popover open={open} onOpenChange={next => { setOpen(next); setQuery(""); }}>
      <PopoverTrigger className="flex items-center gap-2 rounded-full border bg-card px-3 py-2 font-medium hover:bg-accent" aria-label={"Display currency · " + currency}>
        <Flag code={currency}/>{currency}<ChevronDown size={16}/>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={12} className="w-80 max-w-(--available-width) space-y-3">
        <div className="flex items-center justify-between"><PopoverTitle>Display currency</PopoverTitle>
          <button aria-label="Close currencies" onClick={() => setOpen(false)}><X size={18}/></button></div>
        <label className="flex items-center gap-2 rounded-md border px-3 py-2"><Search size={16}/>
          <input className="min-w-0 flex-1 bg-transparent" aria-label="Search currencies" placeholder="Country or currency" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <div>{matches.map(code =>
          <button key={code} disabled={code !== "GBP" && !quote} aria-pressed={currency === code}
            className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-accent disabled:opacity-60"
            onClick={() => { choose(code); setOpen(false); setQuery(""); }}>
            <Flag code={code}/><span className="flex-1">{names[code][0]}<small className="block text-muted-foreground">{names[code][1]}</small></span>
            {code}{code === currency && <Check size={16}/>}
          </button>)}
          {!matches.length && <p>No matching currency</p>}</div>
        <p className="text-xs text-muted-foreground">Display only. Records stay in their original currency.
          {quote && <> Frankfurter · {quote.date}<br/>£1 = ₹{quote.rates.INR} · SGD {quote.rates.SGD}</>}</p>
      </PopoverContent>
    </Popover>
    <small role="status" className="text-muted-foreground">{loading ? "Updating rates…" : failed ? quote ? "Cached · " + quote.date : "Rates unavailable · GBP only" : currency !== "GBP" && quote?.date}</small>
  </div>;
}
