import {useEffect} from "react";
import {useLocation} from "react-router-dom";
import {useFamilyName,familyTitle} from "./family-name";
import "./family-office.css";
import type { ReactNode } from "react";

function officeLens(pathname: string): "garden" | "counting-house" | "birdhouse" | "home" {
  if (["/office/garden", "/office/constitution", "/office/policy", "/office/review", "/office/nest", "/office/sources", "/governance/constitution"].some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`)) || pathname === "/office/business") return "garden";
  if (pathname === "/office" || pathname.startsWith("/office/relationships") || pathname === "/office/tasks" || pathname === "/office/philanthropy" || pathname.startsWith("/goals")) return "birdhouse";
  if (pathname === "/" || pathname === "/office/home") return "home";
  return "counting-house";
}

const lensCopy = {
  garden: { eyebrow: "The Garden", line: "Charter, policy and stewardship decisions" },
  "counting-house": { eyebrow: "The Counting House", line: "Capital, liquidity and institutional wealth reporting" },
  birdhouse: { eyebrow: "Birdhouse", line: "Relationships, calendar and day-to-day execution" },
  home: null,
} as const;

export function FamilyOfficeShell({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const name=useFamilyName();
  const location = useLocation();
  const office = officeLens(location.pathname);
  const lens = lensCopy[office];
  useEffect(()=>{document.title=`${title} | ${familyTitle()}`;},[title,name]);
  return <main className="fo-workspace mx-auto w-full max-w-7xl flex flex-col gap-4 p-4 pb-28 md:p-5" data-office={office}>
    <header className="fo-workspace-heading flex flex-wrap items-end justify-between gap-3">
      <div className="fo-workspace-title-block min-w-0">
        {lens && <p className="fo-lens-eyebrow">{lens.eyebrow}<span aria-hidden="true"> · </span>{lens.line}</p>}
        <h1>{title}</h1>
      </div>
      {action}
    </header>
    {children}
  </main>;
}
