# ProjectGoldenBird — Claude / coding-agent rules

Mirror of project rules for Claude Code and similar agents. Keep aligned with `AGENTS.md` and `.cursor/rules/`.

## Product (canonical)

See `docs/00 - Canonical/Identity.md` and `docs/00 - Canonical/Vision - ProjectGoldenBird.md` — do not redefine name, audience, form, or pillars elsewhere. The vision's status note is the only place that separates what runs from what is pretotype; write all other product prose in the present tense of the vision.

ProjectGoldenBird is a bespoke single-family office platform and modern family heirloom forked from FamilyBizness: **The Gift** (with **Pehchaan**), **the Garden (Angaan)**, **the Counting House**, **Birdhouse**, **the Nest**, **the Seal** and **the Commons** (AGPLv3). Primary office: **Golden Bird Family Office** (`Golden Bird Holdings Ltd`). Primary jurisdiction: India, with the UK and Singapore as rule packs.

## Build posture

1. Start **minimal**. Scaffold around the product; do not build the full app.
2. Prefer **contender refactor path**: clone into `donor/contenders/` → static web UI → fit into this monorepo.
3. Never commit contender clones (`donor/` is gitignored aside from READMEs).
4. No full auth, portfolio engines, or financial models unless explicitly requested.
5. Docs = plain Markdown under `docs/` only. MkDocs is retired; never add a docs site generator.
6. Deploy = `GITHUB_PAGES=1 bun run build`, then force-push `dist/` to the `gh-pages` branch. `main` does not deploy. Live: https://kartavya.tech/FamilyBizness/.
7. Search and sharing files (`robots.txt`, `sitemap.xml`, `llms.txt`, Open Graph, JSON-LD) are described in `AGENTS.md`.

## Structure rules

- Numbered function folders: `01 - Notes/`, `02 - Strategy/`, `03 - Architecture/`, `04 - Design/`, `05 - Requirements/`, `06 - Operating Model/`, plus `00 - Canonical/`.
- One home per topic.
- Names: `Subject - Description.ext`, Title Case; date-prefix only when time-sensitive; no version suffixes.
- One-line README when a new folder’s purpose isn’t obvious.
- Trace + Architecture + Design.md stay load-bearing.
- Tokens: **only** `packages/tokens/tokens.css`.

## Release blockers

Poor contrast and overlapping chart labels block release. Render and verify visually before shipping UI.

## Cold visit (document / stubs)

Lazy splash → Pehchaan hero → context → models → four doors. Legacy login/splash/verify stubs remain. See `docs/05 - Requirements/Auth Flow.md`.

## Commands

```bash
bun install
bun run dev      # apps/web
bun run build    # → dist/
bun run preview  # serve dist/
```

## Agent skills

### Issue tracker

Issues live as markdown files under `.scratch/`. No pull requests. See `docs/agents/issue-tracker.md`.

### Triage labels

Five default roles, each label equal to its name. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one glossary and `docs/adr/` when those files exist. Until then, product language comes from `docs/00 - Canonical/Identity.md` and the vision. See `docs/agents/domain.md`.

Repo skills live under `.agents/skills/` (pin in `skills-lock.json`). Machine-local stacks: tstack, gstack Core-10, and Cursor `/add-plugin pstack`.
