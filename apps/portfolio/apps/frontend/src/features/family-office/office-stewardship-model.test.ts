import { expect, it } from "vitest";
import { decodeOperations, initialOperations } from "./operations-model";
import { decodeStewardship, goalRouteLabel, meetingAttendees, personCategory, reconcileGoals, seedStewardship } from "./office-stewardship-model";

it("classifies Golden Bird roles into office categories", () => {
  expect(personCategory({ relationship: "F's adult child", role: "Next-generation development participant", generation: 4 })).toBe("Next generation");
  expect(personCategory({ relationship: "Independent non-family professional", role: "Independent Holding Board chair", generation: 3 })).toBe("Caretakers");
  expect(personCategory({ relationship: "Non-family executive", role: "Operating CEO", generation: 3 })).toBe("Hospitality operators");
  expect(personCategory({ relationship: "Parent", role: "Family chair", generation: 1 })).toBe("Family principals");
});

it("closes a milestone only when every linked task is complete, and reopens it when one is not", () => {
  const links = seedStewardship("2026-11-03");
  const open = { goalId: "goal-distribution", status: "Open" as const };
  const done = { goalId: "goal-distribution", status: "Complete" as const };
  expect(reconcileGoals(links, [done, { goalId: "goal-distribution", status: "Cancelled" }]).goals[0].status).toBe("Complete");
  expect(reconcileGoals(links, [done, open]).goals[0].status).toBe("Open");
  expect(reconcileGoals(links, []).goals[0].status).toBe("Open");
});

it("keeps a milestone id on an obligation and rejects an empty one", () => {
  const row = { ...initialOperations("2026-11-03").obligations[0], goalId: "goal-distribution" };
  expect(decodeOperations(JSON.stringify({ version: 1, obligations: [row] })).obligations[0].goalId).toBe("goal-distribution");
  expect(() => decodeOperations(JSON.stringify({ version: 1, obligations: [{ ...row, goalId: "" }] }))).toThrow();
});

it("round-trips the seeded staff register and refuses a note aimed at a missing staff record", () => {
  const links = seedStewardship("2026-11-03");
  expect(decodeStewardship(JSON.stringify(links)).employees[0].designation).toBe("Guest experience lead");
  expect(links.goals.some((goal) => goal.sourceRoute === "/office/review")).toBe(true);
  expect(links.employees.length).toBeGreaterThanOrEqual(3);
  expect(() => decodeStewardship(JSON.stringify({ ...links, documents: [{ ...links.documents[0], targetId: "missing" }] }))).toThrow(/staff/);
});

it("books a named person even when the calendar filter is everyone", () => {
  expect(meetingAttendees("All", "ceo")).toEqual(["ceo"]);
  expect(meetingAttendees("All")).toEqual([]);
  expect(meetingAttendees("founder")).toEqual(["founder"]);
});

it("labels milestone source routes by house for ACL and nav copy", () => {
  expect(goalRouteLabel("/office/finance")).toBe("The Counting House · Finance");
  expect(goalRouteLabel("/office/review")).toBe("The Garden · Review");
  expect(goalRouteLabel("/office/relationships")).toBe("Birdhouse · Relationships");
});
