import { expenseSchema } from "./birdhouse-purchasing";
import { z } from "zod";
import { governanceKey, governanceSchema, readGovernance, transitionDecision } from "./governance-model";
import {
  annualOfficeDiary,
  dateOnly,
  decodeOperations,
  initialOperations,
  operationsKey,
  sampleFamilyMeetings,
  shiftDate,
  validDate,
  type Obligation,
} from "./operations-model";
import {
  capitalKey,
  capitalSchema,
  initialCapital,
  proposeCapital,
  transitionCapital,
} from "./operations-capital";
import { capitalFinanceInput } from "./operations-financial-input";
import { decodeStewardship, seedStewardship, stewardshipKey, reconcileGoals } from "./office-stewardship-model";
import {
  decodeRelationshipBook,
  relationshipKey,
  seedRelationshipBook,
  type CrmParty,
} from "./relationship-crm-model";
import { enforcePolicy, policyKey, readEffectivePolicy } from "./policy-engine";
import { writeOffice } from "./office-write";
import { computeNewPositionOfDraggedRecord } from "./twenty-position";

const id = z.string().trim().min(1).max(200);
const text = z.string().trim().min(1).max(2000);
const day = z.string().refine(validDate, "Choose a valid date.");
const event = z.object({
  id,
  partyId: id,
  at: z.string().datetime(),
  author: id,
  kind: id,
  body: text,
  dealId: id.optional(),
});
export const stages = ["Sourcing", "Screening", "Diligence", "In review", "Approved", "Declined"] as const;
export type Stage = (typeof stages)[number];
const dealSchema = z.object({
  id,
  title: id,
  partyId: id,
  owner: id,
  purpose: text,
  amount: z.number().finite().positive().max(1e12),
  due: day,
  stage: z.enum(stages),
  position: z.number().finite(),
  kind: z.enum(["Venture", "Grant"]),
  currency: z.enum(["GBP", "USD", "EUR"]),
});
const view = z.object({
  name: id,
  section: id,
  filter: z.string(),
  query: z.string(),
  sort: id,
  descending: z.boolean(),
  fields: z.array(id),
  board: z.boolean(),
});
const check = z.object({
  id,
  partyId: id,
  title: id,
  due: day,
  owner: id,
  status: z.enum(["Open", "Cleared", "Escalated"]),
  evidence: z.string().max(2000),
});
const agreement = z.object({
  id,
  partyId: id,
  title: id,
  owner: id,
  due: day,
  annual: z.number().finite().nonnegative(),
  notice: z.number().int().min(0).max(365),
  currency: id,
  state: z.enum(["Active", "Ended"]),
  reference: text,
});
export const crmSchema = z
  .object({
    version: z.literal(1),
    expenses: z.array(expenseSchema).default([]),
    profiles: z.array(
      z.object({
        id,
        email: z.union([z.literal(""), z.string().email()]),
        phone: z.string().max(80),
        owner: id,
        companyId: z.string(),
        tags: z.string().max(250),
        favorite: z.boolean(),
        archived: z.boolean(),
      }),
    ),
    links: z.array(z.object({ id, from: id, to: id, label: id })),
    deals: z.array(dealSchema),
    checks: z.array(check),
    events: z.array(event),
    views: z.array(view),
    agreements: z.array(agreement),
  })
  .superRefine((crm, ctx) => {
    for (const rows of [
      crm.deals,
      crm.profiles,
      crm.checks,
      crm.events,
      crm.links,
      crm.expenses,
      crm.agreements,
    ]) {
      if (new Set(rows.map((row) => row.id)).size !== rows.length)
        ctx.addIssue({ code: "custom", message: "Duplicate CRM record." });
    }
    const invoiceRefs = crm.expenses.flatMap((e) =>
      e.invoices.map((i) => JSON.stringify([e.partyId, i.reference.toLowerCase()])),
    );
    if (new Set(invoiceRefs).size !== invoiceRefs.length)
      ctx.addIssue({ code: "custom", message: "Repeated supplier invoice." });
    for (const row of crm.checks)
      if (row.status !== "Open" && !row.evidence.trim())
        ctx.addIssue({ code: "custom", message: "A review needs evidence." });
  });
