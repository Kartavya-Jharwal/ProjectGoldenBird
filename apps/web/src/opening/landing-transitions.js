/**
 * Inter-section landing motion: Lenis smooth scroll + GSAP ScrollTrigger enters.
 * Additive on existing section boundaries (#landing-hero → #pehchaan-identity → #pehchaan → #context).
 * Starts only after intro retires (goldenbird:ready); respects prefers-reduced-motion and inert shell.
 */
const CDN = {
  gsap: "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js",
  scrollTrigger: "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js",
  lenis: "https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js",
};

const STAGES = [
  "#landing-hero",
  "#pehchaan-identity",
  "#pehchaan",
  "#context",
];

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const loadScript = (src) =>
  new Promise((resolve) => {
    if ([...document.scripts].some((s) => s.src === src)) {
      resolve(true);
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.append(s);
  });

const limit = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(false), ms))]);

async function ensureLibs() {
  let gsap = window.gsap || null;
  if (!gsap) {
    await limit(loadScript(CDN.gsap), 2000);
    gsap = window.gsap || null;
  }
  if (!gsap) return { gsap: null, Lenis: null };

  if (!gsap.core.globals().ScrollTrigger) {
    await limit(loadScript(CDN.scrollTrigger), 2000);
  }
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  let LenisCtor = window.Lenis || null;
  if (!LenisCtor) {
    await limit(loadScript(CDN.lenis), 2000);
    LenisCtor = window.Lenis || null;
  }
  return { gsap, Lenis: LenisCtor };
}

function navOffset() {
  const header = document.querySelector(".site-header");
  return header ? Math.round(header.getBoundingClientRect().height) + 8 : 0;
}

function wireAnchors(lenis) {
  document.addEventListener(
    "click",
    (event) => {
      const link = event.target.closest?.('a[href^="#"]');
      if (!link || link.hasAttribute("data-lenis-prevent")) return;
      if (document.body.classList.contains("intro-active")) return;
      const href = link.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: -navOffset(), duration: 1.15 });
      if (href === "#main") {
        target.focus?.({ preventScroll: true });
      }
    },
    true,
  );
}

function nameHeroPresence(gsap) {
  const hero = document.getElementById("landing-hero");
  if (!hero) return;
  const seal = hero.querySelector(".opening-seal");
  const title = hero.querySelector("h1");
  const tagline = hero.querySelector(".name-hero-tagline");
  const cta = hero.querySelector(".hero-cta");
  const bits = [seal, title, tagline, cta].filter(Boolean);
  if (!bits.length) return;

  // Soft settle after intro iris — never flash to hidden (hero already revealed).
  gsap.fromTo(
    bits,
    { y: 16 },
    { y: 0, duration: 0.95, stagger: 0.08, ease: "power3.out", clearProps: "transform" },
  );
  if (seal) {
    gsap.fromTo(
      seal,
      { scale: 1.06 },
      { scale: 1, duration: 1.05, ease: "power2.out", clearProps: "transform" },
    );
  }
}

