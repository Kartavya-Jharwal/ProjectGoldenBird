import {volumes} from "./volumes.js";
import { readings } from "./readings.js";

// Article headings from the supplied Project Golden Bird Family Constitution.
export const articles = [
  "Founding Narrative and Sun Goal", "Vision, Mission and Principles",
  "Ownership, Transfer and Instruments", "Governance Bodies and Relationships",
  "Decision Rights and Deadlock", "Family Employment and Merit",
  "Capital, Dividends and Liquidity", "Succession and Continuity",
  "Disputes and Protection", "Next-Generation Development",
  "Membership, Autonomy and Boundaries", "Welfare and Philanthropy",
  "Ethics, Public Life and Guarantees", "Records, Information and Reporting",
  "Review, Ratification and Amendment"
];

// Reading prompts follow The Family Business Field, volumes II and IV.
const lessons = [
  [1, "The three-circle model of family enterprise", "Map family membership, ownership and management across seven overlapping roles. Reconstruct a WhatsApp exchange twice, first as an owner and then as an operator. Record where their interests diverge.", "IV, I / Family instructions"],
  [2, "Family identity and purpose", "Interview two generations about the family name. Compare their answers with a promise made to a customer.", "II, V / Heraldry and reputation"],
  [3, "Ownership and control", "Draw the household and company ownership maps. Mark who can sell, sign and vote.", "II, I / Agency theory"],
  [4, "Writing a charter", "Compare a jiaxun with a family protocol. Draft one council rule and identify which instrument could give it effect.", "IV, I and II / Family instructions and Spanish protocols"],
  [4, "The family council and the operating company", "Compare how a council, a shareholder meeting and a board handle the same expansion proposal. Use Lee Kum Kee as a case. Draft terms of reference that a family without permanent staff could maintain.", "IV, III / Lee Kum Kee"],
  [5, "Board duties and reserved decisions", "Separate a proposed investment into recommendation, recusal, vote and sign-off. Trace each step in the charter.", "II, VI / Professionalisation"],
  [9, "Disagreement and remedies", "Read the Tata judgment. Distinguish the claims, the court decision and the questions a private charter could address.", "II, III / Tata and the Ambani split"],
  [8, "Succession across generations", "Compare the Chengshu case with Rockefeller’s practitioner account. Build separate timelines for management authority, beneficial ownership and the transfer of relationships. Interview both generations about what remains unwritten.", "II, I / Psychological ownership"],
  [14, "How a family office operates", "Compare a family-run office, a dedicated single-family office and shared services. Map the monthly close across the family, chartered accountant, bank and external manager. Identify duplicated fees, missing statements and conflicting mandates.", "II, VI / Records and bureaucracy"],
  [7, "Patient capital, distributions and liquidity", "Reconcile the operating company’s cash needs with household spending and shareholder distributions. Construct a maturity schedule and trace which body can release reserves under the family charter.", "II, II / Patient capital"],
  [7, "Multi-asset portfolios and the investment mandate", "Read the UBS survey alongside the family balance sheet. Compare cash, bonds, listed equities, property and private investments by currency, liquidity, valuation frequency and time horizon. Include the operating business. Test a delayed distribution against capital calls and draft an investment policy with review triggers.", "II, II / Wealth management"],
  [3, "Cross-border wealth and sources of law", "Map residence, asset location, entity registration and governing documents across India, the UK and Singapore. Trace one adviser memo or AI summary to dated primary text. Record jurisdiction, unresolved assumptions and questions for counsel.", "II, V / Comparative inheritance"],
  [8, "Estate preparation", "Index wills, title records and beneficiary designations. Make a list of missing originals and jurisdiction questions.", "II, III / Succession disputes"],
  [11, "Family law and membership", "Compare the questions raised by company property, matrimonial assets and family membership. Mark private records separately.", "IV, III / Murugappa"],
  [10, "Employment and the next generation", "Draft a merit-based job description, a mentoring plan and an independent review process for a family applicant.", "II, I / Stewardship and altruism"],
  [15, "A working constitution and an annual review", "Assemble the ownership map, office responsibilities, investment mandate and succession file. Reconcile conflicting versions. Bring an amendment and dissenting account to the council, then preserve the prior wording and the grounds for change.", "IV / Constitutional models"],
];
export const weeks = lessons.map(([article,title,task,field], index) => ({
  number: index+1, article, title, task, field
}));