export type Deal = z.infer<typeof dealSchema>;
export type View = z.infer<typeof view>;
export type Agreement = z.infer<typeof agreement>;
export const crmKey = (profile: string) => "goldenbird:crm:1:" + profile;
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export const uid = () => crypto.randomUUID();

/** Demo CRM overlay: contact cards, activity, contracts and reviews. Does not invent capital amounts. */
export function seedCrm(book: ReturnType<typeof seedRelationshipBook>, today = dateOnly()) {
  const at = (days: number, hour = 10) =>
    new Date(Date.parse(shiftDate(today, days) + `T${String(hour).padStart(2, "0")}:00:00.000Z`)).toISOString();
  return crmSchema.parse({
    version: 1,
    expenses: [],
    deals: [],
    profiles: [
      { id: "helena", email: "helena.croft@croft-hale.example", phone: "+44 20 7946 0101", owner: "Legal Counsel", companyId: "croft", tags: "Counsel, KYC", favorite: true, archived: false },
      { id: "james", email: "james.adeyemi@northbridge.example", phone: "+44 20 7946 0202", owner: "Managing Director", companyId: "northbridge", tags: "Banking, liquidity", favorite: true, archived: false },
      { id: "noah", email: "noah@pell.example", phone: "+44 20 7946 0303", owner: "Associate", companyId: "pell", tags: "Manager, screening", favorite: false, archived: false },
      { id: "jordan", email: "jordan.blake@goldenbird.example", phone: "+44 20 7946 0404", owner: "Managing Director", companyId: "hospitality", tags: "Operating CEO", favorite: true, archived: false },
      { id: "meera", email: "meera.shah@settlement.example", phone: "+44 20 7946 0505", owner: "Family Patriarch", companyId: "settlement", tags: "Trustee", favorite: false, archived: false },
      { id: "associate", email: "associate@goldenbird.example", phone: "+44 20 7946 0606", owner: "Managing Director", companyId: "holding", tags: "SFO staff", favorite: false, archived: false },
      { id: "croft", email: "matters@croft-hale.example", phone: "+44 20 7946 0110", owner: "Legal Counsel", companyId: "", tags: "Law firm", favorite: false, archived: false },
      { id: "northbridge", email: "private@northbridge.example", phone: "+44 20 7946 0210", owner: "Managing Director", companyId: "", tags: "Private bank", favorite: true, archived: false },
      { id: "pell", email: "funds@pell.example", phone: "+44 20 7946 0310", owner: "Associate", companyId: "", tags: "External manager", favorite: false, archived: false },
      { id: "holding", email: "board@goldenbird.example", phone: "", owner: "Managing Director", companyId: "", tags: "Holding", favorite: true, archived: false },
      { id: "hospitality", email: "ops@goldenbird.example", phone: "", owner: "Managing Director", companyId: "", tags: "Operating company", favorite: false, archived: false },
      { id: "foundation", email: "grants@goldenbird.example", phone: "", owner: "Family Board", companyId: "", tags: "Philanthropy", favorite: false, archived: false },
      { id: "F", email: "", phone: "", owner: "Family Patriarch", companyId: "holding", tags: "Founder, Council", favorite: true, archived: false },
      { id: "C1", email: "", phone: "", owner: "Family Patriarch", companyId: "", tags: "Next generation", favorite: false, archived: false },
      { id: "C2", email: "", phone: "", owner: "Family Patriarch", companyId: "", tags: "Next generation", favorite: false, archived: false },
    ],
    links: [
      { id: "crm-link-jordan-noah", from: "jordan", to: "noah", label: "sourced annex from" },
      { id: "crm-link-associate-helena", from: "associate", to: "helena", label: "KYC chase with" },
    ],
    views: [
      {
        name: "My contacts",
        section: "People",
        query: "",
        filter: "Mine",
        sort: "Name",
        descending: false,
        fields: ["Company", "Role", "Owner", "Last contact", "Next action"],
        board: true,
      },
      {
        name: "Starred advisers",
        section: "People",
        query: "",
        filter: "Starred",
        sort: "Last contact",
        descending: true,
        fields: ["Company", "Role", "Email", "Owner", "Tags"],
        board: true,
      },
      {
        name: "Active pipeline",
        section: "Pipeline",
        query: "",
        filter: "All",
        sort: "Name",
        descending: false,
        fields: ["Company", "Role", "Owner"],
        board: true,
      },
    ],
    agreements: [
      {
        id: "agree-croft",
        partyId: "croft",
        title: "Family counsel engagement",
        owner: "Legal Counsel",
        due: shiftDate(today, 180),
        annual: 48000,
        notice: 60,
        currency: "GBP",
        state: "Active",
        reference: "Garden · engagement letter · Croft & Hale",
      },
      {
        id: "agree-northbridge",
        partyId: "northbridge",
        title: "Private banking mandate",
        owner: "Managing Director",
        due: shiftDate(today, 365),
        annual: 12000,
        notice: 90,
        currency: "GBP",
        state: "Active",
        reference: "Garden · banking mandate · Northbridge",
      },
    ],
    checks: [
      ...book.entries
        .filter((row) => row.module === "Compliance")
        .map((row) => ({
          id: row.id,
          title: row.title,
          partyId: row.partyId,
          owner: "Legal Counsel",
          due: today,
          status: "Open" as const,
          evidence: "",
        })),
      {
        id: "check-croft-conflict",
        partyId: "croft",
        title: "Counsel conflict check",
        owner: "Legal Counsel",
        due: shiftDate(today, 14),
        status: "Open" as const,
        evidence: "",
      },
      {
        id: "check-pell-kyc",
        partyId: "pell",
        title: "Manager onboarding KYC",
        owner: "Associate",
        due: shiftDate(today, 21),
        status: "Open" as const,
        evidence: "",
      },
    ],
    events: [
      {
        id: "evt-helena-intro",
        partyId: "helena",
        at: at(-40, 11),
        author: "Managing Director",
        kind: "Meeting",
        body: "Helena introduced the Northbridge relationship to the Family Council. Recorded as an introduction, not a mandate.",
      },
      {
        id: "evt-james-call",
        partyId: "james",
        at: at(-12, 15),
        author: "Associate",
        kind: "Call",
        body: "Chased outstanding KYC questions on the holding company accounts.",
      },
      {
        id: "evt-noah-note",
        partyId: "noah",
        at: at(-5, 9),
        author: "Associate",
        kind: "Note",
        body: "Annex screening pack expected. Opportunity stays in Screening until diligence tasks close.",
      },
      {
        id: "evt-jordan-email",
        partyId: "jordan",
        at: at(-2, 16),
        author: "Managing Director",
        kind: "Email",
        body: "Operating CEO confirmed guest-lead hire is active on the staff register.",
      },
      {
        id: "evt-meera-meeting",
        partyId: "meera",
        at: at(-18, 10),
        author: "Family Patriarch",
        kind: "Meeting",
        body: "Trustee walkthrough of the Dignity settlement deed. Votes stay with the company, not kinship.",
      },
    ],
  });
}

