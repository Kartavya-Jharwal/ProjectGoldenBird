/**
 * Family-office directory, milestones, staff and evidence notes.
 * Staff rows follow an ERPNext Employee list (name, designation, company, status)
 * without a Frappe HR runtime. Milestones point at the finance or estate workspace;
 * they do not copy balances.
 */
import { dateOnly, shiftDate, validDate, type Obligation } from "./operations-model";

export const officeCategories = [
  "Family principals",
  "Next generation",
  "Hospitality operators",
  "Caretakers",
  "Trustees",
  "Operating-company staff",
] as const;
export type OfficeCategory = (typeof officeCategories)[number];
export const goalRoutes = [
  "/office/finance",
  "/office/estate",
  "/office/governance",
  "/office/review",
  "/office/relationships",
] as const;
export type GoalRoute = (typeof goalRoutes)[number];

/** Human house label for a milestone source route (nav / denied ACL copy). */
export function goalRouteLabel(route: string): string {
  return (
    (
      {
        "/office/finance": "The Counting House · Finance",
        "/office/estate": "The Garden · Estate",
        "/office/governance": "The Garden · Governance",
        "/office/review": "The Garden · Review",
        "/office/relationships": "Birdhouse · Relationships",
      } as Record<string, string>
    )[route] ?? route
  );
}

export interface StewardshipGoal {
  id: string;
  title: string;
  entity: string;
  targetDate: string;
  status: "Open" | "Complete";
  sourceRoute: GoalRoute;
  notes: string;
}
export interface HrEmployee {
  id: string;
  personId: string;
  name: string;
  designation: string;
  company: string;
  status: "Active" | "Left";
  category: OfficeCategory;
}
export interface OfficeDocument {
  id: string;
  title: string;
  note: string;
  target: "person" | "task" | "hr";
  targetId: string;
}
export interface StewardshipLinks {
  version: 1;
  goals: StewardshipGoal[];
  employees: HrEmployee[];
  documents: OfficeDocument[];
}

export const stewardshipKey = (profile: string) => `familybizness:stewardship:${profile}:1`;

const text = (value: unknown, max: number) => typeof value === "string" && value.trim().length > 0 && value.length <= max;

export function personCategory(person: { relationship: string; role: string; generation: number }): OfficeCategory {
  const haystack = `${person.relationship} ${person.role}`;
  if (person.generation >= 4 || /next-generation|adult child/i.test(haystack)) return "Next generation";
  if (/trustee/i.test(haystack)) return "Trustees";
  if (/independent|adviser|advisor|counsel|lawyer|accountant|cfo|caretaker|secretary/i.test(haystack)) return "Caretakers";
  if (/ceo|executive|hospitality/i.test(haystack)) return "Hospitality operators";
  if (/staff|employee/i.test(haystack)) return "Operating-company staff";
  return "Family principals";
}

