import { expect, it } from "vitest";
import {
  addRelationshipEdge,
  birdhouseSectionsForRole,
  decodeRelationshipBook,
  defaultBirdhouseSection,
  relationshipMermaid,
  relationshipModules,
  relationshipRegions,
  seedRelationshipBook,
} from "./relationship-crm-model";

it("seeds every relationship module and the founder's children", () => {
  const book = decodeRelationshipBook(JSON.stringify(seedRelationshipBook()));
  expect(relationshipModules.every(module => book.entries.some(entry => entry.module === module))).toBe(true);
  expect(book.edges.filter(edge => edge.from === "F" && edge.label === "parent of").map(edge => edge.to).sort()).toEqual(["C1", "C2"]);
  expect(relationshipMermaid(book)).toContain("F -->|parent of| C1");
});

it("keeps every module inside one of three rooms", () => {
  const covered = relationshipRegions.flatMap(region => [...region.modules]);
  expect(new Set(covered).size).toBe(covered.length);
  expect([...covered].sort()).toEqual([...relationshipModules].sort());
});

it("rejects a link that does not join two different people", () => {
  const book = seedRelationshipBook();
  expect(() => addRelationshipEdge(book, "F", "F", "self")).toThrow();
  expect(() => addRelationshipEdge(book, "F", "missing", "knows")).toThrow();
});

it("limits Birdhouse tabs by login role", () => {
  expect(birdhouseSectionsForRole("Legal Counsel")).toEqual([
    "People",
    "Companies",
    "Map",
    "Inbox",
    "Contracts",
    "Files",
    "Members",
  ]);
  expect(birdhouseSectionsForRole("Family Board")).not.toContain("Work");
  expect(birdhouseSectionsForRole("Family Board")).toContain("Budget");
  expect(defaultBirdhouseSection("Family Patriarch")).toBe("People");
  expect(defaultBirdhouseSection("Legal Counsel")).toBe("Inbox");
});
