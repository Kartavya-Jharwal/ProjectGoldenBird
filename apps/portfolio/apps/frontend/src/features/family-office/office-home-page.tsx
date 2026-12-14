import { MetricGrid } from "./metric-grid";
import { CurrencyPicker } from "./currency-picker";
import { useDisplayMoney } from "./display-money";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { cardSurfaceClassName } from "@fb/ui";
import { familyTitle, useFamilyName } from "./family-name";
import { readFinanceBook } from "./finance-book-model";
import { financialPicture } from "./birdhouse-finance";
import { OfficeCommitments } from "./birdhouse-commitments";
import { useOfficeShell } from "./office-shell-store";
import { currentRole, officeApps } from "@/pages/layouts/navigation/app-navigation";
import "./family-office.css";
import "./navigation-settings.css";

const blurbs: Record<string, string> = {
  "The Garden": "Angan tree, curriculum, charter, IPS, review, and the Nest.",
  "The Counting House": "Capital, liquidity, portfolio, statements, and scenarios.",
  Birdhouse: "Relationships, goals, calendar, and day-to-day work.",
  "Golden Bird config": "Office identity, appearance, records wipe/restart, and access.",
};

export default function OfficeHomePage() {
  const name = useFamilyName();
  useEffect(() => { document.title = `Bird's-eye view | ${familyTitle()}`; }, [name]);
  const role = currentRole();
  const apps = officeApps(role);

  const shock = useOfficeShell(state => state.shock);
  const spend = useOfficeShell(state => state.spend);
  const setShock = useOfficeShell(state => state.setShock);
  const setSpend = useOfficeShell(state => state.setSpend);
  const market = Math.min(20, Math.max(-40, shock));
  const pace = Math.min(1.5, Math.max(0.5, spend));
  let reading;
  let problem="";
  try { reading=financialPicture(readFinanceBook(),market,pace); }
  catch(e) { problem=String(e); }
  const { shortMoney: money, money: exact } = useDisplayMoney(reading?.currency??"GBP");
  if (!reading) return <main className="office-home"><p role="alert">The Counting House needs a clean book before the bird&apos;s-eye view can open.{problem ? ` ${problem}` : ""}</p><Link to="/office/finance">Open financial statements</Link>{apps.map(app=><Link key={app.title} to={app.href}>{app.title}</Link>)}</main>;
  const picture=reading;
  const shockLabel = `${market > 0 ? "+" : ""}${market}%`;
  return (
    <main className="office-home">
      <header>
        <p>{familyTitle()}</p>
        <div className="flex flex-wrap items-center justify-between gap-2"><h1>Bird's-eye view</h1><CurrencyPicker source={reading.currency}/></div>
        <p>You are signed in as {role}. Gross assets at fair value · {reading.asOf}.</p>
      </header>
      <section className="office-picture" aria-label="Family picture">
        <p>If public markets move {shockLabel}, family capital is {money(reading.capital)}. The operating business is still {reading.concentration.toFixed(0)}% of that picture. {reading.liquidYears === null ? "A full year of positive forecast spending is required for cover." : `Liquid investments cover about ${reading.liquidYears.toFixed(1)} years.`}</p>
        <ul className="office-graph" aria-label="Family capital composition">
          {picture.rows.map(row => {
            const share = picture.total > 0 ? row.value / picture.total * 100 : 0;
            return (
              <li key={row.name}>
                <span>{row.name}</span>
                <span className="office-graph-track" title={`${share.toFixed(0)}%`}>
                  <span style={{ width: `${share}%` }} />
                </span>
                <span>{money(row.value)}</span>
              </li>
            );
          })}
        </ul>
        <MetricGrid items={[
          { label: "Family capital", value: money(reading.capital), detail: exact(reading.capital) + " · " + (reading.change === 0 ? "Baseline" : "Change from baseline " + exact(reading.change)) },
          { label: "Operating business", value: reading.concentration.toFixed(1) + "%", detail: "Operating business · " + exact(reading.capital * reading.concentration / 100) + " of family capital" },
          { label: reading.months===12?"Annual family use":reading.months+" months of family use", value: money(reading.spending), detail: exact(reading.spending) + " in distributions, giving and ventures · " + pace.toFixed(1) + "× saved spending" },
          { label: "Liquid cover", value: reading.liquidYears === null ? "—" : reading.liquidYears.toFixed(1) + " years", detail: "Listed investments and cash cover family use at " + exact(reading.spending) + " a year." },
        ]}/>
        <details className="office-callout">
          <summary>Try a change</summary>
          <form onSubmit={event => event.preventDefault()}>
            <label htmlFor="market-move">Public-market move</label>
            <input id="market-move" type="range" min={-40} max={20} step={5} value={market} aria-valuetext={shockLabel} aria-describedby="market-move-hint" onChange={event => setShock(Number(event.target.value))} />
            <p id="market-move-hint">{shockLabel}. Only listed equities move. The business, property, bonds and cash stay put.</p>
            <label htmlFor="family-spending">Family spending</label>
            <input id="family-spending" type="range" min={0.5} max={1.5} step={0.1} value={pace} aria-valuetext={`${pace.toFixed(1)} times the saved spending`} aria-describedby="family-spending-hint" onChange={event => setSpend(Number(event.target.value))} />
            <p id="family-spending-hint">{pace.toFixed(1)} times the saved distributions, giving and ventures.</p>
            <Link to="/office/overview">Open the full picture</Link>
          </form>
        </details>
      </section>
      <OfficeCommitments/>
      <nav aria-label="Offices">
        <h2 className="office-home-kicker">Choose an office</h2>
        <ul className="office-home-apps">
          {apps.map(app => (
            <li key={app.title}>
              <Link className={`${cardSurfaceClassName} office-home-app`} to={app.href}>
                <span className="nav-icon" aria-hidden="true">{app.icon}</span>
                <h2>{app.title}</h2>
                <p>{blurbs[app.title]}</p>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
