import { getRecordIdsBetween } from "./twenty-position";
import {
  requestExpense,
  decideExpense,
  recordInvoice,
  operatingLimit,
  purchasingBook,
  type Expense,
} from "./birdhouse-purchasing";
import { useEffect, useRef, useState, type ReactNode, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  Building2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Columns3,
  Contact,
  FileSignature,
  FileText,
  GitBranch,
  Inbox,
  List,
  ListChecks,
  Mail,
  PanelRight,
  Pencil,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { currentRole, routeAllowed } from "@/pages/layouts/navigation/app-navigation";
import { selectedProfileId } from "@/features/profiles/session";
import { confirmAction } from "@/components/confirm-action";
import { dateOnly, shiftDate, type Obligation } from "./operations-model";
import { financeBookSchema } from "./finance-book-model";
import { capitalFinanceInput } from "./operations-financial-input";
import { capitalTotals, budgetFor } from "./operations-capital";
import { useDisplayMoney } from "./display-money";
import { CurrencyPicker } from "./currency-picker";
import {
  addWork,
  directory,
  finishTask,
  isCompany,
  log,
  moveDeal,
  readOffice,
  recordDecision,
  saveOffice,
  sendForReview,
  stageOf,
  stages,
  startDeal,
  uid,
  type Deal,
  type Office,
  type Party,
  type View,
  type Stage,
} from "./birdhouse";
import {
  addAgreement,
  checkMeeting,
  closeAgreement,
  connectedWork,
  details,
  latest,
  nextAction,
  overdue,
  projectProgress,
  saveParty,
  setDetails,
} from "./birdhouse-records";
import {
  birdhouseSectionsForRole,
  defaultBirdhouseSection,
  roleRelationshipBrief,
  type BirdhouseSection,
} from "./relationship-crm-model";
import { goalRouteLabel } from "./office-stewardship-model";
import "./family-office.css";
import "./birdhouse.css";

const sections = {
  People: Users,
  Companies: Building2,
  Map: GitBranch,
  Pipeline: Columns3,
  Inbox,
  Work: ListChecks,
  Contracts: FileSignature,
  Files: FileText,
  Members: Contact,
  Budget: Wallet,
} as const;
type Section = BirdhouseSection;
const kindLabel: Record<Party["kind"], string> = {
  family: "Family",
  advisor: "Adviser",
  institution: "Institution",
  employee: "Staff",
  entity: "Entity",
};
const owners = ["Associate", "Managing Director", "Family Patriarch", "Family Board", "Legal Counsel"];
const columns = ["Company", "Role", "Email", "Phone", "Owner", "Tags", "Last contact", "Next action"];
const baseView: View = {
  name: "",
  section: "People",
  query: "",
  filter: "All",
  sort: "Name",
  descending: false,
  fields: ["Company", "Role", "Owner", "Last contact", "Next action"],
  board: true,
};
const profileId = () => selectedProfileId() ?? "static-demo";
const route = "/office/relationships";
function useOfficeRecords() {
  const profile = profileId();
  const [revision, refresh] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    const update = () => refresh((i) => i + 1);
    window.addEventListener("storage", update);
    window.addEventListener("familybizness:record-updated", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("familybizness:record-updated", update);
    };
  }, []);
  // Draft mutations run on a disposable snapshot. Errors never leak partial changes to the screen.
  const snapshot = useRef<{ revision: number; profile: string; office: Office } | null>(null);
  let problem = "";
  try {
    if (snapshot.current?.revision !== revision || snapshot.current.profile !== profile)
      snapshot.current = { revision, profile, office: readOffice(localStorage, profile) };
  } catch (e) {
    snapshot.current = null;
    problem = String(e);
  }
  const office = snapshot.current?.office;
  function commit(change: (draft: Office) => void) {
    try {
      if (!office) throw Error(problem);
      const draft = readOffice(localStorage, profile);
      if ([...office.raw].some(([key, value]) => draft.raw.get(key) !== value))
        throw Error("Office changed. Refresh the record.");
      change(draft);
      saveOffice(localStorage, profile, draft);
      refresh((i) => i + 1);
      setError("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    }
  }
  return { office, problem, commit, error, setError };
}

function Avatar({ party }: { party: Party }) {
  const value = party.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span aria-hidden className="bh-avatar" data-tone={party.id.charCodeAt(0) % 4}>
      {isCompany(party) ? <Building2 /> : value}
    </span>
  );
}
function Drawer({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    if (node.showModal) node.showModal();
    else node.setAttribute("open", "");
    return () => node.close?.();
  }, []);
  return (
    <dialog
      className="bh-drawer"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="bh-inner">
        <header className="bh-row">
          <PanelRight />
          <strong>{title}</strong>
          <button className="bh-icon ml-auto" aria-label="Close panel" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
type FormKind =
  | "purchase"
  | "authorize"
  | "invoice"
  | "person"
  | "company"
  | "note"
  | "task"
  | "meeting"
  | "link"
  | "deal"
  | "review"
  | "agreement"
  | "view"
  | "finish"
  | "resolve"
  | "submit"
  | "decide"
  | "end"
  | "renew"
  | "editDeal";
type Action = { kind: FormKind; id?: string };
const forms: Record<FormKind, string> = {
  purchase: "purchase request",
  authorize: "purchase decision",
  invoice: "invoice match",
  person: "person",
  company: "company",
  note: "note",
  task: "task",
  meeting: "meeting",
  link: "link",
  deal: "opportunity",
  editDeal: "opportunity",
  review: "review",
  agreement: "contract",
  view: "view",
  finish: "completion",
  resolve: "review decision",
  submit: "proposal",
  decide: "decision",
  end: "closure",
  renew: "renewal",
};
export function RelationshipWorkspace() {
  const { office: o, commit, problem, error, setError } = useOfficeRecords();
  const [params, setParams] = useSearchParams();
  const role = currentRole();
  const labels = birdhouseSectionsForRole(role);
  const requested = params.get("view");
  const section =
    labels.find((s) => s === requested) ??
    (labels.includes(defaultBirdhouseSection(role)) ? defaultBirdhouseSection(role) : labels[0]);
  const workDefault = (to: Section): View => ({
    ...baseView,
    section: to,
    // Year diary stays available under its own filter; first paint stays focused.
    filter: to === "Work" ? "Open" : "All",
  });
  const [saved, setSaved] = useState<View>(() => workDefault(section));
  const view = saved.section === section ? saved : workDefault(section);
  const [form, setForm] = useState<Action | null>(null);
  const [closed, setClosed] = useState(false);
  const [drag, setDrag] = useState("");
  const [message, say] = useState("");
  const [fileTitle, setFileTitle] = useState("");
  const [fileNote, setFileNote] = useState("");
  const [fileTarget, setFileTarget] = useState<"person" | "task" | "hr">("person");
  const [fileTargetId, setFileTargetId] = useState("");
  const [mapKind, setMapKind] = useState<"all" | Party["kind"]>("all");
  useEffect(() => {
    const timer = setTimeout(() => say(""), 3200);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (requested && !labels.includes(requested as Section)) {
      const next = new URLSearchParams(params);
      next.set("view", section);
      setParams(next, { replace: true });
    }
  }, [requested, labels, section, params, setParams]);
  const anchor = useRef("");
  const [selected, setSelected] = useState<string[]>([]);
  const manager = role === "Managing Director" || role === "Family Patriarch";
  const canReview = manager || role === "Legal Counsel";
  const canDecide = manager || role === "Family Board";
  const canWork = manager || role === "Associate";
  const { money, currency } = useDisplayMoney(o?.capital.currency ?? "GBP");
  if (!o) return <p role="alert">{problem}</p>;
  const office = o;
  const parties = directory(o);
  const find = (id?: string) => parties.find((p) => p.id === id);
  const deal = o.crm.deals.find((d) => d.id === params.get("deal"));
  const person = find(deal?.partyId ?? params.get("record") ?? undefined);
  const info = person && details(o, person);
  const work = o.work.obligations;
  const today = dateOnly();
  const emptyCopy = view.query
    ? `Nothing in ${section} matches “${view.query}”. Clear the search or try another filter.`
    : view.filter !== "All"
      ? `No ${section.toLowerCase()} records for “${view.filter}”. Switch the filter to All to see the full list.`
      : `${section} has nothing on this list yet. Add a record here, or follow a house link when the figures live in the Garden or Counting House.`;
  const empty = <p className="bh-empty" role="status">{emptyCopy}</p>;
  const isDirectory = section === "People" || section === "Companies";
  const matches = (...parts: unknown[]) => parts.join(" ").toLowerCase().includes(view.query.trim().toLowerCase());
  const update = (change: Partial<View>) => {
    setSaved({ ...view, ...change });
    setSelected([]);
    anchor.current = "";
  };
  function go(to: Section, record?: string, opportunity?: string) {
    if (!labels.includes(to)) return;
    const next = new URLSearchParams({ view: to });
    if (record) next.set("record", record);
    if (opportunity) next.set("deal", opportunity);
    setParams(next);
    setForm(null);
    setError("");
    setSelected([]);
    if (to !== section) setSaved(workDefault(to));
  }
  const show = (p: Party) => go(isCompany(p) ? "Companies" : "People", p.id);
  const openDeal = (d: Deal) => go("Pipeline", undefined, d.id);
  const start = (kind: FormKind, id?: string) => {
    setForm({ kind, id });
    setError("");
    say("");
  };
  const close = () => {
    setError("");
    if (form) setForm(null);
    else go(section);
  };
  const companyOf = (p: Party) => find(details(office, p).companyId)?.name ?? p.organisation;
  const cells = (p: Party): Record<string, string> => {
    const meta = details(office, p);
    return {
      Name: p.name,
      Company: companyOf(p),
      Role: p.role,
      Owner: meta.owner,
      Email: meta.email,
      Phone: meta.phone,
      Tags: meta.tags,
      "Last contact": latest(office, p) ?? "",
      "Next action": nextAction(office, p) ?? "",
    };
  };
  const records = isDirectory
    ? parties
        .filter((p) => isCompany(p) === (section === "Companies"))
        .map((p) => ({ p, meta: details(office, p), values: cells(p) }))
        .filter(
          ({ meta, values }) =>
            matches(...Object.values(values)) &&
            (view.filter === "Archived"
              ? meta.archived
              : !meta.archived &&
                (view.filter === "All" ||
                  (view.filter === "Starred" && meta.favorite) ||
                  (view.filter === "Mine" && meta.owner === role) ||
                  (view.filter === "Overdue" && !!values["Next action"] && overdue(values["Next action"])) ||
                  (view.filter === "Quiet 90 days" &&
                    (!values["Last contact"] || values["Last contact"] < shiftDate(today, -90))))),
        )
        .sort(
          (a, b) =>
            (a.values[view.sort] ?? "").localeCompare(b.values[view.sort] ?? "", undefined, { numeric: true }) *
            (view.descending ? -1 : 1),
        )
    : [];
  const active = records.filter((r) => selected.includes(r.p.id));
  const deals = o.crm.deals
    .filter((d) => matches(d.title, find(d.partyId)?.name, d.owner, d.purpose))
    .sort((a, b) => a.position - b.position);
  const pending = o.crm.deals.filter((d) => stageOf(office, d) === "In review");
  const reviews = o.crm.checks.filter((c) => c.status !== "Cleared");
  const expenses = o.crm.expenses;
  const totalInbox =
    pending.length +
    reviews.length +
    (canWork || canDecide ? expenses.filter((e) => e.status === "Requested").length : 0);
  const expense = expenses.find((r) => r.id === form?.id);
  let forecasts: ReturnType<typeof purchasingBook> | undefined;
  let forecastIssue = "";
  if (form?.kind === "purchase" || expenses.length)
    try {
      forecasts = purchasingBook(o);
    } catch (e) {
      forecastIssue = String(e);
    }
  const access = canWork || canDecide;

  const formDeal = o.crm.deals.find((d) => d.id === form?.id) ?? deal;
  const proposal = o.capital.records.find((r) => r.id === formDeal?.id);
  const decision = o.governance.decisions.find((r) => r.id === proposal?.decisionId);
  const rule = o.governance.rules.find((r) => r.id === proposal?.ruleId);
  const actors = rule?.approvers.length ? rule.approvers : rule ? [rule.accountable] : [];
  const agreement = o.crm.agreements.find((a) => a.id === form?.id);
  const review = o.crm.checks.find((c) => c.id === form?.id);
  const editing = form?.id && person?.id === form.id;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    const data = new FormData(event.currentTarget);
    const val = (name: string) => String(data.get(name) ?? "").trim();
    const { kind, id } = form;
    let partyId = person?.id ?? val("party");
    const owner = val("owner"),
      title = val("title"),
      due = val("due"),
      body = val("body");
    let nextDeal = "";
    const ok = commit((draft) => {
      const d = draft.crm.deals.find((r) => r.id === formDeal?.id);
      const c = draft.crm.checks.find((r) => r.id === id);
      const a = draft.crm.agreements.find((r) => r.id === id);
      switch (kind) {
        case "purchase": {
          const [entity, month] = JSON.parse(val("forecast"));
          const supplier = a?.partyId ?? partyId;
          const request = requestExpense(
            draft,
            {
              partyId: supplier,
              entity,
              due: month + "-01",
              amount: Number(val("amount")),
              reference: val("reference"),
              title,
              agreementId: a?.id,
            },
            role,
          );
          log(
            draft,
            supplier,
            role,
            "Purchase requested",
            title + " · " + request.currency + " " + request.amount,
          );
          break;
        }
        case "authorize":
        case "invoice": {
          const row = draft.crm.expenses.find((r) => r.id === id)!;
          if (kind === "authorize") decideExpense(draft, row, role, val("outcome") === "Approve", body);
          else recordInvoice(draft, row, val("reference"), Number(val("amount")), role);
          log(
            draft,
            row.partyId,
            role,
            kind === "invoice" ? "Invoice matched" : row.status,
            row.title + " · " + (body || val("reference")),
          );
          break;
        }
        case "person":
        case "company":
          partyId = saveParty(draft, editing ? person : undefined, kind === "company", data, role);
          break;
        case "note":
          log(draft, partyId, role, val("kind"), body, deal?.id);
          break;
        case "link": {
          const to = val("to");
          if (
            to === partyId ||
            !find(to) ||
            [...draft.book.edges, ...draft.crm.links].some(
              (e) => e.from === partyId && e.to === to && e.label === title,
            )
          )
            throw Error("Choose a different relationship.");
          draft.crm.links.push({ id: uid(), from: partyId, to, label: title });
          log(draft, partyId, role, "Linked", title + " · " + find(to)?.name);
          break;
        }
        case "meeting":
        case "task": {
          const meeting =
            kind === "meeting"
              ? {
                  start: val("start"),
                  end: val("end"),
                  timeZone: val("zone"),
                  location: val("location"),
                  agenda: val("agenda"),
                  attendees: Array.from(
                    new Set([
                      ...data.getAll("attendees").map(String),
                      ...(person?.personId ? [person.personId] : []),
                    ]),
                  ),
                }
              : undefined;
          if (meeting) checkMeeting(draft, meeting, due, partyId);
          addWork(draft, {
            partyId,
            title,
            owner,
            due,
            meeting,
            project: val("project"),
            goalId: val("goal") || undefined,
            priority: val("priority") === "High" ? "High" : "Medium",
            opportunityId: deal?.id,
            dependsOn: val("depends") ? [val("depends")] : [],
          });
          break;
        }
        case "finish":
          finishTask(draft, id!, body);
          break;
        case "deal":
        case "editDeal": {
          const values = {
            title,
            owner,
            partyId,
            amount: Number(val("amount")),
            due,
            purpose: body,
            kind: val("type") === "Grant" ? ("Grant" as const) : ("Venture" as const),
          };
          if (kind === "editDeal" && d) {
            if (!stages.slice(0, 3).includes(stageOf(draft, d))) throw Error("Submitted requests are locked.");
            const ledger = draft.capital.records.find((row) => row.id === d.id);
            if (ledger)
              Object.assign(ledger, {
                title,
                kind: values.kind,
                requested: values.amount,
                owner,
                purpose: body,
                year: Number(due.slice(0, 4)),
              });
            Object.assign(d, values);
            log(draft, partyId, role, "Updated", title, d.id);
          } else nextDeal = startDeal(draft, values).id;
          break;
        }
        case "review":
          draft.crm.checks.push({ id: uid(), title, due, owner, partyId, status: "Open", evidence: "" });
          log(draft, partyId, role, "Review opened", title);
          break;
        case "resolve":
          if (!canReview || !c) throw Error("Select an eligible reviewer.");
          c.status = val("outcome") === "Cleared" ? "Cleared" : "Escalated";
          c.evidence = body;
          log(draft, c.partyId, role, c.status, c.title + " · " + body);
          break;
        case "submit":
          if (!d || !canWork) throw Error("Select a proposal.");
          sendForReview(draft, d, val("rule"), body);
          break;
        case "decide":
          if (!d || !canDecide) throw Error("A board reviewer is required.");
          recordDecision(draft, d, val("actor"), body, val("outcome") === "Approve");
          break;
        case "end":
        case "renew":
          if (!a) throw Error("Choose a contract.");
          closeAgreement(draft, a, role, body);
          if (kind === "renew") {
            if (due <= a.due) throw Error("Choose a later renewal date.");
            addAgreement(
              draft,
              {
                ...a,
                id: uid(),
                state: "Active",
                annual: Number(val("annual")),
                due,
                reference: val("reference"),
              },
              role,
            );
          }
          break;
        case "agreement":
          addAgreement(
            draft,
            {
              id: uid(),
              partyId,
              title,
              due,
              owner,
              annual: Number(val("annual")),
              notice: Number(val("notice")),
              reference: val("reference"),
              state: "Active",
              currency: draft.capital.currency,
            },
            role,
          );
          break;
        case "view":
          draft.crm.views = [
            ...draft.crm.views.filter((v) => v.section !== section || v.name !== title),
            { ...view, name: title },
          ];
          break;
      }
    });
    if (!ok) return;
    setForm(null);
    say("Saved " + forms[kind]);
    if (kind === "person" || kind === "company") go(kind === "company" ? "Companies" : "People", partyId);
    if (nextDeal) {
      setClosed(false);
      go("Pipeline", undefined, nextDeal);
    }
    if (kind === "decide" && formDeal) {
      const updated = readOffice(localStorage, office.profile);
      setClosed(["Approved", "Declined"].includes(stageOf(updated, formDeal)));
    }
    if (kind === "view") update({ name: title });
  }
  function formContent(action: Action) {
    const { kind } = action;
    const isParty = kind === "person" || kind === "company";
    const picking =
      !person &&
      !agreement &&
      ["purchase", "deal", "task", "meeting", "review", "agreement", "note"].includes(kind);
    const entry = kind === "editDeal" ? deal : undefined;
    const ownerField = (
      <label>
        Owner
        <select name="owner" defaultValue={entry?.owner ?? info?.owner ?? role}>
          {entry && !owners.includes(entry.owner) && (
            <option value={entry.owner}>
              {office.governance.people.find((p) => p.id === entry.owner)?.name ?? entry.owner}
            </option>
          )}
          {owners.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
    );
    const date = (label: string, initial = shiftDate(today, 7)) => (
      <label>
        {label}
        <input type="date" name="due" defaultValue={initial} required />
      </label>
    );
    const title = (label: string) => (
      <label>
        {label}
        <input name="title" required maxLength={150} defaultValue={entry?.title} />
      </label>
    );
    const note = (label: string) => (
      <label>
        {label}
        <textarea rows={4} name="body" maxLength={1400} defaultValue={entry?.purpose} required />
      </label>
    );
    const cost = (
      <label>
        Annual fee · {office.capital.currency}
        <input name="annual" type="number" min="0" step="0.01" required defaultValue={agreement?.annual} />
      </label>
    );
    const reference = (
      <label>
        Garden document reference
        <input name="reference" required placeholder="Garden record ID" />
      </label>
    );
    return (
      <form className="bh-form" onSubmit={submit} key={kind}>
        <h2>
          {editing || kind === "editDeal"
            ? "Edit "
            : ["resolve", "finish", "submit", "decide", "end", "renew"].includes(kind)
              ? "Record "
              : "New "}
          {forms[kind]}
        </h2>
        {!isParty && (
          <p>
            {review?.title ??
              agreement?.title ??
              (kind === "finish"
                ? work.find((r) => r.id === action.id)?.title
                : (formDeal?.title ?? person?.name))}
          </p>
        )}
        {picking && (
          <label>
            Counterparty
            <select name="party" required defaultValue="">
              <option value="" disabled>
                Choose a person or company
              </option>
              {parties
                .filter((p) => !details(office, p).archived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        {kind === "purchase" && (
          <>
            {title("Purchase description")}
            {forecastIssue && <p role="alert">{forecastIssue}</p>}
            <label>
              Entity · forecast month · operating budget
              <select name="forecast" required defaultValue="">
                <option value="" disabled>
                  Choose a forecast
                </option>
                {forecasts?.forecast
                  .filter((r) => r.operating > 0)
                  .map((r) => (
                    <option key={r.entity + r.month} value={JSON.stringify([r.entity, r.month])}>
                      {forecasts?.entities.find((e) => e.id === r.entity)?.name} · {r.month} · {r.currency}{" "}
                      {r.operating.toLocaleString()}
                    </option>
                  ))}
              </select>
            </label>
            {reference}
            <p>The request uses the selected month’s local currency. Another role must approve it.</p>
          </>
        )}
        {expense && (
          <>
            <strong>
              {expense.title} · {expense.currency} {expense.amount}
            </strong>
            <p>
              {expense.requestedBy} · {expense.reference}
            </p>
          </>
        )}
        {kind === "authorize" && (
          <>
            <label>
              Decision
              <select name="outcome" required defaultValue="">
                <option value="">Choose a decision</option>
                <option>Approve</option>
                <option>Reject</option>
              </select>
            </label>
            {note("Decision evidence")}
          </>
        )}
        {kind === "invoice" && (
          <label>
            External invoice reference
            <input required name="reference" />
          </label>
        )}
        {(kind === "purchase" || kind === "invoice") && (
          <label>
            Amount
            <input name="amount" type="number" min="0.01" step="0.01" required />
          </label>
        )}
        {isParty && (
          <>
            <label>
              Name
              <input
                name="name"
                required
                defaultValue={editing ? person?.name : ""}
                readOnly={!!editing && !!person?.source}
              />
            </label>
            <label>
              {kind === "person" ? "Role" : "Sector"}
              <input
                name="role"
                defaultValue={editing ? person?.role : ""}
                readOnly={!!editing && !!person?.source}
              />
            </label>
            {editing && person?.source && <p>Identity and role come from {person.source}.</p>}
            {kind === "person" && (
              <label>
                Company
                <select name="company" defaultValue={editing ? info?.companyId : ""}>
                  <option value="">Independent</option>
                  {parties.filter(isCompany).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Email
              <input type="email" name="email" defaultValue={editing ? info?.email : ""} />
            </label>
            <label>
              Phone
              <input type="tel" name="phone" defaultValue={editing ? info?.phone : ""} />
            </label>
            {ownerField}
            <label>
              Tags
              <input name="tags" placeholder="Banking, advisory" defaultValue={editing ? info?.tags : ""} />
            </label>
          </>
        )}
        {kind === "note" && (
          <>
            <label>
              Interaction
              <select name="kind">
                {["Note", "Call", "Email", "Meeting"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {note("Note")}
          </>
        )}
        {kind === "link" && (
          <>
            {title("Relationship")}
            <label>
              With
              <select name="to">
                {parties
                  .filter((p) => p.id !== person?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        {kind === "view" && (
          <>
            {title("View name")}
            <p>Save search, filters, sort order, columns and layout for this office.</p>
          </>
        )}
        {["task", "meeting", "deal", "editDeal", "review", "agreement"].includes(kind) && (
          <>
            {title("Title")}
            {ownerField}
            {date(
              kind === "meeting"
                ? "Meeting date"
                : kind === "agreement"
                  ? "Renewal date"
                  : entry || kind === "deal"
                    ? "Expected funding date"
                    : "Due date",
              entry?.due,
            )}
          </>
        )}
        {kind === "task" && (
          <>
            {!deal && (
              <label>
                Project
                <input name="project" />
              </label>
            )}
            <label>
              Priority
              <select name="priority">
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
            <label>
              Prerequisite
              <select name="depends">
                <option value="">None</option>
                {work
                  .filter((w) => !w.meeting && w.status === "Open")
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Milestone
              <select name="goal">
                <option value="">None</option>
                {office.links.goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {kind === "meeting" && (
          <>
            <div className="bh-row">
              <label>
                Start
                <input type="time" name="start" required defaultValue="10:00" />
              </label>
              <label>
                End
                <input type="time" name="end" required defaultValue="10:30" />
              </label>
            </div>
            <label>
              Time zone
              <select name="zone">
                {["Europe/London", "Asia/Kolkata", "Asia/Singapore", "UTC"].map((zone) => (
                  <option key={zone}>{zone}</option>
                ))}
              </select>
            </label>
            <label>
              Location
              <input name="location" defaultValue="Office" />
            </label>
            <label>
              Agenda
              <textarea name="agenda" />
            </label>
            <fieldset>
              <legend>Office participants</legend>
              {office.governance.people.map((p) => (
                <label key={p.id} className="bh-row">
                  <input
                    type="checkbox"
                    name="attendees"
                    value={p.id}
                    defaultChecked={person?.personId === p.id}
                  />
                  {p.name}
                </label>
              ))}
            </fieldset>
          </>
        )}
        {(kind === "deal" || kind === "editDeal") && (
          <>
            <label>
              Capital type
              <select name="type" defaultValue={entry?.kind}>
                <option>Venture</option>
                <option>Grant</option>
              </select>
            </label>
            <label>
              Amount · {office.capital.currency}
              <input name="amount" type="number" step="0.01" min="0.01" defaultValue={entry?.amount} required />
            </label>
            {note("Purpose")}
          </>
        )}
        {kind === "submit" && (
          <>
            <label>
              Decision rule and responsible participant
              <select name="rule" required defaultValue="">
                <option value="">Choose the applicable rule</option>
                {office.governance.rules.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} · {office.governance.people.find((p) => p.id === r.responsible)?.name}
                  </option>
                ))}
              </select>
            </label>
            {note("Submission evidence")}
          </>
        )}
        {kind === "decide" && (
          <>
            <p>{proposal?.diligence}</p>
            <p>
              {rule?.title} · {decision?.approvals.length} approvals recorded
            </p>
            <label>
              Participant
              <select name="actor" required defaultValue="">
                <option value="">Choose the recorded participant</option>
                {office.governance.people
                  .filter((p) => actors.includes(p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Decision
              <select required name="outcome" defaultValue="">
                <option value="">Choose a decision</option>
                <option>Approve</option>
                <option>Reject</option>
              </select>
            </label>
            {note("Decision evidence")}
            <p>Approval reserves capacity in the capital register. Payments require separate evidence.</p>
          </>
        )}
        {kind === "finish" && note("Completion evidence")}
        {kind === "resolve" && (
          <>
            <label>
              Outcome
              <select name="outcome">
                <option>Escalated</option>
                <option>Cleared</option>
              </select>
            </label>
            {note("Review evidence")}
          </>
        )}
        {kind === "agreement" && (
          <>
            {cost}
            <label>
              Notice period in days
              <input type="number" min="0" max="365" name="notice" required defaultValue="30" />
            </label>
            {reference}
          </>
        )}
        {kind === "renew" && (
          <>
            {date("New renewal date", shiftDate(agreement!.due, 365))}
            {cost}
            {reference}
          </>
        )}
        {(kind === "renew" || kind === "end") && note("Decision evidence")}
        <footer className="bh-row">
          <button type="button" className="bh-button" onClick={close}>
            Cancel
          </button>
          <button className="bh-button bh-primary" type="submit">
            Save {forms[kind]}
          </button>
        </footer>
      </form>
    );
  }
  function taskRow(t: Obligation) {
    const p = find(t.partyId);
    const linked = office.crm.deals.find((r) => r.id === t.opportunityId);
    const blocked = t.dependsOn
      ?.map((id) => work.find((w) => w.id === id))
      .filter((w) => w?.status !== "Complete");
    return (
      <article className="bh-item" key={t.id}>
        <div>
          <strong>{t.title}</strong>
          <p>
            {p && (
              <button className="bh-link" onClick={() => show(p)}>
                {p.name} ·{" "}
              </button>
            )}
            {linked && (
              <button className="bh-link" onClick={() => openDeal(linked)}>
                {linked.title} ·{" "}
              </button>
            )}
            {t.owner} · <span className={overdue(t.due) && t.status === "Open" ? "bh-late" : ""}>{t.due}</span>{" "}
            {t.meeting && t.meeting.start + " " + t.meeting.timeZone}
          </p>
          {t.evidence && <p>{t.evidence}</p>}
          {!!blocked?.length && <p>Waiting for {blocked.map((b) => b?.title).join(", ")}</p>}
        </div>
        {canWork && t.status === "Open" && !t.workflowId && !t.scenario ? (
          <button className="bh-button" disabled={!!blocked?.length} onClick={() => start("finish", t.id)}>
            Complete
          </button>
        ) : (
          <span className="bh-badge">{t.status}</span>
        )}
      </article>
    );
  }
  function reviewRow(c: Office["crm"]["checks"][number]) {
    const p = find(c.partyId);
    return (
      <article key={c.id} className="bh-item">
        <div>
          <strong>{c.title}</strong>
          <p>
            {p && (
              <button className="bh-link" onClick={() => show(p)}>
                {p.name} ·{" "}
              </button>
            )}
            {c.owner} · {c.due} · {c.status}
          </p>
          <p>{c.evidence}</p>
        </div>
        {canReview && c.status !== "Cleared" && (
          <button className="bh-button" onClick={() => start("resolve", c.id)}>
            Review
          </button>
        )}
      </article>
    );
  }
  function dealRow(d: Deal) {
    return (
      <button key={d.id} className="bh-item w-full text-left" onClick={() => openDeal(d)}>
        <span>
          <strong>{d.title}</strong>
          <small>
            {find(d.partyId)?.name} · {d.owner} · {d.due}
          </small>
        </span>
        <span>
          {money(d.amount)}
          <small>{stageOf(office, d)}</small>
        </span>
        <ArrowUpRight />
      </button>
    );
  }
  function purchaseRow(row: Expense) {
    const total = row.invoices.reduce((n, r) => n + r.amount, 0);
    let limit = "";
    try {
      const { currency, available } = operatingLimit(office, row.entity, row.due);
      limit = currency + " " + available.toLocaleString() + " available";
    } catch (e) {
      limit = String(e);
    }
    return (
      <article key={row.id} className="bh-item">
        <div>
          <strong>
            {row.title} · {row.currency} {row.amount.toLocaleString()}
          </strong>
          <p>
            {find(row.partyId)?.name} · {row.status} · {row.due.slice(0, 7)} ·{" "}
            {forecasts?.entities.find((e) => e.id === row.entity)?.name ?? row.entity}
          </p>
          <p>
            {row.requestedBy} · {gardenReference(row.reference)} · {limit}
          </p>
          {row.reviewer && (
            <p>
              {row.reviewer} · {row.evidence}
            </p>
          )}
          {row.invoices.map((i) => (
            <p key={i.reference}>
              {i.reference} · {i.amount} · {i.actor}
            </p>
          ))}
          {row.status === "Approved" && (
            <p>
              Unmatched · {row.currency} {(row.amount - total).toFixed(2)}
            </p>
          )}
        </div>
        {row.status === "Requested" &&
          (row.requestedBy === role ? (
            <small>Awaiting another reviewer</small>
          ) : (
            canDecide && (
              <button className="bh-button" onClick={() => start("authorize", row.id)}>
                Decide
              </button>
            )
          ))}
        {row.status === "Approved" && canWork && (
          <button className="bh-button" onClick={() => start("invoice", row.id)}>
            Match invoice
          </button>
        )}
      </article>
    );
  }
  function gardenReference(ref: string) {
    if (!manager) return ref;
    return (
      <a
        className="bh-link"
        href={import.meta.env.BASE_URL + "../garden/record.html?id=" + encodeURIComponent(ref)}
        target="_blank"
        rel="noreferrer"
      >
        {ref} ↗
      </a>
    );
  }
  function agreementRow(a: Office["crm"]["agreements"][number]) {
    const p = find(a.partyId);
    return (
      <article key={a.id} className="bh-item">
        <div>
          <strong>{a.title}</strong>
          <p>
            {p && (
              <button className="bh-link" onClick={() => show(p)}>
                {p.name} ·{" "}
              </button>
            )}
            {a.owner} · {money(a.annual)} per year · {a.state}
          </p>
          <p>
            Renews {a.due} · {a.notice} days’ notice · {gardenReference(a.reference)}
          </p>
        </div>
        {a.state === "Active" && canWork && (
          <div className="bh-row">
            <button className="bh-button" onClick={() => start("purchase", a.id)}>
              Request purchase
            </button>
            <button className="bh-button" onClick={() => start("renew", a.id)}>
              Renew
            </button>
            <button className="bh-button" onClick={() => start("end", a.id)}>
              End
            </button>
          </div>
        )}
      </article>
    );
  }
  function budget(d: Deal) {
    try {
      const year = Number(d.due.slice(0, 4));
      const finance = capitalFinanceInput(localStorage, office.profile, year);
      if (finance.currency !== d.currency) throw Error("Finance book and register currencies differ.");
      const totals = capitalTotals(office.capital, d.kind, year);
      const available = budgetFor(finance, d.kind) - totals.committed;
      return (
        <div className="bh-inset">
          <strong>
            {year} · {d.kind} budget
          </strong>
          <p>
            {money(available)} remaining after {money(totals.committed)} committed.
          </p>
          {stageOf(office, d) !== "Approved" && <p>After this request · {money(available - d.amount)}</p>}
        </div>
      );
    } catch (e) {
      return <p>{String(e)}</p>;
    }
  }
  function detail(p: Party) {
    const meta = details(office, p);
    const tasks = connectedWork(office, p)
      .filter((t) => !deal || t.opportunityId === deal.id)
      .sort((a, b) => a.due.localeCompare(b.due));
    const history = office.crm.events.filter((e) => (deal ? e.dealId === deal.id : e.partyId === p.id));
    const related = [...office.book.edges, ...office.crm.links].filter((e) => e.from === p.id || e.to === p.id);
    const cursor = records.findIndex((r) => r.p.id === p.id);
    const pendingDeal = deal && stageOf(office, deal) === "In review";
    const open = deal && stages.slice(0, 3).includes(stageOf(office, deal));
    return (
      <div className="bh-detail">
        {!deal && cursor >= 0 && (
          <div className="bh-row">
            <small>
              {cursor + 1} of {records.length}
            </small>
            <button
              aria-label="Previous record"
              disabled={cursor === 0}
              onClick={() => show(records[cursor - 1].p)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next record"
              disabled={cursor + 1 === records.length}
              onClick={() => show(records[cursor + 1].p)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
        <div className="bh-row">
          <Avatar party={p} />
          <div>
            <h2>{deal?.title ?? p.name}</h2>
            <p>
              {deal ? (
                <button className="bh-link" onClick={() => show(p)}>
                  {p.name}
                </button>
              ) : (
                p.role
              )}{" "}
              · {deal?.owner ?? meta.owner}
            </p>
          </div>
          {(!deal || (open && canWork)) && (
            <button
              className="bh-icon ml-auto"
              aria-label="Edit record"
              onClick={() => start(deal ? "editDeal" : isCompany(p) ? "company" : "person", deal?.id ?? p.id)}
            >
              <Pencil />
            </button>
          )}
        </div>
        {deal ? (
          <>
            <div className="bh-row">
              <h2>{money(deal.amount)}</h2>
              <span className="bh-badge">{stageOf(office, deal)}</span>
              <span>{deal.due}</span>
            </div>
            <p>{deal.purpose}</p>
            {role !== "Legal Counsel" && budget(deal)}
            {open && canWork && (
              <div className="bh-row">
                <select
                  aria-label="Stage"
                  value={deal.stage}
                  onChange={(e) =>
                    commit((o) =>
                      moveDeal(o, o.crm.deals.find((d) => d.id === deal.id)!, e.target.value as Stage, role),
                    )
                  }
                >
                  {stages.slice(0, 3).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button className="bh-button bh-primary" onClick={() => start("submit", deal.id)}>
                  Request approval
                </button>
              </div>
            )}
            {pendingDeal && canDecide && (
              <button className="bh-button bh-primary" onClick={() => start("decide", deal.id)}>
                Record decision
              </button>
            )}
            {proposal && (
              <p>
                {proposal.status} · {decision?.approvals.length ?? 0}{" "}
                {decision?.approvals.length === 1 ? "approval" : "approvals"} ·{" "}
                {proposal.ruleId || proposal.source}
              </p>
            )}
            {routeAllowed("/office/philanthropy") && (
              <Link className="bh-link" to="/office/philanthropy">
                The Counting House · Capital register ↗
              </Link>
            )}
          </>
        ) : (
          <>
            <div className="bh-inset">
              <span className="bh-badge">{kindLabel[p.kind]}</span>
              {meta.companyId && find(meta.companyId) ? (
                <button className="bh-link" onClick={() => show(find(meta.companyId)!)}>
                  {companyOf(p)}
                </button>
              ) : (
                <p>{p.organisation}</p>
              )}
              {meta.email && (
                <a className="bh-row" href={"mailto:" + meta.email}>
                  <Mail />
                  {meta.email}
                </a>
              )}
              {meta.phone && (
                <a className="bh-row" href={"tel:" + meta.phone}>
                  <Phone />
                  {meta.phone}
                </a>
              )}
              <p>{meta.tags}</p>
              <p>
                {p.source ?? "Relationship book"} · Last interaction {latest(office, p) ?? "unrecorded"}
              </p>
              {p.module === "Compliance" && routeAllowed("/office/review") && (
                <Link className="bh-link" to="/office/review">
                  The Garden · Review &amp; sign-off ↗
                </Link>
              )}
              {(p.module === "Entity management" || p.module === "Family governance") &&
                routeAllowed("/office/business") && (
                  <Link className="bh-link" to="/office/business">
                    The Garden · Governance &amp; succession ↗
                  </Link>
                )}
              {p.module === "Investment pipeline" && routeAllowed("/office/finance") && (
                <Link className="bh-link" to="/office/finance">
                  The Counting House · Finance ↗
                </Link>
              )}
            </div>
            {isCompany(p) &&
              parties
                .filter((q) => details(office, q).companyId === p.id)
                .map((q) => (
                  <button key={q.id} className="bh-row" onClick={() => show(q)}>
                    <Avatar party={q} />
                    {q.name}
                  </button>
                ))}
          </>
        )}
        <div className="bh-row">
          <button className="bh-button" onClick={() => start("note")}>
            Add note
          </button>
          {canWork && (
            <>
              <button className="bh-button" onClick={() => start("task")}>
                Add task
              </button>
              <button className="bh-button" onClick={() => start("meeting")}>
                Book meeting
              </button>
            </>
          )}
          {!deal && (
            <>
              <button className="bh-button" onClick={() => start("link")}>
                Link record
              </button>
              <button className="bh-button" onClick={() => start("review")}>
                Open review
              </button>
              {canWork && (
                <>
                  <button className="bh-button" onClick={() => start("deal")}>
                    New opportunity
                  </button>
                  <button className="bh-button" onClick={() => start("agreement")}>
                    New contract
                  </button>
                </>
              )}
            </>
          )}
        </div>
        <h3>Tasks & meetings · {tasks.length}</h3>
        {tasks.map(taskRow)}
        {office.crm.checks.some((c) => c.partyId === p.id) && (
          <>
            <h3>Reviews</h3>
            {office.crm.checks.filter((c) => c.partyId === p.id).map(reviewRow)}
          </>
        )}
        {office.links.documents
          .filter((d) =>
            d.target === "person"
              ? !!p.personId && d.targetId === p.personId
              : d.target === "hr"
                ? p.id === "hr:" + d.targetId
                : tasks.some((t) => t.id === d.targetId),
          )
          .map((d) => (
            <details key={d.id}>
              <summary>{d.title}</summary>
              <p>{d.note}</p>
            </details>
          ))}
        {!deal && (
          <>
            <h3>Relationships</h3>
            {related.map((e) => {
              const other = find(e.from === p.id ? e.to : e.from);
              return (
                other && (
                  <button key={e.id} className="bh-row" onClick={() => show(other)}>
                    <Avatar party={other} />
                    {other.name}
                    <small>
                      {e.from === p.id ? "→" : "←"} {e.label}
                    </small>
                  </button>
                )
              );
            })}
            <h3>Opportunities & contracts</h3>
            {office.crm.deals.filter((d) => d.partyId === p.id).map(dealRow)}
            {office.crm.agreements.filter((a) => a.partyId === p.id).map(agreementRow)}
            {access && expenses.filter((e) => e.partyId === p.id).map(purchaseRow)}
            {office.book.entries
              .filter((r) => r.partyId === p.id && r.module !== "Compliance")
              .map((r) => (
                <details key={r.id}>
                  <summary>{r.title}</summary>
                  <p>{r.detail}</p>
                </details>
              ))}
          </>
        )}
        <h3>Activity · {history.length}</h3>
        {history.map((e) => (
          <div className="bh-event" key={e.id}>
            <strong>{e.kind}</strong>
            <p>{e.body}</p>
            <small>
              {office.governance.people.find((p) => p.id === e.author)?.name ?? e.author} ·{" "}
              {new Date(e.at).toLocaleString("en-GB")}
            </small>
          </div>
        ))}
        {!deal && (
          <button
            className="bh-link"
            onClick={async () => {
              if (
                !meta.archived &&
                !(await confirmAction(
                  "Hide " + p.name + " from active views? Their history and obligations stay in the office.",
                  "Archive",
                ))
              )
                return;
              if (commit((o) => setDetails(o, { ...meta, archived: !meta.archived }))) close();
            }}
          >
            {meta.archived ? "Restore record" : "Archive record"}
          </button>
        )}
      </div>
    );
  }
  function sort(key: string) {
    update({ sort: key, descending: view.sort === key && !view.descending });
  }
  const fieldNames = view.fields.filter(
    (k) => columns.includes(k) && !(section === "Companies" && k === "Company"),
  );
  function exportRows() {
    const quote = (value: string) =>
      '"' + (/^[=+@\-\t\r]/.test(value) ? "'" : "") + value.replaceAll('"', '""') + '"';
    const fields = ["Name", ...fieldNames];
    const lines = [fields, ...active.map((row) => fields.map((field) => row.values[field]))];
    const url = URL.createObjectURL(
      new Blob([lines.map((row) => row.map(quote).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = section + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function table() {
    return (
      <>
        {active.length > 0 && (
          <div className="bh-row bh-bulk">
            <strong>{active.length} selected</strong>
            <select
              aria-label="Assign selected records"
              value=""
              onChange={(e) => {
                const owner = e.target.value;
                if (
                  owner &&
                  commit((o) =>
                    active.forEach(({ p, meta }) => {
                      setDetails(o, { ...meta, owner });
                      log(o, p.id, role, "Assigned", owner);
                    }),
                  )
                )
                  setSelected([]);
              }}
            >
              <option value="">Assign owner…</option>
              {owners.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <button className="bh-button" onClick={exportRows}>
              Export selected CSV
            </button>
            <button className="bh-link" onClick={() => setSelected([])}>
              Clear
            </button>
          </div>
        )}
        <div className="bh-mobile-list">
          {records.map(({ p, meta, values }) => (
            <button key={p.id} className="bh-item" aria-label={"Open " + p.name} onClick={() => show(p)}>
              <Avatar party={p} />
              <span>
                <strong>{p.name}</strong>
                <small>{values.Company || p.role}</small>
                <small>
                  {values.Role} · {meta.owner}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
        <div className="bh-scroll">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Select visible records"
                    checked={!!records.length && active.length === records.length}
                    onChange={(e) => setSelected(e.target.checked ? records.map((r) => r.p.id) : [])}
                  />
                </th>
                {["Name", ...fieldNames].map((k) => (
                  <th key={k}>
                    <button className="bh-row" onClick={() => sort(k)}>
                      {k}
                      {view.sort === k && (view.descending ? <ArrowDown /> : <ArrowUp />)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map(({ p, values, meta }) => (
                <tr key={p.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={"Select " + p.name}
                      checked={selected.includes(p.id)}
                      onChange={(e) => {
                        const range = (e.nativeEvent as MouseEvent).shiftKey
                          ? getRecordIdsBetween({
                              recordIds: records.map((r) => r.p.id),
                              firstRecordId: anchor.current,
                              secondRecordId: p.id,
                            })
                          : [];
                        const ids = range.length ? range : [p.id];
                        setSelected(
                          e.target.checked
                            ? [...new Set([...selected, ...ids])]
                            : selected.filter((id) => !ids.includes(id)),
                        );
                        anchor.current = p.id;
                      }}
                    />
                  </td>
                  <td>
                    <div className="bh-row">
                      <button className="bh-row bh-name" onClick={() => show(p)}>
                        <Avatar party={p} />
                        <span>
                          {p.name}
                          <small className="bh-kind" aria-hidden>
                            {kindLabel[p.kind]}
                          </small>
                        </span>
                      </button>
                      <button
                        aria-label={"Star " + p.name}
                        aria-pressed={meta.favorite}
                        className="bh-star"
                        onClick={() => commit((o) => setDetails(o, { ...meta, favorite: !meta.favorite }))}
                      >
                        <Star fill={meta.favorite ? "currentColor" : "none"} />
                      </button>
                    </div>
                  </td>
                  {fieldNames.map((k) => (
                    <td key={k}>
                      {k === "Owner" ? (
                        <span className="bh-badge">{meta.owner}</span>
                      ) : k === "Company" && find(meta.companyId) ? (
                        <button className="bh-link" onClick={() => show(find(meta.companyId)!)}>
                          {values[k]}
                        </button>
                      ) : (
                        <span className={k === "Next action" && values[k] && overdue(values[k]) ? "bh-late" : ""}>
                          {values[k] || "—"}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!records.length && empty}
      </>
    );
  }
  function pipeline() {
    if (!view.board)
      return (
        <>
          {deals.map(dealRow)}
          {!deals.length && empty}
        </>
      );
    const finished = deals.filter((d) => ["Approved", "Declined"].includes(stageOf(office, d)));
    const lanes = closed ? stages.slice(4) : stages.slice(0, 4);
    return (
      <>
        <div className="bh-row bh-switch">
          <button aria-pressed={!closed} onClick={() => setClosed(false)}>
            Active · {deals.length - finished.length}
          </button>
          <button aria-pressed={closed} onClick={() => setClosed(true)}>
            Decided · {finished.length}
          </button>
        </div>
        <div className="bh-board">
          {lanes.map((stage, i) => {
            const entries = deals.filter((d) => stageOf(office, d) === stage);
            const drop = (target?: string) => {
              if (!drag || !canWork) return;
              commit((o) => moveDeal(o, o.crm.deals.find((d) => d.id === drag)!, stage, role, target));
              setDrag("");
            };
            return (
              <section
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  drop();
                }}
              >
                <div className="bh-row">
                  <span className="bh-badge" data-tone={i % 4}>
                    <CircleDot />
                    {stage}
                  </span>
                  <small>{entries.length}</small>
                </div>
                <p>{money(entries.reduce((sum, d) => sum + d.amount, 0))}</p>
                {entries.map((d) => (
                  <button
                    key={d.id}
                    className="bh-card"
                    draggable={canWork}
                    onDragStart={(e) => {
                      setDrag(d.id);
                      e.dataTransfer.setData("text/plain", d.id);
                    }}
                    onDragEnd={() => setDrag("")}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      drop(d.id);
                    }}
                    onClick={() => openDeal(d)}
                  >
                    <strong>{d.title}</strong>
                    <span>{money(d.amount)}</span>
                    <span className="bh-row">
                      {find(d.partyId) && <Avatar party={find(d.partyId)!} />}
                      {find(d.partyId)?.name}
                    </span>
                    <small>
                      {office.governance.people.find((p) => p.id === d.owner)?.name ?? d.owner} · {d.due}
                    </small>
                  </button>
                ))}
                {i === 0 && !closed && canWork && (
                  <button className="bh-button w-full" onClick={() => start("deal")}>
                    <Plus />
                    New opportunity
                  </button>
                )}
              </section>
            );
          })}
        </div>
      </>
    );
  }
  const [defaultAction, addLabel]: [FormKind, string] =
    section === "Companies"
      ? ["company", "New company"]
      : section === "Pipeline"
        ? ["deal", "New opportunity"]
        : section === "Inbox"
          ? ["review", "New review"]
          : section === "Contracts"
            ? ["agreement", "New contract"]
            : section === "Work"
              ? ["task", "New task"]
              : ["person", "New person"];
  const activeWork = work
    .filter((t) => {
      if (t.scenario || !matches(t.title, t.owner, t.entity, t.task?.project, t.due)) return false;
      const diary = t.id.startsWith("office-diary-");
      if (view.filter === "Year diary") return diary;
      // Keep the long illustrative diary off Open/Mine/etc.; All still shows everything.
      if (diary && view.filter !== "All") return false;
      return (
        view.filter === "All" ||
        (view.filter === "Mine" && t.owner === role) ||
        view.filter === t.status ||
        (view.filter === "Overdue" && t.status === "Open" && overdue(t.due))
      );
    })
    .sort((a, b) => a.due.localeCompare(b.due));
  const contracts = o.crm.agreements.filter((a) => matches(a.title, a.owner, a.reference, find(a.partyId)?.name));
  const listViews = o.crm.views.filter((v) => v.section === section);
  const houseLinks = [
    routeAllowed("/office/constitution") && { to: "/office/constitution", label: "The Garden · Charter" },
    routeAllowed("/office/review") && { to: "/office/review", label: "The Garden · Review" },
    routeAllowed("/office/finance") && { to: "/office/finance", label: "The Counting House · Finance" },
    routeAllowed("/office/overview") && { to: "/office/overview", label: "The Counting House · Stewardship" },
  ].filter(Boolean) as { to: string; label: string }[];
  const mapParties = parties.filter(
    (p) =>
      !details(office, p).archived &&
      (mapKind === "all" || p.kind === mapKind) &&
      matches(p.name, p.role, p.organisation, kindLabel[p.kind], details(office, p).tags),
  );
  const mapEdges = [...office.book.edges, ...office.crm.links].filter((e) => {
    const from = find(e.from);
    const to = find(e.to);
    return from && to && mapParties.some((p) => p.id === from.id || p.id === to.id);
  });
  const openGoals = office.links.goals.filter((g) => g.status === "Open");
  function relationshipMap() {
    const groups = (["family", "advisor", "employee", "institution", "entity"] as const)
      .map((kind) => ({ kind, rows: mapParties.filter((p) => p.kind === kind) }))
      .filter((g) => g.rows.length);
    return (
      <div className="bh-content">
        <p className="bh-lede">
          One relationship book for the office. Edges are views of kinship and introductions — they do not copy finance or charter text.
        </p>
        <div className="bh-row bh-switch" role="group" aria-label="Filter map by record kind">
          <button type="button" aria-pressed={mapKind === "all"} onClick={() => setMapKind("all")}>
            All · {parties.filter((p) => !details(office, p).archived).length}
          </button>
          {(["family", "advisor", "employee", "institution", "entity"] as const).map((kind) => (
            <button key={kind} type="button" aria-pressed={mapKind === kind} onClick={() => setMapKind(kind)}>
              {kindLabel[kind]} · {parties.filter((p) => p.kind === kind && !details(office, p).archived).length}
            </button>
          ))}
        </div>
        <div className="bh-map">
          {!groups.length && empty}
          {groups.map((group) => (
            <section key={group.kind} className="bh-map-group">
              <h3>{kindLabel[group.kind]}</h3>
              <div className="bh-map-nodes">
                {group.rows.map((p) => {
                  const meta = details(office, p);
                  const degree = mapEdges.filter((e) => e.from === p.id || e.to === p.id).length;
                  return (
                    <button key={p.id} type="button" className="bh-map-node" onClick={() => show(p)}>
                      <Avatar party={p} />
                      <span>
                        <strong>{p.name}</strong>
                        <small>
                          {p.role || meta.tags || "—"} · {degree} link{degree === 1 ? "" : "s"}
                        </small>
                      </span>
                      <span className="bh-badge">{meta.owner}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        <h3>Links · {mapEdges.length}</h3>
        <div className="bh-map-edges">
          {mapEdges.map((e) => {
            const from = find(e.from);
            const to = find(e.to);
            if (!from || !to) return null;
            return (
              <article key={e.id} className="bh-item">
                <div className="bh-row">
                  <button type="button" className="bh-row bh-link" onClick={() => show(from)}>
                    <Avatar party={from} />
                    {from.name}
                  </button>
                  <span className="bh-badge">{e.label}</span>
                  <button type="button" className="bh-row bh-link" onClick={() => show(to)}>
                    <Avatar party={to} />
                    {to.name}
                  </button>
                </div>
              </article>
            );
          })}
          {!mapEdges.length && empty}
        </div>
      </div>
    );
  }
  return (
    <div className="bh">
      <header className="bh-row bh-heading">
        <h1>Birdhouse</h1>
        <span className="bh-divider" />
        <span>{section}</span>
        <div className="ml-auto bh-row">
          {(section === "Pipeline" || section === "Contracts") && <CurrencyPicker source={o.capital.currency} />}
          {(canWork || isDirectory || section === "Inbox") &&
            section !== "Files" &&
            section !== "Members" &&
            section !== "Budget" &&
            section !== "Map" && (
            <button type="button" className="bh-button bh-primary" onClick={() => start(defaultAction)}>
              <Plus />
              {addLabel}
            </button>
          )}
        </div>
      </header>
      <p className="bh-role">{roleRelationshipBrief[role] ?? "Shared office records for this login."}</p>
      {houseLinks.length > 0 && (
        <nav className="bh-houses" aria-label="Linked office houses">
          {houseLinks.map((link) => (
            <Link key={link.to} className="bh-house" to={link.to}>
              {link.label} ↗
            </Link>
          ))}
        </nav>
      )}
      <nav className="bh-tabs" aria-label="Birdhouse workspaces">
        {labels.map((k) => {
          const Icon = sections[k];
          return (
            <button key={k} aria-label={k} aria-pressed={section === k} onClick={() => go(k)}>
              <Icon />
              {k}
              {k === "Inbox" && !!totalInbox && <span className="bh-count">{totalInbox}</span>}
            </button>
          );
        })}
      </nav>
      <div className="bh-toolbar bh-row">
        <label className="bh-search bh-row">
          <Search />
          <input
            aria-label="Search records"
            value={view.query}
            onChange={(e) => update({ query: e.target.value })}
            placeholder={"Search " + section.toLowerCase()}
          />
        </label>
        {(isDirectory || section === "Work") && (
          <select
            aria-label="Filter records"
            value={view.filter}
            onChange={(e) => update({ filter: e.target.value })}
          >
            {(isDirectory
              ? ["All", "Mine", "Starred", "Overdue", "Quiet 90 days", "Archived"]
              : ["Open", "Mine", "Overdue", "Complete", "Cancelled", "Year diary", "All"]
            ).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
        {isDirectory && (
          <details className="bh-fields">
            <summary className="bh-button">
              <SlidersHorizontal />
              Fields
            </summary>
            <div>
              {columns.map((k) => (
                <label className="bh-row" key={k}>
                  <input
                    type="checkbox"
                    aria-label={"Show " + k}
                    checked={view.fields.includes(k)}
                    onChange={(e) =>
                      update({
                        fields: e.target.checked ? [...view.fields, k] : view.fields.filter((f) => f !== k),
                      })
                    }
                  />
                  {k}
                </label>
              ))}
            </div>
          </details>
        )}
        {section === "Pipeline" && (
          <button className="bh-button" onClick={() => update({ board: !view.board })}>
            {view.board ? <List /> : <Columns3 />}
            {view.board ? "List" : "Board"}
          </button>
        )}
        {listViews.length > 0 && (
          <select
            aria-label="Saved views"
            value={view.name}
            onChange={(e) => {
              setSaved(listViews.find((v) => v.name === e.target.value) ?? workDefault(section));
              setSelected([]);
            }}
          >
            <option value="">Default view</option>
            {listViews.map((v) => (
              <option key={v.name}>{v.name}</option>
            ))}
          </select>
        )}
        <button className="bh-button" onClick={() => start("view")}>
          <Bookmark />
          Save view
        </button>
        {isDirectory && <small className="ml-auto">{records.length} records</small>}
      </div>
      {message && !form && <p role="status">{message}</p>}
      {error && !person && !form && <p role="alert">{error}</p>}
      {isDirectory && table()}
      {section === "Map" && relationshipMap()}
      {section === "Pipeline" && pipeline()}
      {section === "Inbox" && (
        <div className="bh-content">
          <h3>Capital decisions</h3>
          {pending.filter((d) => matches(d.title, d.owner)).map(dealRow)}
          {!pending.length && <p className="bh-empty" role="status">No capital proposals waiting. New pipeline deals land here for review.</p>}
          {access && (
            <>
              <h3>Supplier approvals</h3>
              {expenses
                .filter((e) => e.status === "Requested" && matches(e.title, e.reference, find(e.partyId)?.name))
                .map(purchaseRow)}
            </>
          )}
          <h3>Relationship reviews</h3>
          {reviews.filter((c) => matches(c.title, c.owner, find(c.partyId)?.name)).map(reviewRow)}
          <details>
            <summary>Cleared reviews</summary>
            {o.crm.checks.filter((c) => c.status === "Cleared" && matches(c.title, c.evidence)).map(reviewRow)}
          </details>
        </div>
      )}
      {section === "Work" && (
        <div className="bh-content">
          <div className="bh-row">
            <h3>Office agenda</h3>
            {canWork && (
              <Link to="/office" className="bh-link">
                Calendar ↗
              </Link>
            )}
            {canWork && (
              <Link to="/office/tasks" className="bh-link">
                Projects & staff ↗
              </Link>
            )}
          </div>
          {!!openGoals.length && (
            <>
              <h3>Milestones · {openGoals.length} open</h3>
              <p className="bh-lede">
                Goals point at the house that holds the figures. Completing linked tasks closes the milestone — balances stay in Counting House or Garden.
              </p>
              <div className="bh-goal-grid">
                {openGoals.map((goal) => {
                  const linked = work.filter((t) => t.goalId === goal.id && t.status !== "Cancelled");
                  const done = linked.filter((t) => t.status === "Complete").length;
                  return (
                    <article key={goal.id} className="bh-inset">
                      <strong>{goal.title}</strong>
                      <p>
                        {goal.entity} · due {goal.targetDate} · {done}/{linked.length || "—"} linked
                      </p>
                      {routeAllowed(goal.sourceRoute) ? (
                        <Link className="bh-link" to={goal.sourceRoute}>
                          Open {goalRouteLabel(goal.sourceRoute)} ↗
                        </Link>
                      ) : (
                        <small>
                          {goalRouteLabel(goal.sourceRoute)} is not open for this role — switch in Account, or stay with Birdhouse work.
                        </small>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
          <div className="bh-row">
            {[...new Set(activeWork.map((t) => t.task?.project).filter(Boolean))].map((name) => {
              const tasks = work.filter((w) => w.task?.project === name && !w.scenario);
              return (
                <button key={name} className="bh-inset" onClick={() => update({ query: name! })}>
                  {name} · {projectProgress(tasks, "Task Completion")}% resolved
                </button>
              );
            })}
          </div>
          {activeWork.map(taskRow)}
          {!activeWork.length && empty}
        </div>
      )}
      {section === "Contracts" && (
        <div className="bh-content">
          <h3>
            {money(contracts.filter((a) => a.state === "Active").reduce((n, a) => n + a.annual, 0))} annual fees ·{" "}
            {currency}
          </h3>
          {contracts.map(agreementRow)}
          {!contracts.length && <p>No contracts in this view.</p>}
          {access && (
            <>
              <div className="bh-row">
                <h3>Supplier orders</h3>
                {canWork && (
                  <button className="bh-button" onClick={() => start("purchase")}>
                    Request purchase
                  </button>
                )}
              </div>
              <p>
                Matching records invoice evidence against authorised spend. The accounting system holds payments.
              </p>
              {expenses
                .filter((e) => matches(e.title, e.reference, e.status, find(e.partyId)?.name))
                .map(purchaseRow)}
            </>
          )}
        </div>
      )}
      {section === "Files" && (() => {
        const docs = o.links.documents.filter((d) => matches(d.title, d.note, d.target, d.targetId));
        const taskOptions = work.filter((t) => !t.meeting && !t.scenario);
        const targetOptions =
          fileTarget === "hr"
            ? o.links.employees.map((row) => ({ id: row.id, label: row.name }))
            : fileTarget === "task"
              ? taskOptions.map((row) => ({ id: row.id, label: row.title }))
              : o.governance.people.map((row) => ({ id: row.id, label: row.name }));
        return (
          <div className="bh-content">
            <p className="text-sm text-muted-foreground">
              Evidence notes stay with the office records. They do not upload binary files or call a document service.
            </p>
            {docs.map((d) => {
              const label =
                d.target === "hr"
                  ? o.links.employees.find((e) => e.id === d.targetId)?.name
                  : d.target === "task"
                    ? work.find((t) => t.id === d.targetId)?.title
                    : o.governance.people.find((p) => p.id === d.targetId)?.name;
              return (
                <article key={d.id} className="bh-inset">
                  <strong>{d.title}</strong>
                  <p>{d.note}</p>
                  <small>
                    {d.target} · {label ?? d.targetId}
                  </small>
                </article>
              );
            })}
            {!docs.length && empty}
            {canWork && (
              <form
                className="bh-inset bh-form grid gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const targetId = fileTargetId || targetOptions[0]?.id || "";
                  if (
                    !commit((draft) => {
                      draft.links.documents.push({
                        id: uid(),
                        title: fileTitle.trim(),
                        note: fileNote.trim(),
                        target: fileTarget,
                        targetId,
                      });
                    })
                  )
                    return;
                  setFileTitle("");
                  setFileNote("");
                  say("Evidence note saved.");
                }}
              >
                <h3>Add evidence note</h3>
                <label>
                  Title
                  <input aria-label="Evidence title" value={fileTitle} onChange={(e) => setFileTitle(e.target.value)} required />
                </label>
                <label>
                  Attach to
                  <select
                    aria-label="Evidence target type"
                    value={fileTarget}
                    onChange={(e) => {
                      setFileTarget(e.target.value as "person" | "task" | "hr");
                      setFileTargetId("");
                    }}
                  >
                    <option value="person">Family member</option>
                    <option value="task">Task</option>
                    <option value="hr">Staff record</option>
                  </select>
                </label>
                <label>
                  Record
                  <select aria-label="Evidence target" value={fileTargetId} onChange={(e) => setFileTargetId(e.target.value)} required>
                    <option value="">Choose a record</option>
                    {targetOptions.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Note
                  <textarea aria-label="Evidence note" value={fileNote} onChange={(e) => setFileNote(e.target.value)} required rows={3} />
                </label>
                <button type="submit" className="bh-button bh-primary">
                  Save evidence note
                </button>
              </form>
            )}
          </div>
        );
      })()}
      {section === "Members" && (
        <div className="bh-content">
          <p className="bh-lede">
            Workspace members are the family register and the operating-company staff. Login roles gate Birdhouse tabs and nav; they are not a second people database.
          </p>
          <h3>Login access · this session</h3>
          <article className="bh-inset">
            <strong>{role}</strong>
            <p>{roleRelationshipBrief[role]}</p>
            <p>Open tabs: {labels.join(" · ")}</p>
            <small>
              {canWork ? "Can create work and contracts. " : "Read-focused on work creation. "}
              {canReview ? "Can clear relationship reviews. " : ""}
              {canDecide ? "Can decide capital and supplier requests." : "Cannot finalise board decisions."}
            </small>
          </article>
          <h3>Family register</h3>
          <div className="bh-member-grid">
            {o.governance.people
              .filter((p) => matches(p.name, p.role, p.relationship))
              .map((p) => {
                const party = parties.find((row) => row.personId === p.id || row.id === p.id);
                return (
                  <article key={p.id} className="bh-inset">
                    <strong>{p.name}</strong>
                    <p>
                      {p.role} · generation {p.generation}
                    </p>
                    <small>
                      Ownership {p.ownership}% · voting {p.voting}% · {p.relationship}
                    </small>
                    {party && (
                      <button type="button" className="bh-link" onClick={() => show(party)}>
                        Open relationship card ↗
                      </button>
                    )}
                  </article>
                );
              })}
          </div>
          <h3>Operating-company staff</h3>
          <div className="bh-member-grid">
            {o.links.employees
              .filter((e) => matches(e.name, e.designation, e.company, e.category))
              .map((e) => {
                const party = parties.find((row) => row.id === "hr:" + e.id);
                return (
                  <article key={e.id} className="bh-inset">
                    <strong>{e.name}</strong>
                    <p>
                      {e.designation} · {e.company}
                    </p>
                    <small>
                      {e.status} · {e.category}
                    </small>
                    {party && (
                      <button type="button" className="bh-link" onClick={() => show(party)}>
                        Open relationship card ↗
                      </button>
                    )}
                  </article>
                );
              })}
          </div>
          {!o.governance.people.length && !o.links.employees.length && empty}
          {canWork && (
            <Link to="/office/tasks" className="bh-link">
              Edit staff on Projects &amp; staff ↗
            </Link>
          )}
        </div>
      )}
      {section === "Budget" && (() => {
        let book: ReturnType<typeof financeBookSchema.parse> | null = null;
        let bookError = "";
        try {
          const raw = o.raw.get(o.keys.finance);
          if (raw) book = financeBookSchema.parse(JSON.parse(raw));
        } catch (e) {
          bookError = e instanceof Error ? e.message : "Unreadable finance book.";
        }
        const rows = (book?.forecast ?? []).filter((row) => {
          const name = book?.entities.find((e) => e.id === row.entity)?.name ?? row.entity;
          return matches(row.entity, name, row.month, row.currency);
        });
        const byEntity = [...new Set(rows.map((row) => row.entity))];
        return (
          <div className="bh-content">
            <p className="text-sm text-muted-foreground">
              Operating forecast from the saved finance book. Supplier requests consume this headroom; the accounting system still holds the payments.
            </p>
            {bookError && <p role="alert">{bookError}</p>}
            {!book && !bookError && <p>Save a statement book before reading the operating forecast.</p>}
            {byEntity.map((entity) => {
              const entityRows = rows.filter((row) => row.entity === entity);
              const entityName = book?.entities.find((e) => e.id === entity)?.name ?? entity;
              const operating = entityRows.reduce((n, row) => n + row.operating, 0);
              const reserved = expenses
                .filter((e) => e.entity === entity && ["Matched", "Approved"].includes(e.status))
                .reduce((n, e) => n + e.amount, 0);
              return (
                <article key={entity} className="bh-inset">
                  <strong>{entityName}</strong>
                  <p>
                    Operating budget {money(operating)} · reserved supplier spend {money(reserved)}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm" aria-label={entity + " forecast"}>
                      <thead>
                        <tr>
                          {["Month", "Receipts", "Operating", "Capex", "Distributions", "Reserve"].map((label) => (
                            <th key={label}>{label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {entityRows.map((row) => (
                          <tr key={row.month}>
                            <td>{row.month}</td>
                            <td>{money(row.receipts)}</td>
                            <td>{money(row.operating)}</td>
                            <td>{money(row.capex)}</td>
                            <td>{money(row.distributions)}</td>
                            <td>{money(row.reserve)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              );
            })}
            {book && !rows.length && empty}
            <Link to="/office/finance" className="bh-link">
              Open Capital &amp; liquidity ↗
            </Link>
          </div>
        );
      })()}
      {(form || person) && (
        <Drawer
          title={
            form ? forms[form.kind] : deal ? "Opportunity" : person && isCompany(person) ? "Company" : "Person"
          }
          close={close}
        >
          {error && <p role="alert">{error}</p>}
          {form ? formContent(form) : person && detail(person)}
        </Drawer>
      )}
    </div>
  );
}

export function RelationshipSignOff() {
  const { office, problem } = useOfficeRecords();
  if (!office) return <p role="alert">{problem}</p>;
  const checks = office.crm.checks.filter((c) => c.status !== "Cleared");
  return (
    <section>
      <h2>Relationship reviews · {checks.length} open</h2>
      {checks.map((c) => (
        <p key={c.id}>
          {c.title} · {c.owner} · {c.due}
        </p>
      ))}
      <Link className="underline" to={route + "?view=Inbox"}>
        Review in Birdhouse ↗
      </Link>
    </section>
  );
}
export default function RelationshipPage() {
  useEffect(() => {
    document.title = "Birdhouse · Golden Bird Family Office";
  }, []);
  return (
    <main className="bh-main">
      <RelationshipWorkspace />
    </main>
  );
}
