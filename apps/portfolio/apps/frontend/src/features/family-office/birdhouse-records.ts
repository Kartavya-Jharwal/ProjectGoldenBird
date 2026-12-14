import { dateOnly, shiftDate, type Obligation } from "./operations-model";
import { directory, isCompany, log, uid, addWork, type Office, type Party, type Agreement } from "./birdhouse";

export function details(o: Office, p: Party) {
  const profile = o.crm.profiles.find((r) => r.id === p.id);
  if (profile) return profile;
  const employer = !isCompany(p) && o.book.parties.find((row) => isCompany(row) && row.name === p.organisation);
  return {
    id: p.id,
    email: "",
    phone: "",
    owner: "Managing Director",
    companyId: employer ? employer.id : "",
    tags: "",
    favorite: false,
    archived: false,
  };
}
export function setDetails(o: Office, row: ReturnType<typeof details>) {
  o.crm.profiles = [...o.crm.profiles.filter((item) => item.id !== row.id), row];
}
export function saveParty(
  o: Office,
  existing: Party | undefined,
  company: boolean,
  form: FormData,
  actor: string,
) {
  const value = (key: string) => String(form.get(key) ?? "").trim();
  const id = existing?.id ?? uid();
  const name = existing?.source ? existing.name : value("name");
  const role = existing?.source ? existing.role : value("role") || (company ? "Organisation" : "Contact");
  const email = value("email");
  if (!name || name.length > 150 || role.length > 150)
    throw Error("Enter a name and role of up to 150 characters.");
  if (email && o.crm.profiles.some((p) => p.id !== id && p.email.toLowerCase() === email.toLowerCase()))
    throw Error("That email already belongs to a record.");
  const companyId = value("company");
  if (!existing?.source) {
    if (company && existing && existing.name !== name) {
      // Resolve name-only imports before replacing the old employer name.
      for (const person of o.book.parties) {
        if (isCompany(person)) continue;
        const profile = details(o, person);
        if (profile.companyId !== id) continue;
        setDetails(o, profile);
        person.organisation = name;
      }
    }
    const row: Party = {
      id,
      name,
      role,
      kind: existing?.kind ?? (company ? "institution" : "advisor"),
      organisation: company
        ? name
        : (directory(o).find((p) => p.id === companyId)?.name ?? existing?.organisation ?? ""),
      module: existing?.module ?? "Relationship management",
    };
    o.book.parties = existing ? o.book.parties.map((r) => (r.id === id ? row : r)) : [...o.book.parties, row];
  }
  const old = existing && details(o, existing);
  setDetails(o, {
    id,
    email,
    phone: value("phone"),
    owner: value("owner"),
    tags: value("tags"),
    companyId,
    favorite: old?.favorite ?? false,
    archived: old?.archived ?? false,
  });
  log(o, id, actor, existing ? "Updated" : "Created", name);
  return id;
}

export function connectedWork(o: Office, p: Party) {
  return o.work.obligations.filter(
    (t) =>
      t.partyId === p.id ||
      (p.personId && t.meeting?.attendees.includes(p.personId)) ||
      (p.entityId && t.entity === p.name) ||
      t.owner === p.name,
  );
}
export function latest(o: Office, p: Party) {
  return [
    ...o.crm.events
      .filter((r) => r.partyId === p.id && ["Note", "Call", "Email", "Meeting"].includes(r.kind))
      .map((r) => r.at.slice(0, 10)),
    ...connectedWork(o, p)
      .filter((t) => t.meeting && t.status === "Complete")
      .map((t) => t.due),
  ]
    .sort()
    .at(-1);
}
export function nextAction(o: Office, p: Party) {
  return [
    ...connectedWork(o, p)
      .filter((t) => t.status === "Open")
      .map((t) => t.due),
    ...o.crm.checks.filter((c) => c.partyId === p.id && c.status !== "Cleared").map((c) => c.due),
  ].sort()[0];
}
export function addAgreement(o: Office, row: Agreement, actor: string) {
  o.crm.agreements.push(row);
  addWork(o, {
    title: "Review renewal · " + row.title,
    owner: row.owner,
    partyId: row.partyId,
    agreementId: row.id,
    due: shiftDate(row.due, -row.notice),
    project: "Contract renewals",
    priority: "High",
  });
  log(o, row.partyId, actor, "Contract", row.title + " · " + row.reference);
}
export function closeAgreement(o: Office, row: Agreement, actor: string, note: string) {
  if (!note.trim() || row.state !== "Active") throw Error("Record the reason for closing the contract.");
  row.state = "Ended";
  for (const t of o.work.obligations)
    if (t.agreementId === row.id && t.status === "Open") {
      t.status = "Cancelled";
      t.notes = note;
    }
  log(o, row.partyId, actor, "Contract closed", row.title + " · " + note);
}
export function checkMeeting(
  o: Office,
  meeting: NonNullable<Obligation["meeting"]>,
  day: string,
  partyId: string,
) {
  const overlap = o.work.obligations.find(
    (t) =>
      t.status !== "Cancelled" &&
      t.due === day &&
      t.meeting &&
      t.meeting.timeZone === meeting.timeZone &&
      t.meeting.start < meeting.end &&
      meeting.start < t.meeting.end &&
      (t.partyId === partyId || t.meeting.attendees.some((id) => meeting.attendees.includes(id))),
  );
  if (overlap) throw Error("Meeting overlaps " + overlap.title + ". Choose a different time.");
}
// ERPNext Project.update_percent_complete (GPL-3.0), Task Completion and Task Progress.
// Cancelled tasks count as resolved only in the completion method.
export function projectProgress(tasks: Obligation[], method: "Task Completion" | "Task Progress") {
  if (!tasks.length) return 0;
  const sum = tasks.reduce(
    (n, t) =>
      n +
      (method === "Task Completion"
        ? t.status === "Open"
          ? 0
          : 100
        : t.status === "Complete"
          ? 100
          : (t.task?.progress ?? 0)),
    0,
  );
  return Math.round((sum * 100) / tasks.length) / 100;
}
export const overdue = (due: string) => due < dateOnly();
