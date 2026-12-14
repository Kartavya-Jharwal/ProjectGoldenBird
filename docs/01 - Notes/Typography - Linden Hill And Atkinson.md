# Typography — Linden Hill and Atkinson Hyperlegible Next

Canonical stacks live in [`packages/tokens/tokens.css`](../../packages/tokens/tokens.css). Loaders live in [`packages/tokens/fonts.css`](../../packages/tokens/fonts.css).

## Roles

| Role | Face | Where it shows |
|---|---|---|
| **Display / headers / hero wordmark** | Linden Hill (`"linden-hill"` / `"Linden Hill"`), weight 400, roman and italic | Site headers, `ProjectGoldenBird` wordmark text, landing `h1`–`h3`, door titles |
| **Garden write-ups** | Linden Hill alone | Every surface in Angan / the Garden long-form pages — body, chrome, splash, inspector |
| **Body UI** | Atkinson Hyperlegible Next (variable, ital + wght 200–800) | Rest of the public site and office UI body copy |
| **Brand roundel (FB · GB)** | Local **Inter Variable** (`apps/web/public/fonts/Inter-Variable.woff2`) | The circular mark beside the wordmark |

## Loading

1. **Adobe Fonts (Typekit)** — kit `men5csl`, family name `"linden-hill"`: `https://use.typekit.net/men5csl.css`
2. **Fontsource CDN (fallback)** — same OFL face as `"Linden Hill"`: `https://cdn.jsdelivr.net/fontsource/css/linden-hill@5.3.0/index.css`
3. **Google Fonts** — Atkinson Hyperlegible Next variable: `https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:ital,wght@0,200..800;1,200..800&display=swap`

The CSS stack lists both Linden Hill names so either host satisfies `font-family`. Tokens expose `--design-font-display`, `--design-font-garden`, `--design-font-sans` (Atkinson), and `--design-font-brand` (local Inter).

## Product rule

Do not invent a third display face for marketing or the Garden. Keep donor licence notices for Inter / Merriweather / JetBrains where those files remain as fallbacks in the Counting House theme packs.