export function readOffice(store: Store, profile: string) {
  const keys = {
    book: relationshipKey(profile),
    crm: crmKey(profile),
    governance: governanceKey(profile),
    work: operationsKey(profile),
    links: stewardshipKey(profile),
    capital: capitalKey(profile),
    finance: "profile:" + profile + ":family-office:book:1",
    policy: policyKey(profile),
  };
  const raw = new Map(Object.values(keys).map((key) => [key, store.getItem(key)]));
  function read<T>(key: string, decode: (s: string) => T, seed: () => T) {
    const value = raw.get(key);
    if (value == null) return seed();
    try {
      return decode(value);
    } catch {
      throw Error(
        "Unreadable " + key + ". Restore a valid office export in Settings → Data. No records were replaced.",
      );
    }
  }
  const book = read(keys.book, decodeRelationshipBook, seedRelationshipBook);
  const governance = readGovernance(store, profile);
  const links = read(keys.links, decodeStewardship, seedStewardship);
  const work = read(keys.work, decodeOperations, () => ({
    version: 1 as const,
    obligations: [...initialOperations().obligations, ...sampleFamilyMeetings(), ...annualOfficeDiary()],
  }));
  const capital = read(keys.capital, (v) => capitalSchema.parse(JSON.parse(v)), initialCapital);
  const crm = read(keys.crm, (v) => crmSchema.parse(JSON.parse(v)), () => seedCrm(book));
  // Capital requests entered from the ledger share the same id in the pipeline.
  // Never synthesize an amount, a decision, or a holding from a CRM note.
  for (const row of capital.records) {
    const prior = crm.deals.find((d) => d.id === row.id);
    const recipient = book.parties.find((p) => p.name.toLowerCase() === row.recipient.toLowerCase());
    const partyId = prior?.partyId ?? recipient?.id ?? "recipient:" + row.id;
    const fields = {
      id: row.id,
      partyId,
      title: row.title,
      kind: row.kind,
      owner: row.owner,
      amount: row.requested,
      purpose: row.purpose,
      currency: capital.currency,
      due: prior?.due.startsWith(row.year + "-") ? prior.due : row.year + "-12-31",
    };
    if (prior) Object.assign(prior, fields);
    else
      crm.deals.push(
        dealSchema.parse({
          ...fields,
          position: crm.deals.length + 1,
          stage: row.status === "Draft" ? "Sourcing" : "Diligence",
        }),
      );
  }
  const data = { book, crm, governance, work, links, capital };
  const original = new Map(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)]));
  return { ...data, keys, raw, original, profile, store };
}
export type Office = ReturnType<typeof readOffice>;

