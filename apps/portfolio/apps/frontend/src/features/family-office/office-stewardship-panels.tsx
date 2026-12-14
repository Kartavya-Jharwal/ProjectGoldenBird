import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@fb/ui";
import { routeAllowed } from "@/pages/layouts/navigation/app-navigation";
import type { Obligation } from "./operations-model";
import { goalRouteLabel, officeCategories, personCategory, type HrEmployee, type OfficeDocument, type StewardshipGoal, type StewardshipLinks } from "./office-stewardship-model";

const field = "fo-field w-full px-3 py-2 text-foreground";

export function CalOfficeDirectory({ people, rows, onBook }: {
  people: { id: string; name: string; role: string; relationship: string; generation: number }[];
  rows: Obligation[];
  onBook: (personId: string) => void;
}) {
  const groups = officeCategories.map(category => ({ category, people: people.filter(person => personCategory(person) === category) })).filter(group => group.people.length);
  return <Card><CardHeader><CardTitle><h2>Office directory</h2></CardTitle></CardHeader><CardContent className="space-y-5">
    <p className="text-sm text-muted-foreground">Booking writes a meeting on the family calendar for that person. The same obligation is what the week and agenda views read.</p>
    {groups.map(group => <section key={group.category} className="space-y-2"><h3 className="text-sm font-semibold">{group.category}</h3><ul className="grid gap-2">{group.people.map(person => {
      const meetings = rows.filter(row => row.meeting && row.status !== "Cancelled" && row.meeting.attendees.includes(person.id));
      return <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"><div><p className="font-medium">{person.name}</p><p className="text-sm text-muted-foreground">{person.role}</p><p className="text-xs text-muted-foreground">{meetings.length ? `Next: ${meetings.slice().sort((a, b) => a.due.localeCompare(b.due))[0].title} · ${meetings.slice().sort((a, b) => a.due.localeCompare(b.due))[0].due}` : "No open meeting"}</p></div><Button type="button" variant="outline" onClick={() => onBook(person.id)}>Book a meeting</Button></li>;
    })}</ul></section>)}
    {!people.length && <p className="text-sm">The family register has no people yet. Add them in The Garden · Governance, then book from here.</p>}
  </CardContent></Card>;
}

