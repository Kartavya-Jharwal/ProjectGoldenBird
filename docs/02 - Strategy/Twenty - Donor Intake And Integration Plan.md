# Twenty - Donor Intake And Integration Plan

Intake started 11 December 2026. The clone is a local reference. The [contribution ledger](../03%20-%20Architecture/Donors%20-%20Frontend%20Contribution%20Ledger.md) tracks the host adaptations. Product facts remain in [Identity](../00%20-%20Canonical/Identity.md).

## Source and setup

| Field | Recorded value |
|---|---|
| Donor | Twenty CRM |
| Source | https://github.com/twentyhq/twenty.git |
| Local folder | `donor/contenders/twenty` |
| Captured commit | `00e21fb892d3ef7196114067bff77fcf4d26df43` |
| Source commit timestamp | `2026-12-11T20:20:30Z` |
| Source commit subject | `i18n - translations (#33141)` |
| Capture form | Shallow clone, depth 1, branch `main`. Nested Git metadata retained. |
| Package version seen | `twenty-ui` `2.72.0` |
| Install/runtime status | Not installed. No `yarn`, Postgres, Redis, BullMQ, or `twenty-server` process was started. |

The parent repository ignores `donor/**` except the README placeholders. `git check-ignore` matches `donor/contenders/twenty/LICENSE`. No Twenty source is staged.

Windows path length blocked the first checkout inside `packages/twenty-server`. The worktree was restored with `core.longpaths` enabled for this clone only. That setting lives in the clone's local Git config, not in the parent repository.

## Licence

The root `LICENSE` is AGPLv3, with two qualifications recorded in that file:

- Files marked `/* @license Enterprise */` are commercial. They stay untouched and are not activated.
- `twenty-ui`, `twenty-shared`, the CLI, the SDKs, `create-twenty-app`, and `packages/twenty-apps` are MIT, as named in the root licence.

An additional AGPLv3 section 7 permission covers applications that only use Twenty's published APIs. Adapting Twenty's own frontend into this host is a modification of Twenty, so the AGPL notices stay with any copied frontend code.

## What this intake is for

Twenty supplies the CRM visual system: `packages/twenty-front` (React, Apollo, Jotai) and `packages/twenty-ui` (MIT design system). Theme tokens live under `packages/twenty-ui/src/theme/`, including `theme-light.css`, `theme-dark.css`, and `constants/ThemeLight.ts`. The host tab that eventually mounts this UI keeps that visual system. `twenty-server`, Redis, and Postgres stay out of the shipped app.

The family calendar and the ERPNext-shaped task, staff, and milestone records already in the host remain the office data. This intake does not replace them.

## Frontend modules present at this commit

Top-level folders under `packages/twenty-front/src/modules/`:

`accounts`, `activities`, `advanced-text-editor`, `ai`, `ai-chat`, `analytics`, `apollo`, `app`, `applications`, `auth`, `browser-event`, `captcha`, `chat`, `client-config`, `command-menu`, `command-menu-item`, `companies`, `conditional-availability`, `context-store`, `dashboards`, `domain-manager`, `dropdown-context-state-management`, `error-handler`, `file`, `file-upload`, `front-components`, `geo-map`, `getting-started`, `inbox`, `information-banner`, `keyboard-shortcut-menu`, `layout-customization`, `legacy-ai-chat`, `localization`, `log-console`, `logic-functions`, `marketplace`, `mcp-servers`, `media-access`, `mention`, `metadata-error-handler`, `metadata-store`, `navigation`, `navigation-menu-item`, `object-core`, `object-metadata`, `object-record`, `onboarding`, `page-layout`, `pane-page`, `people`, `queue-job`, `record-export`, `related-record-paths`, `salesfarce`, `settings`, `settings-form-ai`, `side-panel`, `sign-in-background-mock`, `skill-suggestion`, `spreadsheet-import`, `sse-db-event`, `support`, `tab-presence`, `types`, `ui`, `users`, `validation-rules`, `views`, `web-push`, `workflow`, `workspace`, `workspace-invitation`, `workspace-member`.

That list is the inventory boundary. It is not a claim that any module runs inside Golden Bird.

