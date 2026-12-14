# Entry and profile flow

The public page opens with a **lazy splash**, then a **Pehchaan** (पहचान) hero slot, then project context. Longer write-ups open as models. Four doors follow:

| Door | Subtitle | Destination |
|---|---|---|
| **Account** | Enter the office as a role | `/portfolio/?choose-profile=1#/office/home` |
| **The Garden** | The courtyard of the family's knowledge | `/portfolio/?perspective=garden#/office/garden` |
| **The Counting House** | Finance and wealth management | `/portfolio/?perspective=counting-house#/office/finance` |
| **Birdhouse** | People, goals, calendar, and the office's work | `/portfolio/?perspective=birdhouse#/office/relationships` |

Hero Account opens the role selector directly. `/login.html`, `/splash.html` and `/verify.html` still exist as stubs into the same entry. In local `bun run dev`, the landing server proxies `/portfolio/` to the Vite Counting House (`VITE_BASE=/portfolio/`). The primary experience is **Golden Bird Family Office**, governed by the **ProjectGoldenBird Family Constitution**.

A visitor chooses a standing role: **Family Patriarch**, **Family Board**, **Managing Director**, **Associate**, or **Legal Counsel**. Every role enters the same Golden Bird office — charter, calendar, financial book, estate records and operational evidence — while navigation adapts to responsibility and to the chosen perspective. **Add profile** adds a member to this office. Each application load retains its immutable session scope while planning storage resolves to the primary office ID.

There is no surname chooser dialog on arrival and no custom-fork prompt on the landing page.

Entry order: role selector → first-visit onboarding → bird's-eye financial overview at `/office/home`. The left navigation keeps **the Garden**, **the Counting House** and **Birdhouse** as separate sections with their pages visible. Later visits skip onboarding. The seeded relationship book lives at `/office/relationships`. The landing sliders try one market move and one spending change. The 500-path model stays on its own page.

## Perspectives inside the office

- **The Garden** — Angan knowledge tree, 16-week curriculum, family charter, IPS, review, sign-off, `please fix`, estate planning and the Nest facade. Family Patriarch, Family Board and Managing Director open the tree; Associate keeps the Nest only.
- **The Counting House** — capital, portfolio, statements and the stochastic lab.
- **Birdhouse** — goals, calendar, CRM and ERP task and ownership surfaces.

One shared record set. Office identity, saved-data export/import and display preferences live inside Settings.

## Who can enter the three houses

Navigation uses `routeAllowed` against the standing role. Denied deep links return to `/office/home`.

| Surface | Roles |
|---|---|
| **Home** (`/office/home`) | Every role |
| **The Garden** | Family Patriarch, Family Board, Managing Director (Nest also Associate) |
| **The Counting House** | Staff plus Family Board on capital overview; Legal Counsel reaches portfolio/stochastic, not capital overview |
| **Birdhouse** | Every role (calendar and tasks are staff; capital requests also Family Board) |
| **Settings / About** | Staff only (not Family Board or Legal Counsel) |
| **Legacy case / sources** | Leaders only; `/office/governance` and `/office/estate` redirect into `/office/business` for Garden roles |

The Counting House door targets capital (`#/office/finance`). Roles that cannot open capital soft-land on the first Counting House page they may use (Legal Counsel → portfolio / stochastic). Denied deep links outside every house return to `/office/home` with a short explanation.

Product facts and vision: [Identity](../00%20-%20Canonical/Identity.md) · [Vision](../00%20-%20Canonical/Vision%20-%20ProjectGoldenBird.md) · [Flow](../04%20-%20Design/Flow%20-%20Perspectives%20And%20Entry.md).

## Profile engine integration

The static adapter dispatches profile state/create/update/unlock/lock commands to `local-engine.ts` through the existing profile API. `ProfileShell` consumes that command boundary and renders the role cards. Choosing a profile reloads into its immutable scope; locking revokes it and returns to role entry. Local storage errors retain recovery state.

## Consolidated roles

The Managing Director and CEO share one profile; Associate and Family Technician share one profile and the same `please fix` repair permissions. Legacy role IDs resolve to their consolidated role when selecting, unlocking or editing.