export const nodes = [
  { id: "charter", title: "Family constitution", kind: "internal", text: "Trunk of the Garden: every collection, article and reading converges here. The charter anchors decision rights, ownership and succession.", route: "constitution", links: [] }
];

// Each family episode connects testimony, evidence and decisions across the archive.
const episodes = [
  ["First hotel", "The founders opened twelve rooms above the shop.", "I slept beside the bell because we had no night porter.", "Opening ledger"],
  ["Keeping the courtyard", "The partners declined an offer for the courtyard.", "It was the only place everyone still ate together.", "Site survey"],
  ["Share transfer", "Three siblings became shareholders.", "My name was on the register before anyone explained the vote.", "Transfer register"],
  ["Charter signing", "Two branches agreed to record dissent.", "It was the first time my objection stayed in the minutes.", "Signed minutes"],
  ["First council", "The cousins elected a rotating chair.", "The youngest cousin spoke first for once.", "Ballot sheet"],
  ["Independent director", "The board invited its first outside director.", "Someone finally asked why the kitchen was losing money.", "Appointment letter"],
  ["Supplier dispute", "A related director left the procurement vote.", "Leaving the room felt like taking sides.", "Attendance log"],
  ["Operating handover", "A second generation took over hotel operations.", "I still called my mother after every late checkout.", "Shift roster"],
  ["Accounts workshop", "The family reconciled the hotel and holding company books.", "I thought the cash in the till was ours to spend.", "Reconciliation sheet"],
  ["Roof renewal", "The board deferred a distribution to repair the roof.", "We heard the rain through the ceiling during dinner.", "Engineer report"],
  ["Investment mandate", "Owners recorded separate operating and investment reserves.", "The word safe meant something different to each of us.", "Mandate draft"],
  ["Seasonal closure", "The hotel kept the winter team on payroll.", "The staff came back to repaint the dining room.", "Payroll summary"],
  ["Estate inventory", "The family catalogued deeds across three households.", "A box under the bed held the missing map.", "Deed schedule"],
  ["Scholarship fund", "The council awarded its first hospitality scholarship.", "The first recipient came back as our chef.", "Award letter"],
  ["Apprenticeship", "The next generation joined the housekeeping rota.", "I learned more from the linen room than the boardroom.", "Training journal"],
  ["Charter revision", "The council reviewed the original dissent register.", "Reading the old objection changed my vote.", "Amendment log"]
];

const domains = [
  ["Document register", "Archive index", "Which original and revision support this entry?", "Records custodian"],
  ["Charter management", "Clause review", "Which decision right did the family exercise?", "Council secretary", "constitution"],
  ["Estate planning", "Ownership schedule", "Which assets and beneficiaries need to appear in the estate inventory?", "Family office", "business?tab=estate"],
  ["Family business", "Operating review", "What changed in the hotel and who took responsibility?", "Managing director", "business"],
  ["Epistemology", "Evidence assessment", "What can the written record establish independently of the witness?", "Research desk"],
  ["Phenomenology", "First-person account", "How did the event feel to someone who lived through it?", "Oral history team"],
  ["Family stories", "Narrative draft", "What should the next generation hear in the family's own words?", "Family editor"],
  ["Goals", "Objective review", "What commitment should the next council revisit?", "Council chair", "/goals"],
  ["Milestones", "Milestone entry", "What changed hands or became possible at this point?", "Family secretary"],
  ["History", "Chronology", "What preceded this event and what followed?", "Archivist"],
  ["Legal records", "Counsel file", "Which signed instrument or meeting record is on file?", "Legal desk", "review"],
  ["Brand identity", "Brand register", "Which name, mark or public promise did the family use?", "Brand steward"],
  ["Financial data", "Statement review", "Which company ledger and reporting period support this figure?", "Finance lead", "finance"],
  ["Human resources", "Personnel file", "Who approved the role, pay and appraisal?", "People lead"],
  ["Jurisprudence", "Precedent comparison", "How did the reasoning differ from the earlier council decision?", "Legal researcher"]
];

