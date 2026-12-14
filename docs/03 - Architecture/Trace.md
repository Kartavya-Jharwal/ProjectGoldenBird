# Constitution to tool trace

Full-project local release evidence is tracked in [Project sign-off](../07%20-%20Submission/Report%20-%20Project%20Sign-Off.md), including source-fingerprint verification so concurrent edits cannot silently inherit older test results. Profile permissions remain enforced by their existing route-policy owner; lazy loading changes delivery only.

Reference-family presentation and default surname follow [Canonical Identity](../00%20-%20Canonical/Identity.md#smith-family--hypothetical-reference-family). Landing, supporting pages and workspace naming share that default; browser-local surname overrides remain supported.

Public-entry release evidence is recorded in the [landing UX audit](../07%20-%20Submission/Report%20-%20Landing%20UX.md) and [landing performance audit](../07%20-%20Submission/Report%20-%20Landing%20Performance.md). Decorative photography has [separate provenance](../04%20-%20Design/Assets%20-%20Landing%20Imagery.md) and is not evidence of family identity, ownership or charter facts.

The prepared office uses the [Smith Family Constitution](../00%20-%20Canonical/Smith%20Family%20-%20Constitution.md). Visitor personas share the same existing records. Current lifecycle: [Office profiles](../05%20-%20Requirements/Cases%20-%20Setup%20And%20Constitution%20Management.md).

| Constitutional topic | Runtime owner and dependent behavior | Evidence retained |
|---|---|---|
| Ownership and economic/voting interests | Governance register and entity graph; transfer scenarios and event log | Person/entity IDs, source, before/after snapshots, separate economic and voting shares |
| Governance bodies and decision rights | RACI workflow; constitutional reserved-decision checks | Competent role, eligible/disinterested rights denominator, quorum, Board recommendation, reviewer and history |
| Dividends and reserves | Constitutional cash waterfall; existing financial forecast and multigeneration spending input | Adopted clause, parameter pack, obligations/reserve/profit-capacity inputs and allocation result |
| Succession and continuity | Continuity prerequisites, interim readiness, estate funding, calendar and scenario events | Named owner/successor, trigger, date, dependencies and completion evidence |
| Values-based investing | Typed activated rules, sector screens, investment optimiser and screen counterfactual | Source revision, explicit limits/classifications and observed effects; Board-adopted values screen |
| Estate and holding/trust structure | Estate ownership register, scoped IHT engine, structure comparison and timed liquidity | Asset/legal-owner/beneficiary evidence, legal eligibility inputs, rule-pack date and funding assumptions |
| Office operations and disputes | Operations action queue and stewardship reviews; literal **please fix** message workflow | Sender/context, assignee, source link, notes, scoring inputs where selected, completion evidence |
| Reporting and information | Case readiness, board pack, source administration and portable case packs | Saved source state, observation date, missing/invalid inputs and source-linked computed results |

## Source lifecycle

The [Garden design](../04%20-%20Design/Design.md#angan-and-curriculum) maps shared resource IDs in `resources.js` to archive entries, graph nodes, syllabus weeks, references and reading room records. Practitioner publications and academic sources share IDs across the syllabus, bibliography and resource index. Family records for the same episode link directly to each other. Annotations of its source form a separate group of cross-references. Each event links its collection entries to source annotations, related subjects and previous events. The reading room appends dated review, archive and restoration reasons to each record. The supplied Project Golden Bird Family Constitution provides the article headings. Article 5 maps to reserved decisions and Article 7 to distributions in `golden-bird-rules.ts`. The charter node opens the existing constitution workspace. In `arbor.js`, collection and article IDs determine branch membership. Routing junctions have no archive identity and stay out of the resource count. The section IDs in `volumes.js` connect the supplied manuscripts to course weeks and related readings in `resources.js`. These links express editorial relationships. The Family Business Field volumes II and IV guide the weekly exercises. `readings.js` holds the external sources, linked by week and jurisdiction.

The source register records document identity, section, selected text, interpretation, target, units/basis and local review. Constitution packs hold adopted parameters and select the active pack per profile. A missing, changed or unreviewed source cannot silently pass as the current binding. The generic typed-rule workflow separately freezes its own activated source revision.

The cash waterfall applies to remaining distributable cash after its safeguards; it is not an AUM withdrawal cap. Reserved owner approval uses eligible disinterested voting rights, while quorum uses eligible voter headcount and branch representation. Those scopes remain separate from generic number-of-approver rules and applicable company instruments.

## Selected source bindings

| Binding | Source selection | Existing consuming record/tool |
|---|---|---|
| FO-CASH / FO-VOTES | Golden Bird cash and disinterested authority; Calcot resilience/delegation | Adopted pack, cash/vote checks, budget application and board evidence |
| FO-OWNERS / FO-GOVERNANCE | Selected numerical ownership and governance; Calcot beneficiary distinction | Ownership graph, estate register and meeting roster |
| FO-EXIT | Calcot sale-or-retain plan | Recurring ERP readiness task, RACI preparation rule and dependent continuity actions |
| FO-TRANSFER | Vasnani staged liquidity and independent valuation | Estate-linked liquidity review task; no automatic sale/pricing engine |
| FO-EMPLOYMENT / FO-DEVELOPMENT | Vasnani entry experience; Sandoval mentoring; Calcot stewardship | Independent assessment rule, recurring mentoring and literacy reviews |
| FO-DISPUTES / FO-COMMS | Vasnani early discussion/material news; Sandoval papers/minutes | Shared review queue, calendar-linked deadlines and protocol tasks |
| FO-LEGACY | Community and education across the three added sources | Two draft requests, diligence, existing capital/approval/commitment workflow |
| FO-CONTINUITY / FO-INSTRUMENTS | Selected English-law review and authority | Estate/trust scenarios, instrument reviews, source revisions and literal please fix |

Original Golden Bird source material and its English-law adaptation remain internal/reference provenance, not the sole product constitution. Conflicting donor thresholds are selected explicitly in the charter rather than accumulated. Original family business accounts and cap tables are not merged.

## Donor and release evidence

The [frontend contribution ledger](Donors%20-%20Frontend%20Contribution%20Ledger.md) records actual donor code, masks, UI adaptations and licenses. The [MVP acceptance matrix](../05%20-%20Requirements/Release%20-%20MVP%20Acceptance%20Matrix.md) owns completion evidence; [integration](Integration%20-%20Family%20Office%20Workspaces.md) owns route/data boundaries. Historical donor intake documents are provenance and planning history, not current completion status.

## Natural-language IPS and visual stewardship

FO-IPS-MANDATE contains the Board-adopted concise investment instructions. The donated parser compiles cash, public-equity and illiquidity clauses. `office-ips.ts` maps those gates and explicit reserve/sector/approval instructions to the existing typed policy engine. `ips-adoption.ts` transactionally updates the donor document, reviewed source snapshot, charter revision, investment target/risk settings and active rules. Invalid text preserves the prior revision.

`capital-workspace.tsx` renders the existing book/valuation/liquidity engines directly, with live WACC/multiple inputs. `portfolio-visual.tsx` renders current/optimal weights and the existing seeded projection quantiles. The same saved record key updates both visual summaries and opened detail editors. No second financial ledger or optimiser is introduced.

The local profile command engine now serves both entry and the existing profile API. Persona sessions retain immutable scope while shared office records resolve to one prepared case. Calendar and ERP remain views of the existing operations register; calendar view preference is persisted locally.

The Wealthfolio visual pass reuses shared card components and exported card surfaces for daily financial workspaces. Composition CSS reads canonical dimensions and host semantic roles; calendar fields/sheets use existing field/overlay roles. The focused `ci/verify-wealthfolio-art-direction.cjs` checks computed surface geometry and responsive light/dark rendering.

## Connected donor and brand integration

The public landing owns the family legacy narrative, founder/current/next-generation image slots, six tailored office capabilities and student/AI submission credits. Its single login CTA requests the existing profile chooser, including on a returning visit. Circular profile artwork is supplied through one image manifest and one renderer.

Calendar ports Cal DateValues, EmptyCell and EventList structures into the existing meeting register: mini-month/member rail, timed week, collision lanes, agenda and click-to-schedule. ERP ports Projects Workspace metadata, summary/list/board and project-to-Task drilldown over the same obligations. The contribution manifest records seven software sources including installed Dither Kit.

`please-fix-model.ts` reuses office-review actions and operations records. Admitted persona scope controls issue/assign/accept/resolve/reopen transitions; evidence and current clause fingerprints govern resolution. Generic ERP mutations cannot bypass the workflow. No parallel ticket database is introduced.

Dither Kit's installed local source supplies daily financial charts via `office-charts.tsx`; range bands retain their true floors and ceilings, and the median remains a line. Existing specialised Wealthfolio charts retain privacy, activity markers and axes while using the same installed painter for fill masks. Registry provenance/update guidance: [Dither Kit integration](Dither%20Kit%20-%20Source%20Integration.md).

## Goals and finance add-on navigation

Family purposes → existing goals owner (`/goals`) → budget (`/spending/budget`), IPS (`/office/policy`) and responsibility register (`/office/business`). Fees and trading previews are finance children; connections/imports belong to Settings → Data, not a Swingfolio product category. Scope and provenance: [Architecture](Architecture.md#restored-goals-and-finance-add-on-shells).


## Portfolio restoration trace

Adopted IPS → `policyDashboardSignals` → six status cards on the actual Wealthfolio overview. Saved FinanceBook and investment input → `projectPreparedOffice` → donor account/holding/history APIs and the same allocation/FIRE analysis perimeter. Book entities, FX and eliminations → `buildFinancialSheets` → native three-statement summary/detail tables. Saved investment input → existing seeded `projectSecurities` → FIRE, liquidity/stress and sensitivity outputs. Return methods reuse saved performance observations and the existing metric definitions.

Numeric fields → shared `Input`, MoneyInput, QuantityInput and RollingNumberInput → existing form handlers and record owners. The supplied rolling-counter reference is credited in the [responsive control specification](../04%20-%20Design/Responsive%20Breakpoints%20And%20Numeric%20Controls.md). No Reactive CSS runtime is distributed.


## November handoff implementation

The current navigation and role contract supersedes older tab/dropdown descriptions above: see [navigation and settings](../design/navigation-and-settings.md). [Goals and simulation data flow](../03%20-%20Architecture/Goals%20And%20Simulation%20-%20Data%20Flow.md) records persistence and seeded model boundaries. [Local CI](../../ci/README.md) replaces hosted workflows. [Asset slots](../../assets/README.md) and [prompt history](../AI_PROMPTS_LOG.md) are maintained locally.

## Current content and provenance

Calendar samples and the prepared case now include the same labelled annual SFO review diary, including December and January. Cash-gift examples live in the Estate Planning ledger. The consolidated statements sit on Capital with the umbrella holding company, over the shared saved financial book. Accounting connections remain a step an admin configures. IPS art/culture classifications distinguish operating expenses, investments and grants. Source and license details remain in the distributed donor manifest: [content and provenance register](../design/content-and-provenance.md).


Navigation/profile glyphs: Reicon direct SVG factories → shared navigation config and navigation controls. Source and retained MIT notice are linked on About. Main history fill density is controlled solely by the canonical opacity tokens. [Navigation glyphs](../design/navigation-and-settings.md#navigation-glyphs).

Display currency and interaction controls → frontend `features/family-office/display-money.ts`, `currency-picker.tsx`, `metric-grid.tsx`, `pages/layouts/navigation/nav-tip.tsx` and `components/confirm-action.tsx`. See [Architecture](Architecture.md) and [Design](../04%20-%20Design/Design.md).

## Birdhouse

[Relationship and spending flows](Integration%20-%20Family%20Office%20Workspaces.md#relationship-book-and-spending) run through `relationship-crm-page.tsx`, `birdhouse-finance.ts` and `birdhouse-purchasing.ts`. The screen and model checks live in `birdhouse-screen.test.tsx` and `birdhouse.test.ts`.