function sectionEnters(gsap) {
  const ScrollTrigger = gsap.core.globals().ScrollTrigger || window.ScrollTrigger;
  if (!ScrollTrigger) return;

  const pehchaan = document.getElementById("pehchaan-identity");
  if (pehchaan) {
    const kicker = pehchaan.querySelector(".identity-kicker");
    const heading = pehchaan.querySelector("h2");
    const copy = pehchaan.querySelector(".identity-copy");
    const cta = pehchaan.querySelector(".hero-cta");
    const parts = [kicker, heading, copy, cta].filter(Boolean);
    gsap.from(parts, {
      autoAlpha: 0,
      y: 36,
      duration: 0.95,
      stagger: 0.12,
      ease: "power3.out",
      immediateRender: false,
      scrollTrigger: {
        trigger: pehchaan,
        start: "top 78%",
        once: true,
      },
    });
  }

  const oak = document.getElementById("pehchaan");
  if (oak) {
    const inner = oak.querySelector(".hero-inner");
    const portrait = oak.querySelector(".family-hero-portrait");
    const footnote = oak.querySelector(".hero-footnote");
    if (inner) {
      gsap.from(inner.children, {
        autoAlpha: 0,
        y: 32,
        duration: 0.9,
        stagger: 0.1,
        ease: "power3.out",
        immediateRender: false,
        scrollTrigger: { trigger: oak, start: "top 75%", once: true },
      });
    }
    if (portrait) {
      gsap.from(portrait, {
        autoAlpha: 0,
        y: 48,
        scale: 1.04,
        duration: 1.15,
        ease: "power2.out",
        immediateRender: false,
        scrollTrigger: { trigger: portrait, start: "top 85%", once: true },
      });
      const img = portrait.querySelector("img");
      if (img) {
        gsap.fromTo(
          img,
          { yPercent: 6 },
          {
            yPercent: -4,
            ease: "none",
            scrollTrigger: {
              trigger: oak,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }
    }
    if (footnote) {
      gsap.from(footnote, {
        autoAlpha: 0,
        y: 16,
        duration: 0.7,
        ease: "power2.out",
        immediateRender: false,
        scrollTrigger: { trigger: oak, start: "top 60%", once: true },
      });
    }
  }

  const context = document.getElementById("context");
  if (context) {
    const label = context.querySelector(".section-label");
    const grid = context.querySelector(".section-heading-grid");
    const bits = [label, grid].filter(Boolean);
    gsap.from(bits, {
      autoAlpha: 0,
      y: 40,
      duration: 0.95,
      stagger: 0.14,
      ease: "power3.out",
      immediateRender: false,
      scrollTrigger: {
        trigger: context,
        start: "top 80%",
        once: true,
      },
    });
  }
}

function startLenis(LenisCtor, gsap) {
  const lenis = new LenisCtor({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: false,
  });

  document.documentElement.classList.add("lenis", "lenis-smooth");
  wireAnchors(lenis);

  const ScrollTrigger = gsap.core.globals().ScrollTrigger || window.ScrollTrigger;
  if (ScrollTrigger) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }

  window.GoldenBird = window.GoldenBird || {};
  window.GoldenBird.lenis = lenis;
  return lenis;
}

let started = false;

async function initLandingTransitions() {
  if (started || reducedMotion()) return;
  if (document.body.classList.contains("intro-active")) return;
  const intro = document.getElementById("intro");
  if (intro && !intro.inert && intro.getAttribute("aria-hidden") !== "true") return;

  started = true;
  document.documentElement.dataset.landingMotion = "pending";

  const { gsap, Lenis: LenisCtor } = await ensureLibs();
  if (!gsap) {
    document.documentElement.dataset.landingMotion = "none";
    return;
  }

  document.documentElement.classList.add("landing-motion");
  document.documentElement.dataset.landingMotion = LenisCtor ? "gsap+lenis" : "gsap";

  // Stage markers stay markup-stable for sibling ingest; only motion classes are additive.
  STAGES.forEach((sel) => {
    document.querySelector(sel)?.classList.add("landing-stage");
  });

  nameHeroPresence(gsap);
  sectionEnters(gsap);
  if (LenisCtor) startLenis(LenisCtor, gsap);

  const ScrollTrigger = gsap.core.globals().ScrollTrigger || window.ScrollTrigger;
  ScrollTrigger?.refresh();
}

function boot() {
  if (reducedMotion()) {
    document.documentElement.dataset.landingMotion = "reduced";
    return;
  }
  if (document.body.classList.contains("opening-ready") && !document.body.classList.contains("intro-active")) {
    initLandingTransitions();
    return;
  }
  document.addEventListener("goldenbird:ready", () => initLandingTransitions(), { once: true });
}

boot();