export function saveOffice(store: Store, profile: string, o: Office) {
  if (o.profile !== profile || [...o.raw].some(([k, v]) => store.getItem(k) !== v))
    throw Error("Office records changed. Reload before saving.");
  o.links = reconcileGoals(o.links, o.work.obligations);
  const data = {
    book: decodeRelationshipBook(JSON.stringify(o.book)),
    crm: crmSchema.parse(o.crm),
    work: decodeOperations(JSON.stringify(o.work)),
    links: decodeStewardship(JSON.stringify(o.links)),
    capital: capitalSchema.parse(o.capital),
    governance: governanceSchema.parse(o.governance),
  };
  const writes: [string, unknown][] = [];
  for (const key of Object.keys(data) as (keyof typeof data)[]) {
    if (JSON.stringify(data[key]) !== o.original.get(key) || (key === "crm" && !o.raw.get(o.keys.crm)))
      writes.push([o.keys[key], data[key]]);
  }
  writeOffice(store, writes);
}

export type Party = CrmParty & { personId?: string; entityId?: string; source?: string };
export const isCompany = (p: Party) => p.kind === "entity" || p.kind === "institution";
export function directory(o: Office): Party[] {
  const rows: Party[] = o.book.parties.map((p) => ({ ...p }));
  for (const p of o.governance.people) {
    const found = rows.find((r) => r.id === p.id || (p.id === "ceo" && r.id === "jordan"));
    const fields = { name: p.name, role: p.role, personId: p.id, source: "Governance" };
    if (found) Object.assign(found, fields);
    else
      rows.push({
        ...fields,
        id: "person:" + p.id,
        kind: "family",
        organisation: o.governance.family,
        module: "Family governance",
      });
  }
  for (const entity of o.governance.entities) {
    const found = rows.find(
      (r) =>
        isCompany(r) &&
        (entity.id === r.id ||
          entity.name === r.name ||
          (entity.id === "family-holding" && r.id === "holding") ||
          (entity.id === "operating-business" && r.id === "hospitality")),
    );
    const fields = { name: entity.name, entityId: entity.id, source: "Governance" };
    if (found) Object.assign(found, fields);
    else
      rows.push({
        ...fields,
        id: "entity:" + entity.id,
        kind: "entity",
        role: entity.type,
        organisation: "",
        module: "Entity management",
      });
  }
  for (const emp of o.links.employees) {
    if (emp.personId && rows.some((p) => p.personId === emp.personId)) continue;
    rows.push({
      id: "hr:" + emp.id,
      kind: "employee",
      name: emp.name,
      role: emp.designation,
      organisation: emp.company,
      source: "Staff",
      module: "Task management",
    });
  }
  for (const row of o.capital.records) {
    const id = "recipient:" + row.id;
    if (o.crm.deals.some((d) => d.partyId === id))
      rows.push({
        id,
        name: row.recipient,
        kind: "institution",
        organisation: "",
        role: "Capital recipient",
        source: "Capital register",
        module: "Investment pipeline",
      });
  }
  return rows;
}
export function log(o: Office, partyId: string, author: string, kind: string, body: string, dealId?: string) {
  o.crm.events.unshift({ id: uid(), partyId, at: new Date().toISOString(), author, kind, body, dealId });
}
export function startDeal(
  o: Office,
  input: Pick<Deal, "title" | "partyId" | "owner" | "amount" | "due" | "purpose"> & { kind?: Deal["kind"] },
) {
  const deal = dealSchema.parse({
    ...input,
    kind: input.kind ?? "Venture",
    id: uid(),
    stage: "Sourcing",
    position: o.crm.deals.length + 1,
    currency: o.capital.currency,
  });
  if (!directory(o).some((p) => p.id === deal.partyId)) throw Error("Select a counterparty.");
  o.crm.deals.push(deal);
  log(o, deal.partyId, deal.owner, "Opportunity", deal.title, deal.id);
  return deal;
}
export function stageOf(o: Office, d: Deal): Stage {
  const row = o.capital.records.find((r) => r.id === d.id);
  if (!row || row.status === "Draft" || row.status === "Diligence") return d.stage;
  return row.status === "Approved"
    ? "Approved"
    : ["Rejected", "Cancelled"].includes(row.status)
      ? "Declined"
      : "In review";
}
export function moveDeal(o: Office, d: Deal, stage: Stage, actor: string, before?: string) {
  if (
    stage !== stageOf(o, d) &&
    (!stages.slice(0, 3).includes(stage) || !stages.slice(0, 3).includes(stageOf(o, d)))
  )
    throw Error("Use the decision controls for this stage.");
  const rows = o.crm.deals.filter((r) => stageOf(o, r) === stage).sort((a, b) => a.position - b.position);
  const target = before ?? rows.at(-1)?.id;
  d.position = target
    ? computeNewPositionOfDraggedRecord({
        arrayOfRecordsWithPosition: rows,
        idOfItemToMove: d.id,
        idOfTargetItem: target,
        isDroppedAfterList: !before,
      })
    : 1;
  if (d.stage !== stage) log(o, d.partyId, actor, "Stage", d.title + " → " + stage, d.id);
  d.stage = stage;
}

