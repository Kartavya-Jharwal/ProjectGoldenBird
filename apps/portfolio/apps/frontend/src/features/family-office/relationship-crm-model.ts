/** Relationship book for one single-family office. Records are local and fictional. */

export const relationshipModules = [
  "Family governance",
  "Relationship management",
  "Investment pipeline",
  "Entity management",
  "Relationship intelligence",
  "Compliance",
  "Document management",
  "Task management",
  "Philanthropy",
  "Succession planning",
] as const;
export type RelationshipModule = (typeof relationshipModules)[number];

/** Three rooms. Ten modules stay inside them so the first view stays within a handful of choices. */
export const relationshipRegions = [
  { id: "people", title: "People", detail: "Family, advisers, introductions and succession.", modules: ["Family governance", "Relationship management", "Relationship intelligence", "Succession planning"] },
  { id: "work", title: "Work", detail: "The pipeline, follow-ups and philanthropy.", modules: ["Investment pipeline", "Task management", "Philanthropy"] },
  { id: "records", title: "Records", detail: "Entities, compliance and documents.", modules: ["Entity management", "Compliance", "Document management"] },
] as const;
export type RelationshipRegionId = (typeof relationshipRegions)[number]["id"];

export function relationshipRegionForRole(role: string): RelationshipRegionId {
  if (role === "Family Patriarch") return "people";
  if (role === "Family Board" || role === "Legal Counsel") return "records";
  return "work";
}

/** Birdhouse tabs each role can open. Budget stays with operators and the board. */
export const birdhouseSections = [
  "People",
  "Companies",
  "Map",
  "Pipeline",
  "Inbox",
  "Work",
  "Contracts",
  "Files",
  "Members",
  "Budget",
] as const;
export type BirdhouseSection = (typeof birdhouseSections)[number];

export function birdhouseSectionsForRole(role: string): BirdhouseSection[] {
  if (role === "Family Patriarch")
    return ["People", "Companies", "Map", "Inbox", "Members", "Work"];
  if (role === "Family Board")
    return ["People", "Companies", "Map", "Pipeline", "Inbox", "Members", "Budget"];
  if (role === "Legal Counsel")
    return ["People", "Companies", "Map", "Inbox", "Contracts", "Files", "Members"];
  if (role === "Associate")
    return ["People", "Companies", "Map", "Pipeline", "Inbox", "Work", "Contracts", "Files", "Members"];
  return [...birdhouseSections];
}

export function defaultBirdhouseSection(role: string): BirdhouseSection {
  if (role === "Legal Counsel") return "Inbox";
  if (role === "Family Board") return "Members";
  return "People";
}

export interface CrmParty {
  id: string;
  name: string;
  kind: "family" | "advisor" | "institution" | "employee" | "entity";
  role: string;
  organisation: string;
  module: RelationshipModule;
}
export interface CrmEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}
export interface CrmEntry {
  id: string;
  module: RelationshipModule;
  title: string;
  detail: string;
  partyId: string;
  href: string;
}
export interface RelationshipBook {
  version: 1;
  parties: CrmParty[];
  edges: CrmEdge[];
  entries: CrmEntry[];
}

export const relationshipKey = (profile: string) => `familybizness:relationship-book:${profile}:1`;
export const onboardingKey = (profile: string) => `familybizness:relationship-onboarding:${profile}`;

const party = (id: string, name: string, kind: CrmParty["kind"], role: string, organisation: string, module: RelationshipModule): CrmParty =>
  ({ id, name, kind, role, organisation, module });