## Token map

Recorded from `packages/twenty-ui/src/theme/theme-light.css` and `constants/ThemeCommon.ts` at the captured commit. `theme-light.css` is generated. Do not hand-edit it.

Twenty tokens stay inside the CRM tab. They are scoped on that tab's root (the donor's `.light` / `.dark` classes and the `--t-*` variables). They do not replace `:root` in `packages/tokens/tokens.css`. The Counting House, calendar, and ERPNext-shaped task list keep the canonical tokens until a later pass restyles them on purpose.

| Concern | Twenty (`--t-*`) | Canonical (`--design-*`) | Decision |
|---|---|---|---|
| Font | `Inter, sans-serif` | Inter Variable, Inter, Rubik Arabic | Already the same family. The tab uses Twenty's stack. The office keeps Rubik Arabic in the fallback. |
| Surface | White primary, near-white secondary (`display-p3` 0.988) | Flexoki warm paper (`--design-light-bg`) | Tab uses Twenty white. Office paper stays. |
| Text | Primary `display-p3` 0.2, secondary 0.4 | Near-black text, warm muted text | Tab uses Twenty ink. |
| Accent | Blue scale `--t-accent-accent1` … `accent12`, primary around `0.83 0.87 1` | Chart and series palettes for finance | Tab uses the Twenty blue scale. Chart colours stay canonical. |
| Spacing | 4px grid, `--t-spacing-1` = 4px through `--t-spacing-32` = 128px | Office layout sizes (control height, chart gaps) | Tab uses the 4px grid. |
| Radius | 2 / 4 / 8 / 12 / 16 / 20px | Card 7px, plus ember, cupertino, and navigation radii | Tab uses Twenty radii. Office radii stay. |
| Chrome | Side panel 500px, table cell padding 8px, modal widths 300–1200px | Calendar hour height, ERP board column width | Those chrome sizes exist only for the CRM tab. |

`theme-light.css` also embeds a noise-image data URI on `--t-background-noisy`. Mounting the generated sheet brings that asset in as CSS. It is not copied into `packages/tokens`.

## Record map

Twenty's standard objects are metadata-driven. `people` and `companies` in `twenty-front` are modules over that metadata, not a second person table to import. The host records below stay the source.

| Twenty module | What it shows | Host record |
|---|---|---|
| `people` | Person list and record page | Governance `Person`, grouped by the office directory categories |
| `companies` | Company list and record page | Governance entities. Golden Bird Holdings Ltd and Golden Bird Hospitality Ltd are the seeded companies |
| `activities` | Notes, tasks, and calendar events on a record | `Obligation` meetings and tasks. Booking from the directory already writes a meeting |
| `views`, `object-record`, `object-metadata` | Table, board, and side panel over one object | Presentation only. Rows are the records above, not a GraphQL workspace |
| `navigation` | CRM sidebar | A later host route. It does not replace the office shell |
| `file` | Attachments | Stewardship evidence notes |
| `workspace-member` | Members of the CRM workspace | The same people, in their office roles |

Left unmounted: `auth`, `onboarding`, `getting-started`, `marketplace`, `mcp-servers`, `workflow`, `ai`, `ai-chat`, `analytics`, `billing` fields under `workspace`, `spreadsheet-import`, and `web-push`. Files marked `@license Enterprise` stay unread for adaptation.

## Host integration

The relationship book uses the office theme and the existing people, companies and meetings. The host owns storage and routing.

Birdhouse tabs that map to the Twenty inventory without mounting the Twenty server:

| Tab | Host records |
|---|---|
| People / Companies | Relationship directory + governance people and entities |
| Pipeline / Inbox / Work / Contracts | Deals, reviews, obligations, agreements, supplier requests |
| Files | Stewardship evidence notes (`OfficeDocument`) |
| Members | Governance people as workspace members, plus ERPNext-shaped staff rows |
| Budget | Finance-book forecast headroom that supplier requests already consume |

Still unmounted: auth, onboarding, marketplace, MCP, workflow, AI chat, spreadsheet import, web push, and every `@license Enterprise` file.
