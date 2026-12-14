# ProjectGoldenBird

**A modern family heirloom.** An AGPLv3 single-family office platform for business-owning families, uniting **The Gift** (with **Pehchaan**), **the Garden (Angan)**, **the Counting House**, **Birdhouse**, **the Nest**, **the Seal** and **the Commons**.

- **Vision & status line:** [`docs/00 - Canonical/Vision - ProjectGoldenBird.md`](docs/00%20-%20Canonical/Vision%20-%20ProjectGoldenBird.md)
- **Canonical identity:** [`docs/00 - Canonical/Identity.md`](docs/00%20-%20Canonical/Identity.md)
- **Fork lineage:** [`docs/00 - Canonical/Lineage - FamilyBizness Fork.md`](docs/00%20-%20Canonical/Lineage%20-%20FamilyBizness%20Fork.md)
- **Upstream PoC:** [FamilyBizness](https://github.com/Kartavya-Jharwal/FamilyBizness)

Families inherit assets, not context. ProjectGoldenBird is built for micro single-family offices — too complex for spreadsheets and informal governance, too sovereign to dissolve into a multi-family office — carried to them by a trusted caretaker at a family milestone.

## Inside the workspace

1. **The Gift (`/`).** The landing page presents the Golden Bird rationale, the four movements (the Occasion, the Object & Seal, the Monorepo in the Beak, and Pehchaan), the architecture of the heirloom and The Commons.
2. **Role-based entry (`/login.html` → `/portfolio/?choose-profile=1#/office/home`).** Sign in as Family Patriarch, Family Board, Managing Director, Associate or Legal Counsel. Menus adapt to standing around the shared Golden Bird office.
3. **The Counting House.** Stewardship overview, consolidated capital, financial sheets, allocation, risk X-ray, FIRE projections, stochastic process lab and Monte Carlo scenarios.
4. **The Garden.** Knowledge tree (Angan), charter, IPS, review, sign-off and the `please fix` legality repair workflow — constitution as code on the shared record set.
5. **Birdhouse.** CRM and ERP perspective: relationships, Family Council calendar, goals, accountable tasks and multi-generational milestones.
6. **Settings.** Role switching, appearance, accessibility, portable JSON export/import and office reset.

## Quick start

Requires [Bun](https://bun.sh).

```bash
bun install
bun install --cwd apps/portfolio
bun run dev       # landing shell only: http://localhost:3000
bun run build     # landing and office workspace into dist/
bun run preview   # combined preview: http://localhost:4173
```

## Layout

| Path | Role |
|------|------|
| `apps/web` | Public landing (The Gift), platform methods and search metadata (`robots.txt`, `sitemap.xml`, `llms.txt`) |
| `apps/portfolio` | Office workspace (Garden, Counting House, Birdhouse) for Golden Bird — Bun and Vite |
| `packages/tokens` | Design tokens: the single source of truth for colours, fonts and spacing |
| `assets/` | Landing imagery, favicons and sharing card assets |
| `upstream/` | Origins and attribution for donor-derived foundations |
| `docs/` | Plain Markdown documentation in numbered folders |
| `donor/contenders/` | Local contender clones, never committed |
| `ci/` | Build, preview and verification scripts |

## Documentation

- [Vision - ProjectGoldenBird](docs/00%20-%20Canonical/Vision%20-%20ProjectGoldenBird.md) and [Identity](docs/00%20-%20Canonical/Identity.md)
- [Golden Bird - English Law Case](docs/00%20-%20Canonical/Golden%20Bird%20-%20English%20Law%20Case.md) and [Constitution Source](docs/00%20-%20Canonical/Golden%20Bird%20-%20Constitution%20Source.md)
- [Architecture](docs/03%20-%20Architecture/Architecture.md), [Trace](docs/03%20-%20Architecture/Trace.md) and [Donors - Frontend Contribution Ledger](docs/03%20-%20Architecture/Donors%20-%20Frontend%20Contribution%20Ledger.md)
- [Design](docs/04%20-%20Design/Design.md) and [Landing imagery](docs/04%20-%20Design/Assets%20-%20Landing%20Imagery.md)
- [Pillars](docs/05%20-%20Requirements/Pillars.md) and [Auth Flow](docs/05%20-%20Requirements/Auth%20Flow.md)
- [Literature and references](docs/01%20-%20Notes/Literature%20-%20References.md)

## Open source and licences

ProjectGoldenBird is AGPLv3 and **keeps the same donor licence management** inherited from FamilyBizness. Adapted code from Wealthfolio, Ghostfolio, ERPNext, Cal.diy and Dither Kit retains each project's own licence (AGPL, GPL and MIT). The [donor ledger](docs/03%20-%20Architecture/Donors%20-%20Frontend%20Contribution%20Ledger.md) and the in-app attribution manifest record what came from where — preserve all notices when shipping or forking further.

Analysis is structured for adviser review and does not constitute regulated investment, tax or legal advice.

## For coding agents

Read [`AGENTS.md`](AGENTS.md) and [`docs/00 - Canonical/Vision - ProjectGoldenBird.md`](docs/00%20-%20Canonical/Vision%20-%20ProjectGoldenBird.md) before changing anything.