export function seedRelationshipBook(): RelationshipBook {
  const parties: CrmParty[] = [
    party("F", "F", "family", "Founder and holding-company director", "Golden Bird family", "Family governance"),
    party("A1", "A1", "family", "Family Council chair", "Branch A", "Family governance"),
    party("B1", "B1", "family", "Family steward", "Branch B", "Family governance"),
    party("C1", "C1", "family", "Next-generation participant", "F's children", "Succession planning"),
    party("C2", "C2", "family", "Family Council member", "F's children", "Succession planning"),
    party("helena", "Helena Croft", "advisor", "Family counsel, partner", "Croft & Hale", "Relationship management"),
    party("croft", "Croft & Hale", "institution", "External law firm", "Croft & Hale", "Relationship management"),
    party("james", "James Adeyemi", "advisor", "Private banker", "Northbridge Private Bank", "Relationship management"),
    party("northbridge", "Northbridge Private Bank", "institution", "Banking partner", "Northbridge Private Bank", "Relationship management"),
    party("jordan", "Jordan Blake", "employee", "Operating CEO", "Golden Bird Hospitality Ltd", "Entity management"),
    party("associate", "Office associate", "employee", "SFO associate", "Golden Bird Family Office", "Task management"),
    party("holding", "Golden Bird Holdings Ltd", "entity", "Holding company", "Golden Bird group", "Entity management"),
    party("hospitality", "Golden Bird Hospitality Ltd", "entity", "Operating business", "Golden Bird group", "Entity management"),
    party("settlement", "Dignity settlement", "entity", "Trust", "Family trusts", "Family governance"),
    party("meera", "Meera Shah", "advisor", "Trustee", "Dignity settlement", "Family governance"),
    party("noah", "Noah Pell", "advisor", "Fund manager", "Pell Capital", "Investment pipeline"),
    party("pell", "Pell Capital", "institution", "External manager", "Pell Capital", "Investment pipeline"),
    party("foundation", "Golden Bird Foundation", "entity", "Family foundation", "Philanthropy", "Philanthropy"),
  ];
  const edges: CrmEdge[] = [
    { id: "e-f-c1", from: "F", to: "C1", label: "parent of" },
    { id: "e-f-c2", from: "F", to: "C2", label: "parent of" },
    { id: "e-f-a1", from: "F", to: "A1", label: "co-owner" },
    { id: "e-f-b1", from: "F", to: "B1", label: "co-owner" },
    { id: "e-c1-helena", from: "C1", to: "helena", label: "counsel" },
    { id: "e-helena-firm", from: "helena", to: "croft", label: "partner at" },
    { id: "e-james-bank", from: "james", to: "northbridge", label: "represents" },
    { id: "e-associate-jordan", from: "associate", to: "jordan", label: "coordinates" },
    { id: "e-holding-hosp", from: "holding", to: "hospitality", label: "owns" },
    { id: "e-f-meera", from: "F", to: "meera", label: "appoints trustee" },
    { id: "e-meera-trust", from: "meera", to: "settlement", label: "trustee of" },
    { id: "e-james-noah", from: "james", to: "noah", label: "introduced" },
    { id: "e-noah-pell", from: "noah", to: "pell", label: "partner at" },
    { id: "e-a1-foundation", from: "A1", to: "foundation", label: "chairs" },
  ];
  const entry = (id: string, module: RelationshipModule, title: string, detail: string, partyId: string, href: string): CrmEntry =>
    ({ id, module, title, detail, partyId, href });
  const entries: CrmEntry[] = [
    entry("g1", "Family governance", "Council and beneficiaries", "F, A1, B1, C1 and C2. C1 and C2 hold no ordinary shares.", "F", "/office/governance"),
    entry("g2", "Family governance", "Dignity settlement", "Trustees act under the deed. Family status alone grants no company vote.", "settlement", "/office/business?tab=estate"),
    entry("r1", "Relationship management", "Counsel and bank", "Helena Croft at Croft & Hale. James Adeyemi at Northbridge.", "helena", "/office/relationships"),
    entry("p1", "Investment pipeline", "Hospitality annex and Pell Capital", "Jordan Blake sourced the annex. Noah Pell at Pell Capital is in screening. Neither is a commitment.", "noah", "/office/simulation"),
    entry("n1", "Entity management", "Holdings and operating company", "Golden Bird Holdings Ltd owns Golden Bird Hospitality Ltd.", "holding", "/office/business"),
    entry("i1", "Relationship intelligence", "Introduction", "Helena Croft introduced Northbridge to the Council. The introduction is recorded, not a mandate.", "helena", "/office/relationships"),
    entry("c1", "Compliance", "KYC and conflict review", "Bank relationship and counsel conflict check are open reviews, not completed filings.", "james", "/office/review"),
    entry("d1", "Document management", "Articles, minutes and the annex note", "Articles and shareholders' agreement, last Council minutes, and the annex screening note.", "holding", "/office/sources"),
    entry("t1", "Task management", "Associate follow-up", "The office associate chases the annex screening pack and the bank KYC questions.", "associate", "/office/business?tab=operations"),
    entry("h1", "Philanthropy", "Foundation and apprenticeship requests", "A1 chairs Golden Bird Foundation. Commitments wait on the philanthropy ledger and an explicit approval.", "foundation", "/office/philanthropy"),
    entry("s1", "Succession planning", "Fourth generation", "C1 and C2 are F's children. The chart records kinship. It does not transfer shares.", "C1", "/office/relationships"),
  ];
  return { version: 1, parties, edges, entries };
}