type WorkInput = Pick<
  Obligation,
  "title" | "owner" | "due" | "partyId" | "opportunityId" | "meeting" | "agreementId" | "goalId" | "dependsOn"
> & { priority?: NonNullable<Obligation["task"]>["priority"]; project?: string };
export function addWork(o: Office, input: WorkInput) {
  const { priority, project, ...values } = input;
  const party = directory(o).find((r) => r.id === input.partyId);
  if (!party) throw Error("Choose a contact or company.");
  const deal = o.crm.deals.find((d) => d.id === input.opportunityId);
  const row: Obligation = {
    ...values,
    id: uid(),
    entity: party.organisation || party.name,
    category: input.meeting ? "Meeting" : "Follow-up",
    source: party.name,
    sourceRoute: "/office/relationships",
    recurrence: "One-off",
    notes: "",
    scenario: false,
    status: "Open",
    evidence: "",
    task: input.meeting
      ? undefined
      : {
          priority: priority ?? "Medium",
          project: deal?.title || project || "Relationships",
          progress: 0,
          startDate: "",
        },
  };
  o.work.obligations.push(row);
  decodeOperations(JSON.stringify(o.work));
  return row;
}
export function finishTask(o: Office, id: string, evidence: string) {
  const row = o.work.obligations.find((r) => r.id === id);
  if (!row || row.status !== "Open" || !evidence.trim() || row.workflowId)
    throw Error("Use an open task and provide completion evidence.");
  row.status = "Complete";
  row.evidence = evidence.trim();
  if (row.task) row.task.progress = 100;
  decodeOperations(JSON.stringify(o.work));
}
function diligence(o: Office, d: Deal) {
  const tasks = o.work.obligations.filter(
    (t) => t.opportunityId === d.id && !t.meeting && t.status !== "Cancelled" && !t.scenario,
  );
  if (!tasks.length || tasks.some((t) => t.status !== "Complete" || !t.evidence.trim()))
    throw Error("Complete the linked diligence tasks with evidence first.");
  if (o.crm.checks.some((c) => c.partyId === d.partyId && c.status !== "Cleared"))
    throw Error("Clear outstanding counterparty reviews first.");
  return tasks.map((t) => t.title + ": " + t.evidence).join("\n");
}
export function sendForReview(o: Office, d: Deal, ruleId: string, evidence: string) {
  const details = diligence(o, d);
  if (!stages.slice(0, 3).includes(stageOf(o, d))) throw Error("Request already decided or submitted.");
  const rule = o.governance.rules.find((r) => r.id === ruleId);
  const party = directory(o).find((p) => p.id === d.partyId);
  if (!party || !rule || !evidence.trim()) throw Error("Choose a rule and enter proposal evidence.");
  const at = new Date().toISOString();
  const prior = o.capital.records.find((r) => r.id === d.id);
  const capital = capitalSchema.parse({
    ...o.capital,
    records: [
      ...o.capital.records.filter((r) => r.id !== d.id),
      {
        id: d.id,
        title: d.title,
        kind: d.kind,
        year: Number(d.due.slice(0, 4)),
        recipient: prior?.recipient ?? party.name,
        owner: d.owner,
        requested: d.amount,
        source: prior?.source ?? "Birdhouse · " + d.id,
        purpose: d.purpose,
        diligence: [prior?.diligence, details].filter(Boolean).join("\n"),
        status: "Diligence",
        decisionId: "",
        ruleId: "",
        history: [...(prior?.history ?? []), { at, actor: rule.responsible, action: "Diligence", evidence }],
      },
    ],
  });
  Object.assign(o, proposeCapital(capital, d.id, o.governance, ruleId, rule.responsible, evidence, at));
  d.stage = "In review";
  log(o, d.partyId, rule.responsible, "Submitted", d.title + " · " + evidence, d.id);
}