export const collections = domains.map(([title, form, question, owner, route], index) => ({
  id: "collection-" + index, title, form, text: question, owner, route,
  kind: "internal", links: ["charter"], group: index, hub: true
}));
nodes.push(...collections);
for (const c of collections) {
  if (c.route) nodes.push({id: "open-" + c.group, title: "Open " + c.title,
    route: c.route, kind: "shortcut", group: c.group, text: c.text, links: [c.id]});
}

// A file has one original and different annotations from each collection.
function annotation(group, index, original, voice) {
  const previous = episodes[index-1];
  const next = episodes[index+1];
  return [
    "Catalogue the " + original.toLowerCase() + " with its author, date and custody trail.",
    "Check the decision against the charter version in force at the time. Record any dissent.",
    "Compare the named parties with the ownership schedule and flag gaps for the estate review.",
    "Trace responsibility from the family decision to the hotel operating team.",
    "Compare the witness account with the " + original.toLowerCase() + ". Which claims have independent support?",
    'Witness transcript: "' + voice + '"',
    "Preserve the speaker's account alongside the family editor's retelling.",
    "Council objective: reconcile the source with the decision register before the next annual review.",
    "The family marks this event as a turning point. Retain the original alongside the anniversary entry.",
    next ? "Next in the chronology: " + next[0] + "." : "Latest event in the family chronology.",
    "Counsel review: identify the parties and the signed copy. Keep unresolved questions in the file.",
    "Check the public account against the family's original wording and image permissions.",
    "Reconcile this event with the relevant statement and the approval in the minutes.",
    "Check the appointment, reporting line and signed review in the personnel register.",
    previous ? "Compare the council's reasoning with " + previous[0] + ". Document any departure." : "Earliest decision in the register. No prior comparison recorded."
  ][group];
}

const relatedWeeks = [9,4,13,9,6,1,2,10,8,3,7,2,9,15,16];
// Primary subject by collection. Event records also follow their weekly article.
const subjects = [14,15,3,4,5,11,1,2,12,8,9,13,7,6,9];
articles.forEach((title,index) => {
  const article = index+1;
  nodes.push({id:"article"+article, article, title:"Art. "+article+" / "+title,
    kind:"internal", route:"constitution", links:["charter"], clause:true,
    text: article === 5 ? "Reserved decisions / Review board recommendations and eligible votes."
      : article === 7 ? "Distribution review / Trace unrestricted cash, reserves and profit capacity."
      : "Project Golden Bird Family Constitution / "+title});
});
for (const node of nodes) {
  if (node.group === undefined) continue;
  node.article = subjects[node.group];
  if (node.hub) node.links = ["article"+node.article];
}
for (const reading of readings) {
  const week = weeks[reading.number-1];
  nodes.push({...reading, kind:"external", root:true, week, article:week.article,
    text:[reading.author,reading.year,reading.region].join(" / "), links:["week"+week.number]});
}
const companions = [9,11,10,7,0,4,5,8,9,6,1,6,3,8,10];
episodes.forEach(([event, fact, voice, original], index) => {
  const year = 1980 + index * 3;
  const week = weeks[index];
  const weekId = "week" + week.number;
  const paperId = "paper" + week.number;
  nodes.push({id: weekId, title: "W" + week.number + " / " + week.title,
    kind: "internal", week, article:week.article, text: week.task, links: ["article"+week.article], root: true});

  for (const c of collections) {
    const group = c.group;
    const id = "entry-" + index + "-" + group;
    const evidence = "source-" + index + "-" + group;
    const previous = index ? ["entry-" + (index-1) + "-" + group] : [];
    const context = [5,6].includes(group) ? '"' + voice + '"' : fact;
    const links = [c.id, evidence, "entry-" + index + "-" + companions[group], ...previous];
    if (week.article !== c.article) links.push("article"+week.article);
    nodes.push({id, title: event + " / " + c.form, kind: "internal", group, year, event, article:c.article,
      also: week.article, owner: c.owner, text: context + " " + c.text, links});
    nodes.push({id: evidence, title: original + " / " + c.title, kind: "internal",
      group, year, event, article:c.article, owner: c.owner, root: true,
      text: fact + " " + annotation(group, index, original, voice),
      links: [...new Set([weekId, "paper" + relatedWeeks[group], paperId, c.id])]});
  }
});