export function decodeRelationshipBook(value: string): RelationshipBook {
  const data: unknown = JSON.parse(value);
  if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1) throw new Error("Unsupported relationship book.");
  const book = data as RelationshipBook;
  if (!Array.isArray(book.parties) || book.parties.length > 5000 || !Array.isArray(book.edges) || book.edges.length > 20000 || !Array.isArray(book.entries) || book.entries.length > 200) throw new Error("Unsupported relationship book.");
  const ids = new Set<string>();
  for (const row of book.parties) {
    if (![row.id,row.name,row.role].every(value=>typeof value==="string"&&value.trim()) || typeof row.organisation!=="string" || !["family","advisor","institution","employee","entity"].includes(row.kind) || ids.has(row.id) || !relationshipModules.includes(row.module)) throw new Error("Invalid relationship party.");
    ids.add(row.id);
  }
  for (const edge of book.edges) {
    if (!edge.id || ids.has(edge.id) || !book.parties.some(row => row.id === edge.from) || !book.parties.some(row => row.id === edge.to) || edge.from === edge.to || !edge.label.trim()) throw new Error("Invalid relationship link.");
    ids.add(edge.id);
  }
  for (const entry of book.entries) {
    if (typeof entry.detail!=="string" || typeof entry.href!=="string" || !entry.id || ids.has(entry.id) || !relationshipModules.includes(entry.module) || !entry.title.trim() || !book.parties.some(row => row.id === entry.partyId)) throw new Error("Invalid relationship entry.");
    ids.add(entry.id);
  }
  if (!relationshipModules.every(module => book.entries.some(entry => entry.module === module))) throw new Error("Each relationship module needs a seeded entry.");
  return book;
}

export function addRelationshipEdge(book: RelationshipBook, from: string, to: string, label: string): RelationshipBook {
  const next = decodeRelationshipBook(JSON.stringify({ ...book, edges: [...book.edges, { id: `e-${crypto.randomUUID()}`, from, to, label: label.trim() }] }));
  return next;
}

/** Mermaid flowchart of kinship and outbound links. The drawing is a view of the saved edges. */
export function relationshipMermaid(book: RelationshipBook): string {
  const id = (value: string) => value.replace(/[^A-Za-z0-9]/g, "_");
  const lines = book.parties.map(row => `  ${id(row.id)}["${row.name.replace(/"/g, "")}"]`);
  const links = book.edges.map(edge => `  ${id(edge.from)} -->|${edge.label.replace(/[|\n"]/g, " ")}| ${id(edge.to)}`);
  return ["flowchart TD", ...lines, ...links].join("\n");
}

export const roleRelationshipBrief: Record<string, string> = {
  "Family Patriarch": "Succession, the family network, and who speaks for the office.",
  "Family Board": "Approvals, conflicts, and decisions that bind an entity.",
  "Managing Director": "The pipeline, the operating companies, and the follow-ups you delegate.",
  Associate: "Introductions, chase-ups, and the records you are asked to keep.",
  "Legal Counsel": "KYC, conflicts, agreements, and the dates reviews fall due.",
};
