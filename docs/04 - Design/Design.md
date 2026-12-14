# Design

Product identity and perspectives follow [Canonical Identity](../00%20-%20Canonical/Identity.md). Entry sequence and doors: [Flow - Perspectives And Entry](Flow%20-%20Perspectives%20And%20Entry.md). Laws of UX: [Laws of UX - Application](Laws%20of%20UX%20-%20Application.md). Keep-list: [Keep-List - Terms And Controls](Keep-List%20-%20Terms%20And%20Controls.md).

## Public entry

The public page is a sequence, not a dashboard:

1. Lazy splash (placeholder until the custom splash file is supplied).
2. Pehchaan (पहचान) hero slot — identity artwork arrives separately; the region is reserved.
3. Project context — why the heirloom exists.
4. Model write-ups — Gift movements, architecture and pillar depth, closed until opened.
5. Four doors — **Account**, **the Garden**, **the Counting House**, **Birdhouse**, each with nickname and subtitle.

There is no landing surname chooser and no custom-fork prompt. Illustrative landscape photography remains disclosed as non-family imagery until family-approved slots are filled ([Landing Imagery](Assets%20-%20Landing%20Imagery.md)).

## Three perspectives, one office

| Door | Subtitle | Primary surfaces |
|---|---|---|
| Account | Enter the office as a role | Role chooser |
| The Garden | The courtyard of the family's knowledge | Curriculum, charter, IPS, review, sign-off, `please fix`, Nest facade |
| The Counting House | Finance and wealth management | Capital, portfolio, statements, stochastic lab |
| Birdhouse | People, goals, calendar, and the office's work | Goals, calendar, ERP tasks and ownership |

They share one record set. One navigation tree feeds sidebar, search and role guards; perspectives are lenses.

### Angan and curriculum

The Garden ranks second in development priority, immediately after the relationship CRM.

The office sidebar opens the archive, both volumes, curriculum and bibliography. Network, Threads and Tree retain the same resources and selection. Each point opens a summary with an expandable note and links to the original resource and adjacent notes. The index collapses to give the network the full width of the workspace. Angan inherits the office theme. The courtyard is where generations learn from each other. The resource index lets each reader enter through a family account, a course week, a primary source or a charter article. Angan opens with a tree mark and a network of internal documents, external references and office shortcuts. Every strand joins two records. The data lake opens as a spreading network. Labels appear on zoom. The settings dropdown and selected resource open on the left. Focus groups connections along repeatedly divided limbs and descending roots. A thicker limb carries more visible relationships. The same links flow through the family constitution, with the family's working records above and their evidence, course material and references below. Selecting a node highlights its direct relationships. Search and category filters update the visible record and relationship counts. The 16-week reader and searchable bibliography share their records with the graph.

## Tokens and components

The shared source for colours, typography, spacing, geometry and chart roles is [tokens.css](../../packages/tokens/tokens.css). Type loading is [fonts.css](../../packages/tokens/fonts.css): Linden Hill for headers, the ProjectGoldenBird wordmark and the whole Garden; Atkinson Hyperlegible Next for body UI; local Inter for the GB/FB roundel. Detail: [Typography note](../01%20-%20Notes/Typography%20-%20Linden%20Hill%20And%20Atkinson.md). Portfolio's semantic UI components and theme take precedence when donor frontend code is adapted. Do not import a donor's global palette or a third display face. Labels, statuses and uncertainty must remain readable without depending on colour.

## Working interactions

Daily work prioritizes the next action, its owner, date and evidence. Source configuration, data tools, provider costs and model setup are expandable/administrative controls. Constitution linkage opens a readable family charter with selected priorities and links to the actual work. Missing inputs and unscored FMEA findings never appear as successful/low-risk evaluations. Numeric assumptions are editable in their owning workspaces; JSON is an advanced portable format.

Portfolio scenarios show actual computed outputs with units, legends and separate expected/observed/nominal/real definitions. Tables scroll locally on narrow screens. Calendar meetings remain stacked/readable when overlapping.

## SFO taxonomy

Use **AUM** for gross assets overseen by the office, **consolidated family capital** for the family-owned asset perimeter after liabilities, **available liquidity** for cash accessible to the relevant entity, and **business concentration** for the operating-company exposure. These are distinct measures. A reporting perimeter and date belong beside capital metrics.

## Navigation and settings

Primary navigation groups by perspective: Garden (charter tree), Counting House (capital and portfolio), Birdhouse (calendar, goals, ERP). After login, Home offers those offices. The sidebar shows the full nested tree. Golden Bird config holds the host settings pages. Detail: [navigation and settings](../design/navigation-and-settings.md).

## Release gates

Unreadable text, overlapping chart labels, viewport overflow, inaccessible controls and runtime errors in acceptance journeys block release. Verify relevant desktop/mobile and light/dark states on the packaged artifact. Editorial pass: [Editorial Checklist](Editorial%20Checklist.md).

## Wealthfolio surface and art direction

Financial workspaces use the shared Wealthfolio Card, CardHeader, CardTitle and CardContent contract. Non-div surfaces use the exported cardSurfaceClassName. Calendar/task fields read the host field and overlay roles. No additional palette or font stack is introduced. Canonical metric, heading and chart-label dimensions live in tokens.css.

## Donor adaptation

Donor visual masks, controls and UI logic are integrated into host components. Use semantic surface, text, input, status and chart roles. The [contribution ledger](../03%20-%20Architecture/Donors%20-%20Frontend%20Contribution%20Ledger.md) records exact extraction/provenance. Contender clones under `donor/` stay gitignored; ingestion waits until clones are restored on disk.

Select a metric to bring its detail above the other cells. Select it again or press Escape to restore the grid. The rail and mobile dock place labels beside the active control. Confirmation cards open at the initiating control and support Cancel and Escape. The bird’s-eye view and capital dashboard show a dated display currency for GBP amounts. Source records, inputs and statutory figures retain their own units.

## Birdhouse

Keep the list or pipeline in context while a record opens in a drawer. Show ownership, dates and status in text. Offer explicit movement controls alongside dragging. Keep the selected company and period visible at purchase review and distinguish committed capital from paid cash.
