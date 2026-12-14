import { expect, it } from "vitest";
import { exportCase, importCase } from "./case-model";
import { relationshipKey, seedRelationshipBook, addRelationshipEdge } from "./relationship-crm-model";
import { stewardshipKey, seedStewardship } from "./office-stewardship-model";

it("restores CRM links and employee records into a clean office", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  const crm = addRelationshipEdge(seedRelationshipBook(), "F", "james", "advised by");
  const links = seedStewardship();
  store.set(relationshipKey("a"), JSON.stringify(crm));
  store.set(stewardshipKey("a"), JSON.stringify(links));
  const raw = JSON.stringify(exportCase(storage, "a"));
  store.clear();
  importCase(raw, storage, "b");
  expect(JSON.parse(store.get(relationshipKey("b")) ?? "null")).toEqual(crm);
  expect(JSON.parse(store.get(stewardshipKey("b")) ?? "null")).toEqual(links);
});

import {
  readOffice,
  seedCrm,
  startDeal,
  sendForReview,
  recordDecision,
  addWork,
  finishTask,
  saveOffice,
} from "./birdhouse";
import { financeBookDefaults } from "./finance-book-model";
import { capitalKey } from "./operations-capital";

it("seeds contact cards, contracts and activity without inventing capital deals", () => {
  const crm = seedCrm(seedRelationshipBook(), "2026-12-14");
  expect(crm.profiles.length).toBeGreaterThan(8);
  expect(crm.agreements.some((row) => row.title.includes("counsel"))).toBe(true);
  expect(crm.events.length).toBeGreaterThan(3);
  expect(crm.deals).toEqual([]);
  expect(crm.checks.some((row) => row.status === "Open")).toBe(true);
});

it("requires diligence evidence and a distinct decision before reserving forecast capital", () => {
  const profile = "bird-test";
  localStorage.setItem("profile:bird-test:family-office:book:1", JSON.stringify(financeBookDefaults));
  const office = readOffice(localStorage, profile);
  const deal = startDeal(office, {
    title: "Oak",
    partyId: "noah",
    owner: "Associate",
    amount: 100,
    due: financeBookDefaults.forecast[0].month + "-15",
    purpose: "Review Oak",
  });
  const task = addWork(office, {
    title: "Check terms",
    due: deal.due,
    owner: deal.owner,
    partyId: deal.partyId,
    opportunityId: deal.id,
  });
  expect(() => sendForReview(office, deal, "investment", "Terms")).toThrow(/task/i);
  expect(() => finishTask(office, task.id, "")).toThrow();
  finishTask(office, task.id, "Signed terms");
  sendForReview(office, deal, "investment", "Terms checked");
  saveOffice(localStorage, profile, office);
  const restored = readOffice(localStorage, profile);
  expect(restored.capital.records[0].status).toBe("Submitted");
  recordDecision(restored, restored.crm.deals[0], "founder", "Board minute 8", true);
  saveOffice(localStorage, profile, restored);
  const ledger = JSON.parse(localStorage.getItem(capitalKey(profile))!);
  expect(ledger.records[0]).toMatchObject({ status: "Approved", requested: 100 });
  expect(ledger.payments).toHaveLength(0);
});

import { financialPicture } from "./birdhouse-finance";
import { fairValueWealth } from "./finance-book-model";
import { operationsKey } from "./operations-model";
import { crmKey } from "./birdhouse";

it("ties the headline to the statement book and shocks only listed positions", () => {
  const base = fairValueWealth(financeBookDefaults);
  const result = financialPicture(financeBookDefaults, 10, 1);
  expect(result.capital).toBeCloseTo(
    base.grossAum + base.positions.filter((p) => p.category === "listed").reduce((s, p) => s + p.value * 0.1, 0),
  );
  expect(result.rows.reduce((sum, r) => sum + r.value, 0)).toBeCloseTo(result.capital);
});
it("rolls back a linked save when the second write fails", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => {
      values.delete(key);
    },
    setItem: (key: string, value: string) => {
      if (key === operationsKey("a")) throw Error("quota");
      values.set(key, value);
    },
  };
  const o = readOffice(storage, "a");
  addWork(o, { title: "Call", owner: "Associate", due: "2027-03-10", partyId: "james" });
  expect(() => saveOffice(storage, "a", o)).toThrow("quota");
  expect(storage.getItem(crmKey("a"))).toBeNull();
});
it("refuses to overwrite a concurrent edit or a corrupt CRM", () => {
  const office = readOffice(localStorage, "other");
  localStorage.setItem(crmKey("other"), "{");
  expect(() => saveOffice(localStorage, "other", office)).toThrow(/changed/);
  expect(() => readOffice(localStorage, "other")).toThrow(/Unreadable/);
  expect(localStorage.getItem(crmKey("other"))).toBe("{");
});

