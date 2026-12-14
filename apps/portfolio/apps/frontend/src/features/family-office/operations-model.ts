export type ObligationStatus = "Open" | "Complete" | "Cancelled";
export interface Obligation {
  id: string; title: string; due: string; owner: string; entity: string;
  category: string; status: ObligationStatus; source: string; sourceRoute: string;
  recurrence: string; notes: string; evidence: string; scenario: boolean;
  schedule?: { frequency: "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Annual"; until: string };
  seriesId?: string;
  workflowId?: string;
  partyId?: string;
  opportunityId?: string;
  agreementId?: string;
  dependsOn?: string[];

  task?: { project: string; priority: "Low" | "Medium" | "High" | "Urgent"; progress: number; startDate: string };
  meeting?: { start: string; end: string; timeZone: string; attendees: string[]; location: string; agenda: string };
  /** Stewardship milestone id. The finance book remains the source of the figures. */
  goalId?: string;
}
export interface OperationsData { version: 1; obligations: Obligation[] }
export const operationsKey = (profile: string) => `familybizness:operations:${profile}:1`;
export function dateOnly(value = new Date()): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}
export function validDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}
export function shiftDate(date: string, days: number): string {
  const parsed = new Date(`${date}T12:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}
export function monday(date: string): string {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return shiftDate(date, -((day + 6) % 7));
}
export function initialOperations(today = dateOnly()): OperationsData {
  const base = { status: "Open" as const, notes: "", evidence: "", scenario: false };
  return { version: 1, obligations: [
    { ...base, id: "board", title: "Quarterly family-board review", due: shiftDate(today, 2), owner: "Family chair", entity: "Family", category: "Governance", source: "Illustrative quarterly review — replace with selected RACI", sourceRoute: "/office/constitution", recurrence: "Quarterly; next occurrence requires manual creation" },
    { ...base, id: "reports", title: "Reconcile entity financial reports", due: shiftDate(today, -2), owner: "Finance lead", entity: "Operating business", category: "Reporting", source: "Illustrative reporting cadence; not a statutory deadline", sourceRoute: "/office/finance", recurrence: "Monthly; manual renewal" },
    { ...base, id: "policy", title: "Review constitution and investment policy", due: shiftDate(today, 4), owner: "Investment committee", entity: "Family", category: "Policy", source: "Illustrative review — no actual clause supplied", sourceRoute: "/office/constitution", recurrence: "Annual; manual renewal" },
    { ...base, id: "liquidity", title: "Succession liquidity exercise", due: shiftDate(today, 5), owner: "Finance lead", entity: "Family", category: "Succession", source: "Fictional planning exercise; not a real succession event", sourceRoute: "/office/business", recurrence: "One-off", scenario: true },
  ] };
}
export function sampleFamilyMeetings(today = dateOnly()): Obligation[] {
 const base = { status: "Open" as const, notes: "", evidence: "", scenario: false, entity: "Family", category: "Family meeting", source: "Fictional family meeting", sourceRoute: "/office/business", recurrence: "One-off" };
 return [
  {...base,id:"family-council-meeting",title:"Family council meeting",due:shiftDate(today,2),owner:"Family chair",meeting:{start:"10:00",end:"11:30",timeZone:"Europe/London",attendees:["founder","successor","steward"],location:"Family office boardroom",agenda:"Review family priorities, constitution actions and succession responsibilities."}},
  {...base,id:"next-generation-meeting",title:"Next-generation planning conversation",due:shiftDate(today,3),owner:"Managing director",meeting:{start:"14:00",end:"15:00",timeZone:"Europe/London",attendees:["successor","steward"],location:"Family office",agenda:"Discuss stewardship responsibilities and the next family-business review."}},
 ];
}
/** Illustrative diary, never statutory filing advice. Includes the coming December and January. */
export function annualOfficeDiary(today = dateOnly()): Obligation[] {
 const year = Number(today.slice(0, 4));
 const topics = [
  ["Investment committee", "Review allocation, manager performance and uncalled commitments.", "Investment committee"],
  ["Trustee distribution review", "Confirm beneficiary needs, trust powers and liquidity before approval.", "Trustees"],
  ["Tax and filing preparation", "Confirm entity-specific deadlines with advisers; reconcile the evidence pack.", "Finance lead"],
  ["Insurance renewal review", "Review cover, valuations, exclusions and premium funding.", "Managing Director"],
  ["Family board meeting", "Approve the management accounts and capital priorities.", "Family chair"],
  ["Philanthropy and cultural grants", "Review restricted grants, artist commissions and impact evidence.", "Family council"],
  ["Next-generation education milestone", "Review learning objectives and stewardship placements.", "Education lead"],
  ["Treasury and distribution authorisation", "Check reserve headroom and sequence approved payments.", "Finance lead"]
 ];
 return Array.from({length: 14}, (_, month) => {
  const date = new Date(Date.UTC(year, month, 1));
  return topics.map(([title, agenda, owner], i): Obligation => ({
   id: `office-diary-${date.getUTCFullYear()}-${date.getUTCMonth()+1}-${i}`,
   title, due: `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,"0")}-${String(3+i*3).padStart(2,"0")}`,
   owner, entity: "Family", category: i === 2 ? "Compliance preparation" : "Stewardship",
   status: "Open", source: "Illustrative SFO diary; dates require adviser confirmation", sourceRoute: "/office/business",
   recurrence: "Illustrative monthly review", notes: agenda, evidence: "", scenario: false,
   meeting: {start:"10:00", end:"11:00", timeZone:"Europe/London", attendees:["founder","successor","steward"], location:"Family office", agenda}
  }));
 }).flat();
}
export function validateObligation(row: Obligation): string | null {
  if (!row.title.trim() || !row.owner.trim() || !row.entity.trim()) return "Title, owner and entity are required.";
  if (!validDate(row.due)) return "Enter a valid due date.";
  if (row.status === "Complete" && !row.evidence.trim()) return "Record completion evidence before marking complete.";
  if (row.task !== undefined) {
    const task = row.task;
    if (!task || typeof task !== "object" || typeof task.project !== "string" || task.project.length > 500 || !["Low", "Medium", "High", "Urgent"].includes(task.priority) || !Number.isFinite(task.progress) || task.progress < 0 || task.progress > 100 || typeof task.startDate !== "string" || (task.startDate && (!validDate(task.startDate) || task.startDate > row.due))) return "Task details need a valid priority, progress from 0 to 100, and a start date on or before the due date.";
  }
  if (row.meeting !== undefined) {
    const m = row.meeting;
    if (!m || typeof m !== "object" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(m.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(m.end) || m.end <= m.start) return "Meeting end must follow its start on the same date.";
    if (!Array.isArray(m.attendees) || !m.attendees.length || m.attendees.length>40 || m.attendees.some(id=>typeof id!=="string"||!id.trim()) || new Set(m.attendees).size!==m.attendees.length) return "Choose distinct meeting participants.";
    if (typeof m.location!=="string" || typeof m.agenda!=="string" || m.location.length>500 || m.agenda.length>4000) return "Meeting location or agenda is invalid.";
    try { if(typeof m.timeZone!=="string"||!m.timeZone)throw new Error();new Intl.DateTimeFormat("en",{timeZone:m.timeZone}); } catch { return "Choose a valid meeting time zone."; }
  }
  if (row.schedule && (!["Daily", "Weekly", "Monthly", "Quarterly", "Annual"].includes(row.schedule.frequency) || !validDate(row.schedule.until) || row.schedule.until < row.due || row.schedule.until > shiftDate(row.due, 3660))) return "Recurrence needs a supported frequency and an end date within ten years after its anchor.";
  if (row.seriesId !== undefined && (typeof row.seriesId !== "string" || !row.seriesId.trim())) return "Series ID is invalid.";
  if ([row.partyId, row.opportunityId, row.agreementId].some(id => id !== undefined && (typeof id !== "string" || !id.trim() || id.length > 200))) return "Invalid office reference.";
  if (row.dependsOn !== undefined && (!Array.isArray(row.dependsOn) || row.dependsOn.some(id => typeof id !== "string" || id === row.id))) return "Invalid task dependency.";
  if (row.workflowId !== undefined && typeof row.workflowId !== "string") return "Workflow identity is invalid.";
  if (row.goalId !== undefined && (typeof row.goalId !== "string" || !row.goalId.trim() || row.goalId.length > 80)) return "Choose a saved milestone.";
  return null;
}
export function occurrenceDate(anchor: string, frequency: NonNullable<Obligation["schedule"]>["frequency"], index: number): string {
  if (!validDate(anchor) || !Number.isInteger(index) || index < 0 || index > 3660) throw new Error("Invalid recurrence position.");
  if (frequency === "Daily" || frequency === "Weekly") return shiftDate(anchor, index * (frequency === "Weekly" ? 7 : 1));
  const multiplier = frequency === "Monthly" ? 1 : frequency === "Quarterly" ? 3 : 12;
  const d = new Date(`${anchor}T12:00:00Z`);
  const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + multiplier * index);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last)); return d.toISOString().slice(0, 10);
}
export function scheduleOccurrences(data: OperationsData, through: string): OperationsData {
  decodeOperations(JSON.stringify(data));
  if (!validDate(through)) throw new Error("Choose a valid planning horizon.");
  const rows = [...data.obligations]; const ids = new Set(rows.map(r=>r.id));
  for (const root of data.obligations.filter(r=>r.schedule && !r.seriesId && r.status !== "Cancelled")) {
    for (let i = 1; i <= 3660; i++) {
      const due = occurrenceDate(root.due, root.schedule!.frequency, i);
      if (due > root.schedule!.until || due > through) break;
      const id = `${root.id}@${due}`;
      if (!ids.has(id)) { rows.push({...root, id, due, seriesId:root.id, schedule:undefined, status:"Open", evidence:"", notes:"", task:root.task?{...root.task,progress:0,startDate:root.task.startDate?shiftDate(root.task.startDate,Math.round((Date.parse(due)-Date.parse(root.due))/86400000)):""}:undefined, recurrence:`${root.schedule!.frequency} occurrence of ${root.id}`}); ids.add(id); }
      if (rows.length > 1000) throw new Error("This horizon exceeds 1,000 obligations; shorten the recurrence period.");
    }
  }
  return decodeOperations(JSON.stringify({version:1,obligations:rows}));
}
export function cancelFutureOccurrences(data: OperationsData, seriesId: string, after: string): OperationsData {
  if (!validDate(after)) throw new Error("Invalid cancellation date.");
  return decodeOperations(JSON.stringify({version:1,obligations:data.obligations.map(row => row.id === seriesId ? {...row,schedule:undefined,recurrence:"Series stopped"} : row.seriesId === seriesId && row.due > after && row.status === "Open" ? {...row,status:"Cancelled",notes:`Series stopped after ${after}. ${row.notes}`} : row)}));
}
export function decodeOperations(value: string): OperationsData {
  const data: unknown = JSON.parse(value);
  if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1 || !("obligations" in data) || !Array.isArray(data.obligations) || data.obligations.length > 1000) throw new Error("Unsupported operations file.");
  const ids = new Set<string>();
  for (const row of data.obligations) {
    if (!row || typeof row !== "object" || ["id", "title", "due", "owner", "entity", "category", "status", "source", "sourceRoute", "recurrence", "notes", "evidence"].some(key => typeof row[key] !== "string") || typeof row.scenario !== "boolean" || !["Open", "Complete", "Cancelled"].includes(row.status) || validateObligation(row) || ids.has(row.id) || !row.id) throw new Error("Invalid or duplicate obligation record.");
    if (row.sourceRoute && !["/office/relationships", "/office", "/office/business", "/office/governance", "/office/finance", "/office/estate", "/office/simulation", "/office/sources", "/office/constitution", "/governance/constitution", "/activities", "/office/review", "/office/philanthropy", "/office/home", "/office/overview", "/office/tasks"].includes(row.sourceRoute)) throw new Error("Source links must point to a supported workspace.");
    ids.add(row.id);
  }
  const byId = new Map<string,Obligation>(data.obligations.map(row=>[row.id,row]));
  const checked = new Set<string>();
  function visit(row:Obligation, chain:Set<string>) {
    if (chain.has(row.id)) throw Error("Circular task dependency.");
    if (checked.has(row.id)) return;
    chain.add(row.id);
    for (const id of row.dependsOn ?? []) {
      const prior=byId.get(id);
      if (!prior || prior.meeting) throw Error("A prerequisite task is missing.");
      if (row.status==="Complete" && prior.status!=="Complete") throw Error("Complete prerequisite tasks first.");
      visit(prior,chain);
    }
    chain.delete(row.id);
    checked.add(row.id);
  }
  for (const row of byId.values()) visit(row,new Set());
  return data as OperationsData;
}
// Adapted week filtering/order from Cal.diy BookingCalendarView, MIT; see public/open-source/calendar/NOTICE.md.
export function weekRows(rows: Obligation[], start: string): Obligation[] {
  const end = shiftDate(start, 7);
  return rows.filter(row => row.due >= start && row.due < end).sort((a, b) => a.due.localeCompare(b.due) || (a.meeting?.start??"").localeCompare(b.meeting?.start??"") || a.id.localeCompare(b.id));
}
export function operationsMetrics(rows: Obligation[], today: string) {
  const actual = rows.filter(row => !row.scenario);
  return { open: actual.filter(row => row.status === "Open").length, overdue: actual.filter(row => row.status === "Open" && row.due < today).length, complete: actual.filter(row => row.status === "Complete").length, scenarios: rows.filter(row => row.scenario).length };
}
export function boardReport(rows: Obligation[], today: string): string {
  const metrics = operationsMetrics(rows, today);
  return `# Family Office — Operations Review\n\nGenerated ${today}. Local prototype records; sample and scenario sources remain labelled.\n\nOpen: ${metrics.open}; overdue: ${metrics.overdue}; complete: ${metrics.complete}; scenario exercises: ${metrics.scenarios}.\n\n` + rows.map(row => `## ${row.title.replace(/[\r\n]/g, " ")}\n- Owner: ${row.owner}\n- Entity: ${row.entity}\n- Due: ${row.due} ${row.meeting ? `${row.meeting.start} - ${row.meeting.end} ${row.meeting.timeZone}` : "(all-day date)"}\n- Status: ${row.status}${row.scenario ? " — SCENARIO ONLY" : ""}\n- Source: ${row.source}\n- Linked workspace: ${row.sourceRoute || "None"}\n- Recurrence: ${row.recurrence}\n- Completion evidence: ${row.evidence || "Not supplied"}\n- Meeting participants: ${row.meeting?.attendees.join(", ") || "Not a meeting"}\n- Location: ${row.meeting?.location || "None"}\n- Agenda: ${row.meeting?.agenda || "None"}\n- Milestone: ${row.goalId || "None"}\n- Notes: ${row.notes || "None"}\n`).join("\n");
}
