import { z } from "zod";
import { financeBookSchema, consolidateBook } from "./finance-book-model";
import { validDate } from "./operations-model";
import type { Office } from "./birdhouse";

const text = z.string().trim().min(1).max(500);
const amount = z
  .number()
  .positive()
  .max(1e12)
  .refine((n) => Math.abs(Math.round(n * 100) - n * 100) < 0.001, "Use at most two decimals.");
const cents = (n: number) => Math.round(n * 100);
const invoice = z.object({ reference: text, amount, actor: text, at: z.string().datetime() });
export const expenseSchema = z
  .object({
    id: text,
    title: text,
    partyId: text,
    entity: text,
    due: z.string().refine(validDate),
    amount,
    currency: text,
    reference: text,
    requestedBy: text,
    created: z.string().datetime(),
    status: z.enum(["Requested", "Approved", "Rejected", "Matched"]),
    reviewer: z.string(),
    evidence: z.string(),
    invoices: z.array(invoice),
    agreementId: text.optional(),
  })
  .superRefine((row, ctx) => {
    const matched = row.invoices.reduce((s, i) => s + cents(i.amount), 0);
    if (
      (row.status !== "Requested" &&
        (!row.evidence.trim() || !row.reviewer || row.reviewer === row.requestedBy)) ||
      (matched > 0 && !["Approved", "Matched"].includes(row.status)) ||
      matched > cents(row.amount) ||
      (matched === cents(row.amount)) !== (row.status === "Matched")
    )
      ctx.addIssue({ code: "custom", message: "Inconsistent supplier approval or invoice balance." });
  });
export type Expense = z.infer<typeof expenseSchema>;
export function purchasingBook(o: Office) {
  const raw = o.raw.get(o.keys.finance);
  if (!raw) throw Error("Save a statement book before requesting expenditure.");
  const book = financeBookSchema.parse(JSON.parse(raw));
  if (consolidateBook(book).errors.length) throw Error("Reconcile company statements first.");
  return book;
}
export function operatingLimit(o: Office, entity: string, due: string) {
  const book = purchasingBook(o);
  const month = due.slice(0, 7);
  const row = book.forecast.find((f) => f.entity === entity && f.month === month);
  if (!row) throw Error("No operating forecast for this entity and month.");
  const used = o.crm.expenses.filter(
    (e) => e.entity === entity && e.due.startsWith(month) && ["Matched", "Approved"].includes(e.status),
  );
  if (used.some((e) => e.currency !== row.currency))
    throw Error("The forecast currency has changed. Reconcile supplier records.");
  const reserved = used.reduce((n, e) => n + cents(e.amount), 0);
  return { currency: row.currency, available: (cents(row.operating) - reserved) / 100, limit: row.operating };
}
// Adapted supplier hold from ERPNext PurchaseOrder.validate_supplier (GPL-3.0).
// An office review or archive places orders on hold until the counterparty is cleared.
function checkSupplier(o: Office, id: string) {
  if (
    o.crm.profiles.some((p) => p.id === id && p.archived) ||
    o.crm.checks.some((r) => r.partyId === id && r.status !== "Cleared")
  )
    throw Error("Resolve the supplier review and restore the active record before ordering.");
}
export function requestExpense(
  o: Office,
  input: Pick<Expense, "partyId" | "entity" | "title" | "due" | "amount" | "reference" | "agreementId">,
  actor: string,
) {
  checkSupplier(o, input.partyId);
  const { currency } = operatingLimit(o, input.entity, input.due);
  const row = expenseSchema.parse({
    ...input,
    id: crypto.randomUUID(),
    currency,
    requestedBy: actor,
    created: new Date().toISOString(),
    status: "Requested",
    reviewer: "",
    evidence: "",
    invoices: [],
  });
  o.crm.expenses.push(row);
  return row;
}
export function decideExpense(o: Office, row: Expense, actor: string, approve: boolean, evidence: string) {
  if (
    !["Family Patriarch", "Family Board", "Managing Director"].includes(actor) ||
    actor === row.requestedBy ||
    row.status !== "Requested" ||
    !evidence.trim()
  )
    throw Error("A different board or management role must record the decision with evidence.");
  if (approve) {
    checkSupplier(o, row.partyId);
    const { currency, available } = operatingLimit(o, row.entity, row.due);
    if (currency !== row.currency || cents(row.amount) > cents(available))
      throw Error("Request exceeds the remaining operating forecast or uses a different currency.");
  }
  row.reviewer = actor;
  row.evidence = evidence;
  row.status = approve ? "Approved" : "Rejected";
}
export function recordInvoice(o: Office, row: Expense, reference: string, value: number, actor: string) {
  if (row.status !== "Approved") throw Error("Choose an approved purchase.");
  const line = invoice.parse({ reference, amount: value, actor, at: new Date().toISOString() });
  if (
    o.crm.expenses.some(
      (e) =>
        e.partyId === row.partyId &&
        e.invoices.some((i) => i.reference.toLowerCase() === line.reference.toLowerCase()),
    )
  )
    throw Error("This supplier invoice has already been matched.");
  const balance = cents(row.amount) - row.invoices.reduce((n, i) => n + cents(i.amount), 0) - cents(value);
  if (balance < 0) throw Error("Invoice exceeds the remaining order amount.");
  row.invoices.push(line);
  if (balance === 0) row.status = "Matched";
}