export function ErpStewardshipPanels({ links, obligations, people = [], onChange }: {
  links: StewardshipLinks;
  obligations: Obligation[];
  people?: { id: string; name: string }[];
  onChange: (next: StewardshipLinks) => void;
}) {
  const [goal, setGoal] = useState({ title: "", entity: "Golden Bird Holdings Ltd", targetDate: "", sourceRoute: "/office/finance" as StewardshipGoal["sourceRoute"] });
  const [employee, setEmployee] = useState<Omit<HrEmployee, "id">>({ personId: "", name: "", designation: "", company: "Golden Bird Hospitality Ltd", status: "Active", category: "Operating-company staff" });
  const [document, setDocument] = useState<Omit<OfficeDocument, "id">>({ title: "", note: "", target: "hr", targetId: links.employees[0]?.id ?? "" });
  const [error, setError] = useState("");
  function addGoal() {
    if (!goal.title.trim() || !goal.entity.trim() || !goal.targetDate) { setError("A milestone needs a title, entity and target date."); return; }
    onChange({ ...links, goals: [...links.goals, { ...goal, id: crypto.randomUUID(), title: goal.title.trim(), entity: goal.entity.trim(), status: "Open", notes: "" }] });
    setGoal({ ...goal, title: "" }); setError("");
  }
  function addEmployee() {
    if (!employee.name.trim() || !employee.designation.trim() || !employee.company.trim()) { setError("Staff need a name, designation and company."); return; }
    onChange({ ...links, employees: [...links.employees, { ...employee, id: crypto.randomUUID(), name: employee.name.trim(), designation: employee.designation.trim(), company: employee.company.trim() }] });
    setEmployee({ ...employee, name: "", designation: "" }); setError("");
  }
  function addDocument() {
    if (!document.title.trim() || !document.note.trim() || !document.targetId.trim()) { setError("An evidence note needs a title, a note and a person, task or staff record."); return; }
    onChange({ ...links, documents: [...links.documents, { ...document, id: crypto.randomUUID(), title: document.title.trim(), note: document.note.trim() }] });
    setDocument({ ...document, title: "", note: "" }); setError("");
  }
  const taskOptions = obligations.filter(row => !row.meeting);
  return <div className="space-y-6">
    {error && <p role="alert" className="rounded-md border border-destructive p-3">{error}</p>}
    <Card><CardHeader><CardTitle><h2>Milestones</h2></CardTitle></CardHeader><CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">Link a task to a milestone from the task editor. The milestone closes when every linked task is complete. Amounts stay in Finance or Estate.</p>
      <ul className="space-y-2">{links.goals.map(item => {
        const linked = obligations.filter(row => row.goalId === item.id);
        return <li key={item.id} className="rounded-md border p-3"><p className="font-medium">{item.title}</p><p className="text-sm text-muted-foreground">{item.entity} · {item.targetDate} · {item.status} · {linked.filter(row => row.status === "Complete").length}/{linked.length} linked records complete</p>{routeAllowed(item.sourceRoute) ? <Link className="text-sm underline" to={item.sourceRoute}>Open {goalRouteLabel(item.sourceRoute)}</Link> : <p className="text-sm text-muted-foreground">{goalRouteLabel(item.sourceRoute)} is not open for this role.</p>}</li>;
      })}</ul>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Milestone title<input className={field} value={goal.title} onChange={e => setGoal({ ...goal, title: e.target.value })} /></label><label className="text-sm">Entity<input className={field} value={goal.entity} onChange={e => setGoal({ ...goal, entity: e.target.value })} /></label><label className="text-sm">Target date<input className={field} type="date" value={goal.targetDate} onChange={e => setGoal({ ...goal, targetDate: e.target.value })} /></label><label className="text-sm">Figures live in<select className={field} value={goal.sourceRoute} onChange={e => setGoal({ ...goal, sourceRoute: e.target.value as StewardshipGoal["sourceRoute"] })}><option value="/office/finance">The Counting House · Finance</option><option value="/office/estate">The Garden · Estate</option><option value="/office/governance">The Garden · Governance</option><option value="/office/review">The Garden · Review</option><option value="/office/relationships">Birdhouse · Relationships</option></select></label></div>
      <Button type="button" variant="outline" onClick={addGoal}>Add milestone</Button>
    </CardContent></Card>
    <Card><CardHeader><div><p className="mb-1 text-xs text-muted-foreground">Family business / Employee</p><CardTitle><h2>Operating-company staff</h2></CardTitle></div></CardHeader><CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">Name, designation, company and status. This register does not run payroll, leave or attendance.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm" aria-label="Staff register"><thead><tr>{["Employee", "Designation", "Company", "Status", "Category"].map(label => <th key={label} className="border-b p-3">{label}</th>)}</tr></thead><tbody>{links.employees.map(row => <tr key={row.id}><td className="border-b p-3">{row.name}</td><td className="border-b p-3">{row.designation}</td><td className="border-b p-3">{row.company}</td><td className="border-b p-3">{row.status}</td><td className="border-b p-3">{row.category}</td></tr>)}</tbody></table></div>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Employee name<input className={field} value={employee.name} onChange={e => setEmployee({ ...employee, name: e.target.value })} /></label><label className="text-sm">Designation<input className={field} value={employee.designation} onChange={e => setEmployee({ ...employee, designation: e.target.value })} /></label><label className="text-sm">Company<input className={field} value={employee.company} onChange={e => setEmployee({ ...employee, company: e.target.value })} /></label><label className="text-sm">Status<select className={field} value={employee.status} onChange={e => setEmployee({ ...employee, status: e.target.value as HrEmployee["status"] })}><option>Active</option><option>Left</option></select></label><label className="text-sm">Category<select className={field} value={employee.category} onChange={e => setEmployee({ ...employee, category: e.target.value as HrEmployee["category"] })}>{officeCategories.map(category => <option key={category}>{category}</option>)}</select></label></div>
      <Button type="button" variant="outline" onClick={addEmployee}>Add staff record</Button>
    </CardContent></Card>
    <Card><CardHeader><CardTitle><h2>Evidence notes</h2></CardTitle></CardHeader><CardContent className="space-y-4">
      <ul className="space-y-2">{links.documents.map(item => <li key={item.id} className="rounded-md border p-3"><p className="font-medium">{item.title}</p><p className="text-sm">{item.note}</p><p className="text-xs text-muted-foreground">{item.target} · {item.targetId}</p></li>)}</ul>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Title<input className={field} value={document.title} onChange={e => setDocument({ ...document, title: e.target.value })} /></label><label className="text-sm">Attach to<select className={field} value={document.target} onChange={e => setDocument({ ...document, target: e.target.value as OfficeDocument["target"], targetId: "" })}><option value="hr">Staff record</option><option value="task">Task</option><option value="person">Family member</option></select></label>{document.target === "hr" && <label className="text-sm">Staff record<select className={field} value={document.targetId} onChange={e => setDocument({ ...document, targetId: e.target.value })}><option value="">Choose staff</option>{links.employees.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}{document.target === "task" && <label className="text-sm">Task<select className={field} value={document.targetId} onChange={e => setDocument({ ...document, targetId: e.target.value })}><option value="">Choose task</option>{taskOptions.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></label>}{document.target === "person" && <label className="text-sm">Family member<select className={field} value={document.targetId} onChange={e => setDocument({ ...document, targetId: e.target.value })}><option value="">Choose a person</option>{people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>}<label className="text-sm sm:col-span-2">Note<textarea className={field} rows={3} value={document.note} onChange={e => setDocument({ ...document, note: e.target.value })} /></label></div>
      <Button type="button" variant="outline" onClick={addDocument}>Add evidence note</Button>
    </CardContent></Card>
  </div>;
}
