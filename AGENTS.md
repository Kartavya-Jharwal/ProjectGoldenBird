# Project GoldenBird — agent rules

Read [`docs/00 - Canonical/Identity.md`](docs/00%20-%20Canonical/Identity.md) before inventing product facts. Lineage: [`docs/00 - Canonical/Lineage - FamilyBizness Fork.md`](docs/00%20-%20Canonical/Lineage%20-%20FamilyBizness%20Fork.md). Vision: [`docs/00 - Canonical/Vision - ProjectGoldenBird.md`](docs/00%20-%20Canonical/Vision%20-%20ProjectGoldenBird.md).

The vision's status note is the only place that separates what runs from what is pretotype. Write all other product prose in the present tense of the vision; don't scatter "preview", "planned" or "not implemented" hedges through it.

## What this is

**Project GoldenBird** — bespoke development fork of FamilyBizness. Wealth management for an SFO: estate planning + family-business financial affairs across generations. Form: product/feature line starting from the FamilyBizness browser MVP. Audience: patriarchs, family board, CEO/MDs. Keep donor licence notices and the contribution ledger intact.

## Do / don’t

- **Do** scaffold, document, and integrate via contender → static UI → fit into `apps/web`.
- **Don’t** vibe-code the full app from scratch. **Don’t** build real auth, portfolio engines, or financial models until asked.
- **Don’t** commit anything under `donor/` except the README placeholders. Contender clones stay local.

## Folder & naming

- Numbered, function-named folders (`01 - Notes/`, `02 - Strategy/`, …), most-used first.
- **One home per topic** — never two copies of the same fact or doc.
- File names: `Subject - Description.ext`, Title Case. Date-prefix only for time-sensitive docs. **No version numbers** (Git is history).
- New folder whose purpose isn’t obvious → one-line `README.md`.

## Canonical facts & tokens

- Load-bearing facts (identity, key names, headline numbers, definitions) live in **one** canonical file under `docs/00 - Canonical/`. Everywhere else **links**.
- Design tokens (colours, fonts, spacing) live in **`packages/tokens/tokens.css` only**. Never hardcode from memory.
- Keep Trace (`docs/03 - Architecture/Trace.md`), Architecture, and a reasonable Design.md current.

## UI quality (release blockers)

- Unreadable text (poor contrast) and overlapping chart labels are **release blockers**. Render, look/screenshot, verify before shipping.

## Docs

Plain Markdown under `docs/` only. MkDocs and other documentation site generators are retired; do not add `mkdocs.yml` or a docs site. References and reading live in [`docs/01 - Notes/Literature - References.md`](docs/01%20-%20Notes/Literature%20-%20References.md).

## Web preview and deploy

- `apps/web` → Bun static site → `dist/` → GitHub Pages (and secondary Cloudflare Pages pipeline).
- Entry: lazy splash → Pehchaan hero slot → project context → closed model write-ups → four doors (Account, the Garden, the Counting House, Birdhouse).
- Primary office is **Golden Bird Family Office** (`Golden Bird Holdings Ltd`). No landing surname chooser or custom-fork prompt; Settings → Data → "Wipe and restart office" clears local and session storage.

## Search, sharing and agent files

- `apps/web/public/robots.txt`, `sitemap.xml` and `llms.txt` ship at the site root.
- Sharing cards (Open Graph and Twitter) and JSON-LD live in `apps/web/src/index.html`; the Counting House has its own in `apps/portfolio/apps/frontend/index.html`. Card image: `assets/seo/open-graph.png` (1200×630).
- Redirect stubs (`login`, `splash`, `verify`, `legacy`) carry `noindex`.

## Agent skills (optional toolchain)

- **Repo:** [Matt Pocock skills](https://github.com/mattpocock/skills) under `.agents/skills/`; pin in `skills-lock.json`. Issue tracker, triage labels and domain docs: [`docs/agents/`](docs/agents/).
- **This machine (Cursor):** **tstack** and **gstack** Core-10 live under the user skills folder; gstack checkout at `C:\Users\KJ\gstack` (re-run its `setup --host cursor` after upgrades).
- **pstack:** marketplace plugin registered; local fallback under `%USERPROFILE%\.cursor\plugins\local\pstack`.

Aligned with `CLAUDE.md` and `.cursor/rules/`.