import { requestExpense, decideExpense, recordInvoice } from "./birdhouse-purchasing";
it("keeps vendor requests within the company operating forecast and matches invoices once", () => {
  const key = "profile:vendor:family-office:book:1";
  localStorage.setItem(key, JSON.stringify(financeBookDefaults));
  const office = readOffice(localStorage, "vendor");
  for (const check of office.crm.checks.filter((row) => row.partyId === "croft")) {
    check.status = "Cleared";
    check.evidence = "Conflict cleared for vendor test";
  }
  const month = financeBookDefaults.forecast.find((r) => r.entity === "holding" && r.operating > 0)!.month;
  const input = {
    entity: "holding",
    title: "Advisory fee",
    partyId: "croft",
    due: month + "-15",
    reference: "Engagement 04",
    amount: 400,
  };
  const req = requestExpense(office, input, "Associate");
  expect(() => decideExpense(office, req, "Associate", true, "Self")).toThrow();
  expect(() => recordInvoice(office, req, "INV-1", 400, "Associate")).toThrow();
  decideExpense(office, req, "Managing Director", true, "Terms verified");
  recordInvoice(office, req, "INV-1", 200, "Associate");
  expect(() => recordInvoice(office, req, "INV-1", 200, "Associate")).toThrow();
  expect(() => recordInvoice(office, req, "INV-2", 201, "Associate")).toThrow();
  recordInvoice(office, req, "INV-2", 200, "Associate");
  expect(req.status).toBe("Matched");
  const large = requestExpense(office, { ...input, amount: 1e10 }, "Associate");
  expect(() => decideExpense(office, large, "Managing Director", true, "Terms")).toThrow(/forecast/);
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(financeBookDefaults);
});

it("projects existing capital requests into the pipeline without double booking", () => {
  localStorage.setItem(
    capitalKey("ledger"),
    JSON.stringify({
      schema: 1,
      currency: "GBP",
      payments: [],
      records: [
        {
          id: "existing",
          title: "Apprenticeships",
          kind: "Grant",
          year: 2027,
          recipient: "Trade school",
          owner: "steward",
          requested: 2500,
          source: "Prior request",
          purpose: "Training",
          diligence: "",
          status: "Draft",
          decisionId: "",
          ruleId: "",
          history: [],
        },
      ],
    }),
  );
  const office = readOffice(localStorage, "ledger");
  const deal = office.crm.deals.find((d) => d.id === "existing")!;
  expect(deal?.amount).toBe(2500);
  const task = addWork(office, {
    title: "Verify recipient",
    owner: "Associate",
    due: "2027-01-15",
    partyId: deal.partyId,
    opportunityId: deal.id,
  });
  finishTask(office, task.id, "Extract 7");
  sendForReview(office, deal, "investment", "Proceed");
  expect(office.capital.records).toHaveLength(1);
  expect(office.capital.records[0].source).toBe("Prior request");
});

import { details, saveParty } from "./birdhouse-records";

it("keeps existing people linked when their company changes name", () => {
  const office = readOffice(localStorage, "rename-company");
  const company = office.book.parties.find((p) => p.id === "croft")!;
  const contact = office.book.parties.find((p) => p.id === "helena")!;
  expect(details(office, contact).companyId).toBe(company.id);
  const form = new FormData();
  form.set("name", "Croft Partners");
  form.set("owner", "Managing Director");
  saveParty(office, company, true, form, "Managing Director");
  expect(details(office, contact).companyId).toBe(company.id);
});
