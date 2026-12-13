import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { selectedProfileId } from "@/features/profiles/session";
import { currentRole } from "@/pages/layouts/navigation/app-navigation";
import { capitalKey, capitalSchema, capitalTotals, initialCapital } from "./operations-capital";
import { useDisplayMoney } from "./display-money";

export function OfficeCommitments() {
  const key = capitalKey(selectedProfileId() ?? "static-demo");
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((v) => v + 1);
    window.addEventListener("familybizness:record-updated", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("familybizness:record-updated", update);
      window.removeEventListener("storage", update);
    };
  }, []);
  let data;
  try {
    const saved = localStorage.getItem(key);
    data = saved ? capitalSchema.parse(JSON.parse(saved)) : initialCapital();
  } catch {
    data = null;
  }
  const { money } = useDisplayMoney(data?.currency ?? "GBP");
  if (currentRole() === "Legal Counsel") return null;
  if (!data) return <p role="alert">Recover the capital register to see current commitments.</p>;
  const years = [
    ...new Set(data.records.filter((r) => ["Approved", "Submitted"].includes(r.status)).map((r) => r.year)),
  ].sort();
  if (!years.length) return null;
  const ledger = data;
  return (
    <section className="grid gap-2 rounded-(--card-radius) border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>Capital commitments</strong>
        <Link className="underline" to="/office/relationships?view=Inbox">
          Birdhouse decisions ↗
        </Link>
      </div>
      {years.map((year) => {
        const grants = capitalTotals(ledger, "Grant", year),
          ventures = capitalTotals(ledger, "Venture", year);
        const pending = ledger.records
          .filter((r) => r.year === year && r.status === "Submitted")
          .reduce((s, r) => s + r.requested, 0);
        return (
          <div key={year} className="flex flex-wrap gap-3 tabular-nums">
            <strong>{year}</strong>
            <span>Awaiting decision {money(pending)}</span>
            <span>Approved {money(grants.committed + ventures.committed)}</span>
            <span>Paid {money(grants.paid + ventures.paid)}</span>
            <span>Outstanding {money(grants.outstanding + ventures.outstanding)}</span>
          </div>
        );
      })}
      <p className="text-muted-foreground">
        Grants and ventures draw on forecast budgets. Payments are tracked separately from asset valuations.
      </p>
    </section>
  );
}
