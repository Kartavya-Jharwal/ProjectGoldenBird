# Opening experience

Authored source: repo-root `golden-bird-new splash and new hero-v5.html`, kept here as `hero-v5-source.html`. Name-first post-intro plane also follows `EVEN NEWER HERO.html` (product order: name → Pehchaan → oak).

Live wiring:
- `opening.css` / `opening.js` — cinematic intro (typing, powder, paper cards, iris dive)
- `landing-transitions.js` — Lenis smooth scroll + GSAP ScrollTrigger enters between name hero → Pehchaan → oak → context (after `goldenbird:ready`; skips on `prefers-reduced-motion`)
- Ingested by `apps/web/src/index.html` (intro → name hero with Dive / Set up → Pehchaan identity → oak → rest)

Preview the standalone source at `/opening/hero-v5-source.html`. Speed up the intro with `/?speed=8`.