// Editorial cross-references for comparison, independent of the syllabus order.
const comparisons = [
  [23, 1, 3, 24], [24, 16, 26], [25, 8, 15, 28], [26, 5, 11],
  [27, 9, 11, 29], [28, 4, 8], [29, 11],
  [1, 4, 5, 8], [2, 3, 16], [3, 6, 9, 10], [4, 7, 15],
  [5, 11, 16], [6, 9, 10], [7, 9, 14], [8, 11, 15],
  [12, 17, 18, 22], [13, 17, 18], [14, 19, 20, 21],
  [15, 10, 18], [19, 20], [20, 21]
];
for (const [source, ...related] of comparisons) {
  const paper = nodes.find(n => n.id === "paper" + source);
  paper.links.push(...related.map(number => "paper" + number));
}

// Related readings follow the course topics, not citations in the manuscripts.
const syllabus = {
  II: [[1,2,3], [3,8,15], [10,11], [7,12,13,14], [6,12], [2], [6,9], [16]],
  IV: [[1,4], [1,4], [4,16], [5,14], [16]]
};
for (const volume of volumes) {
  for (const [i,section] of volume.sections.entries()) {
    const units = syllabus[volume.number][i];
    const links = units.map(number => "week"+number);
    if (i) links.push(volume.sections[i-1].id);
    for (const paper of readings) if (units.includes(paper.number)) links.push(paper.id);
    nodes.push({id:section.id, title:"Vol. "+volume.number+" / "+section.title,
      volume:volume.number, kind:"internal", root:true, links,
      text:"The Family Business Field · Related weeks "+units.join(", ")});
  }
}
// Direct links between perspectives on the same event and annotations
// of the same source keep cross-references visible outside their collection.
const events = new Map();
for (const n of nodes) {
  if (!n.event) continue;
  const key = n.event + (n.root ? "/sources" : "/records");
  const peers = events.get(key) || [];
  n.links.push(...peers);
  peers.push(n.id);
  events.set(key, peers);
}

export function noteKey(node) {
  return "goldenbird:garden:note:" + node.id;
}
export function sourceLink(node, office) {
  if (node.volume) return "volumes.html?part="+node.id;
  if (node.url) return node.url;
  if (node.route) return node.route === "/goals" ? "../portfolio/#/goals" : office + node.route;
  if (node.week) return "curriculum.html#" + node.id;
  if (node.article) return "archive.html?article=" + node.article;
  return "archive.html";
}
export const byId = new Map(nodes.map(node => [node.id, node]));
export const edges = [];
for (const node of nodes) node.neighbors = [];
for (const node of nodes) {
  for (const id of node.links) {
    const other = byId.get(id);
    if (other.neighbors.includes(node)) continue;
    edges.push([node, other]);
    node.neighbors.push(other);
    other.neighbors.push(node);
  }
}

export function citation(source, style) {
  const {author, title, year, journal, url} = source;
  const publication = journal ? ", " + journal : "";
  if (style === "Harvard") return author + " (" + year + ") '" + title + "'" + publication + ". Available at " + url;
  if (style === "MLA 9") return author + '. "' + title + '."' + publication + ", " + year + ". " + url;
  return author.replace(/\.$/, "") + ". (" + year + "). " + title + "." + (journal ? " "+journal+"." : "") + " " + url;
}