export function seedStewardship(today = dateOnly()): StewardshipLinks {
  return {
    version: 1,
    goals: [
      {
        id: "goal-distribution",
        title: "Keep the dividend inside the cash waterfall",
        entity: "Golden Bird Holdings Ltd",
        targetDate: shiftDate(today, 30),
        status: "Open",
        sourceRoute: "/office/finance",
        notes: "The finance book holds the figures. This milestone records only whether the linked work is done.",
      },
      {
        id: "goal-estate-liquidity",
        title: "Evidence succession liquidity",
        entity: "Family",
        targetDate: shiftDate(today, 60),
        status: "Open",
        sourceRoute: "/office/estate",
        notes: "The estate workspace holds the statutory calculation.",
      },
      {
        id: "goal-garden-review",
        title: "Clear open constitution findings",
        entity: "Family Council",
        targetDate: shiftDate(today, 21),
        status: "Open",
        sourceRoute: "/office/review",
        notes: "Review & sign-off holds the findings. Birdhouse only tracks the chase.",
      },
      {
        id: "goal-bank-kyc",
        title: "Close Northbridge KYC chase",
        entity: "Golden Bird Holdings Ltd",
        targetDate: shiftDate(today, 14),
        status: "Open",
        sourceRoute: "/office/relationships",
        notes: "Counterparty review lives on the Northbridge and James Adeyemi records.",
      },
      {
        id: "goal-annex-screen",
        title: "Finish hospitality annex screening",
        entity: "Golden Bird Hospitality Ltd",
        targetDate: shiftDate(today, 45),
        status: "Open",
        sourceRoute: "/office/governance",
        notes: "Diligence tasks and the capital register decide commitment. This milestone only tracks completion.",
      },
    ],
    employees: [
      {
        id: "hr-hospitality-manager",
        personId: "",
        name: "Hospitality floor lead",
        designation: "Guest experience lead",
        company: "Golden Bird Hospitality Ltd",
        status: "Active",
        category: "Operating-company staff",
      },
      {
        id: "hr-office-coordinator",
        personId: "",
        name: "Office coordinator",
        designation: "SFO coordinator",
        company: "Golden Bird Family Office",
        status: "Active",
        category: "Operating-company staff",
      },
      {
        id: "hr-finance-analyst",
        personId: "",
        name: "Finance analyst",
        designation: "Entity reporting analyst",
        company: "Golden Bird Holdings Ltd",
        status: "Active",
        category: "Caretakers",
      },
    ],
    documents: [
      {
        id: "doc-hr-note",
        title: "Role note",
        note: "Seeded demonstration note. Replace with the family's own evidence.",
        target: "hr",
        targetId: "hr-hospitality-manager",
      },
      {
        id: "doc-kyc-chase",
        title: "KYC chase pack",
        note: "Outstanding bank questions for the holding accounts. Evidence stays here; filings stay with counsel.",
        target: "hr",
        targetId: "hr-office-coordinator",
      },
    ],
  };
}

export function decodeStewardship(value: string): StewardshipLinks {
  const data: unknown = JSON.parse(value);
  if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1) throw new Error("Unsupported stewardship file.");
  const links = data as StewardshipLinks;
  if (!Array.isArray(links.goals) || links.goals.length > 40 || !Array.isArray(links.employees) || links.employees.length > 40 || !Array.isArray(links.documents) || links.documents.length > 80) throw new Error("Unsupported stewardship file.");
  const ids = new Set<string>();
  for (const goal of links.goals) {
    if (!text(goal?.id, 80) || !text(goal.title, 200) || !text(goal.entity, 200) || !validDate(goal.targetDate) || !["Open", "Complete"].includes(goal.status) || !goalRoutes.includes(goal.sourceRoute) || typeof goal.notes !== "string" || goal.notes.length > 2000 || ids.has(goal.id)) throw new Error("Invalid milestone.");
    ids.add(goal.id);
  }
  for (const employee of links.employees) {
    if (!text(employee?.id, 80) || typeof employee.personId !== "string" || employee.personId.length > 80 || !text(employee.name, 200) || !text(employee.designation, 200) || !text(employee.company, 200) || !["Active", "Left"].includes(employee.status) || !officeCategories.includes(employee.category) || ids.has(employee.id)) throw new Error("Invalid staff record.");
    ids.add(employee.id);
  }
  for (const document of links.documents) {
    if (!text(document?.id, 80) || !text(document.title, 200) || typeof document.note !== "string" || !document.note.trim() || document.note.length > 4000 || !["person", "task", "hr"].includes(document.target) || !text(document.targetId, 80) || ids.has(document.id)) throw new Error("Invalid evidence note.");
    const known = document.target === "hr" ? links.employees.some(row => row.id === document.targetId) : document.target === "task" ? true : true;
    if (!known) throw new Error("Evidence notes must name a saved staff record.");
    ids.add(document.id);
  }
  return links;
}

/** A milestone closes when every non-cancelled obligation pointing at it is complete. Unlinked milestones stay as saved. */
export function reconcileGoals(links: StewardshipLinks, obligations: Pick<Obligation, "goalId" | "status">[]): StewardshipLinks {
  const goals = links.goals.map(goal => {
    const linked = obligations.filter(row => row.goalId === goal.id && row.status !== "Cancelled");
    if (!linked.length) return goal;
    const status = linked.every(row => row.status === "Complete") ? "Complete" as const : "Open" as const;
    return status === goal.status ? goal : { ...goal, status };
  });
  return goals.every((goal, index) => goal === links.goals[index]) ? links : { ...links, goals };
}

export function meetingAttendees(member: string, personId?: string) {
  if (personId) return [personId];
  return member === "All" ? [] : [member];
}
