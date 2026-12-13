import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDownLeft, ArrowUpRight, ChartPie, Landmark, Wallet, Waves } from "lucide-react";

type Metric = { label: string; value: string; detail: string };
const icons = [Landmark, Wallet, ChartPie, Waves];

export function MetricGrid({ items }: { items: Metric[] }) {
  const [selected, select] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const columns = items.length === 5
    ? (selected ? "@3xl:grid-cols-4" : "@3xl:grid-cols-5")
    : (selected ? "@lg:grid-cols-3" : "@3xl:grid-cols-4");
  return <div className="@container" onKeyDown={event => {
    if (event.key === "Escape" && selected) { event.stopPropagation(); select(null); }
  }}>
    <div className={"grid grid-cols-2 gap-2 " + columns}>
      {items.map(({ label, value, detail }, index) => {
        const active = selected === label;
        const Icon = icons[index % icons.length];
        const Arrow = active ? ArrowDownLeft : ArrowUpRight;
        return <motion.button type="button" layout={!reduce} key={label}
          aria-expanded={active} onClick={() => select(active ? null : label)}
          transition={{ layout: { type: "spring", stiffness: 390, damping: 36 } }}
          className={"flex min-w-0 flex-col items-start gap-2 rounded-(--card-radius) border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring " +
            (active ? "order-first col-span-full bg-primary text-primary-foreground shadow-md" : "bg-card text-card-foreground hover:border-primary hover:bg-accent hover:text-accent-foreground")}>
          <motion.span layout={reduce ? false : "position"} className="flex w-full justify-between">
            <Icon size={18} aria-hidden/><Arrow size={16} aria-hidden/>
          </motion.span>
          <motion.span layout={reduce ? false : "position"} className="mt-auto text-sm">{label}</motion.span>
          <motion.strong layout={reduce ? false : "position"} className={"max-w-full tabular-nums [overflow-wrap:anywhere] " + (active ? "text-2xl" : "text-base")}>{value}</motion.strong>
          {active && <motion.span initial={{ opacity: reduce ? 1 : 0 }} animate={{ opacity: 1 }} className="text-sm">{detail}</motion.span>}
        </motion.button>;
      })}
    </div>
  </div>;
}