export function recordDecision(o: Office, d: Deal, actor: string, evidence: string, approve: boolean) {
  const row = o.capital.records.find((r) => r.id === d.id && r.status === "Submitted");
  const decision = o.governance.decisions.find((r) => r.id === row?.decisionId);
  if (
    !row ||
    !decision ||
    decision.amount !== d.amount ||
    row.requested !== d.amount ||
    decision.currency !== d.currency ||
    row.ruleId !== decision.ruleId
  )
    throw Error("Check the linked proposal and register.");
  if (approve) diligence(o, d);
  const at = new Date().toISOString();
  const policy = readEffectivePolicy(o.store, o.profile);
  const required =
    policy?.rules
      .filter((r) => r.kind === "approval-threshold" && d.amount > r.value)
      .reduce((n, r) => Math.max(n, Number(r.text)), 1) ?? 1;
  const governance =
    decision.status === "submitted"
      ? transitionDecision(
          o.governance,
          decision.id,
          approve ? "approved" : "rejected",
          actor,
          evidence,
          at,
          required,
        )
      : o.governance;
  const changed = governance.decisions.find((r) => r.id === decision.id)!;
  if (changed.status !== "submitted") {
    if (approve !== (changed.status === "approved")) throw Error("Follow the recorded decision.");
    const finance = capitalFinanceInput(o.store, o.profile, row.year);
    if (approve)
      enforcePolicy(
        policy,
        {
          currency: d.currency,
          amount: d.amount,
          approvalCount: changed.approvals.length,
          reserveAmount: finance.successionReserve,
        },
        ["approval-threshold", "reserve-minimum"],
      );
    o.capital = transitionCapital(
      o.capital,
      d.id,
      approve ? "Approved" : "Rejected",
      actor,
      evidence,
      at,
      finance,
      governance,
    );
    d.stage = approve ? "Approved" : "Declined";
  }
  o.governance = governance;
  log(o, d.partyId, actor, changed.status === "submitted" ? "Vote" : d.stage, d.title + " · " + evidence, d.id);
}
