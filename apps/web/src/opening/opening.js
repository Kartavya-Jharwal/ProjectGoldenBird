/* Opening experience from golden-bird-new splash and new hero-v5.html */
const CONFIG = {
  languages: [
    ["Family", "English", "en"],
    ["परिवार", "Hindi", "hi"],
    ["家庭", "Mandarin Chinese", "zh-Hans"],
    ["Keluarga", "Malay", "ms"],
    ["குடும்பம்", "Tamil", "ta"],
    ["屋企人", "Cantonese", "yue"],
    ["家族", "Japanese", "ja"],
    ["Keluarga", "Bahasa Indonesia", "id"],
    ["가족", "Korean", "ko"],
    ["પરિવાર", "Gujarati", "gu"],
    ["परिवार", "Marwari", "mrw"],
    ["ਪਰਿਵਾਰ", "Punjabi", "pa"],
    ["कुणबा", "Haryanvi", "bgc"],
    ["परिवार", "Bhojpuri", "bho"],
    ["परिवार", "Awadhi", "awa"],
    ["परिवार", "Braj", "bra"],
    ["Семья", "Russian", "ru"],
    ["عائلة", "Arabic", "ar", "rtl"],
    ["خاندان", "Urdu", "ur", "rtl"],
    ["Familie", "German", "de"],
    ["Famille", "French", "fr"],
    ["Familia", "Spanish", "es"],
    ["Familia", "Latin", "la"],
    ["Familie", "Romanian", "ro"],
    ["Famiglia", "Italian", "it"],
    ["Família", "Portuguese", "pt"],
    ["Familia", "Mexican Spanish", "es-MX"],
    ["Family", "Jamaican English", "en-JM"],
    ["Fambily", "Jamaican Patois", "jam"],
    ["Family", "Nigerian English", "en-NG"],
    ["Fámíli", "Nigerian Pidgin", "pcm"],
    ["Family", "Ghanaian English", "en-GH"],
    ["Family", "Kenyan English", "en-KE"],
    ["Family", "South African English", "en-ZA"],
    ["Teaghlach", "Irish / Gaeilge", "ga"],
    ["Family", "English", "en"],
  ],
  pillars: [
    ["Pehchaan", "The family’s identity and prestige."],
    ["Angan", "The data lake and family curriculum."],
    ["The Counting House", "Finance and wealth management."],
    ["Birdhouse", "CRM and the operating ERP model."],
  ],
  squares: 10,
  cardAngles: [-8, 9, -6, 7],
  cardEntryAngles: [-23, 24, -18, 20],
  timing: {
    familyFirst: 0.95,
    familyLast: 1.1,
    familyFast: 0.115,
    familySlow: 0.265,
    charBase: 0.046,
    lineLag: 0.24,
    philosophyHold: 2.0,
    powder: 1.7,
    introHold: 0.65,
    loader: 9.0,
    cardDuration: 1.48,
    readHold: 5.0,
    dive: 1.65,
  },
  cardTriggers: [0.08, 0.28, 0.48, 0.68],
  speed: Math.min(20, Math.max(0.25, Number(new URLSearchParams(location.search).get("speed")) || 1)),
};

const $ = (id) => document.getElementById(id);
const q = (s, p = document) => [...p.querySelectorAll(s)];
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, p) => a + (b - a) * p;
const smooth5 = (x) => {
  x = clamp(x);
  return x * x * x * (10 + x * (-15 + 6 * x));
};
const early = (x) => {
  x = clamp(x);
  return x * x * x * (20 + x * (-45 + x * (36 - 10 * x)));
};
const late = (x) => 1 - early(1 - clamp(x));
const expS = (x) => {
  const s = smooth5(x);
  const k = 3.2;
  return 0.5 + (0.5 * Math.tanh(k * (s - 0.5))) / Math.tanh(k / 2);
};
function bezier(x1, y1, x2, y2) {
  const b = (t, a, c) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * c + t * t * t;
  return (x) => {
    if (x <= 0 || x >= 1) return clamp(x);
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      if (b(m, x1, x2) < x) lo = m;
      else hi = m;
    }
    return b((lo + hi) / 2, y1, y2);
  };
}
let editorial = bezier(0.48, 0, 0.22, 1);
const progress = (t, start, duration, ease = smooth5) => ease(clamp((t - start) / duration));
function keys(t, knots) {
  if (t <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) {
    const [end, value, ease = smooth5] = knots[i];
    const [start, prev] = knots[i - 1];
    if (t <= end) return mix(prev, value, ease((t - start) / (end - start)));
  }
  return knots.at(-1)[1];
}
const transform = (x = 0, y = 0, s = 1) => `translate3d(${x}px,${y}px,0) scale(${s})`;
const noteTransform = (x, y, s, r) => `translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${s})`;
function noteAngle(u, i) {
  const rest = CONFIG.cardAngles[i];
  const entry = CONFIG.cardEntryAngles[i];
  const p = progress(u, 0.1, 0.9, early);
  const v = clamp((u - 0.48) / 0.52);
  const tail = Math.sin(Math.PI * 2 * v) * Math.exp(-3.5 * v) * Math.sin(Math.PI * v) ** 2;
  return mix(entry, rest, p) + Math.sign(rest) * 3.2 * tail;
}

const timing = CONFIG.timing;
let clock = null;
let finished = false;
let lastScene = "";
let lastWord = -1;
let lastCard = -1;

function build() {
  q("[data-words]").forEach((line) => {
    line.replaceChildren();
    line.dataset.words.split(" ").forEach((w, i) => {
      if (i) line.append(" ");
      const outer = document.createElement("span");
      outer.className = "opening-typed-word";
      for (const ch of w) {
        const span = document.createElement("span");
        span.className = "opening-typed-char";
        span.textContent = ch;
        outer.append(span);
      }
      const marker = document.createElement("span");
      marker.className = "opening-baseline";
      outer.append(marker);
      line.append(outer);
    });
  });
  for (let i = 0; i < CONFIG.squares; i++) {
    const box = document.createElement("span");
    box.className = "opening-square";
    box.append(document.createElement("i"));
    $("squares").append(box);
  }
  CONFIG.pillars.forEach(([title, detail], i) => {
    const box = document.createElement("article");
    box.className = "opening-pillar";
    box.dataset.side = i % 2 ? "right" : "left";
    const k = document.createElement("div");
    k.className = "opening-pillar-kicker";
    k.textContent = `0${i + 1}`;
    const d = document.createElement("span");
    d.className = "opening-diamond";
    k.append(d);
    const heading = document.createElement("h3");
    heading.textContent = title;
    const p = document.createElement("p");
    p.textContent = detail;
    box.append(k, heading, p);
    $("pillars").append(box);
  });
}
build();

const scenes = q(".opening-scene");
const family = $("family");
const locale = $("locale");
const center = $("center");
const curtain = $("curtain");
const loader = $("loader");
const bars = q(".opening-square i");
const cards = q(".opening-pillar");
const hero = $("landing-hero");
const dust = $("dust");
const ctx = dust.getContext("2d");
const caret = $("caret");
let particles = null;
let dustW = 0;
let dustH = 0;
let dustBounds;

function typeTracks(scene) {
  let time = 0;
  let n = 0;
  const tracks = [];
  q("[data-words]", scene).forEach((line, j) => {
    if (j) time += timing.lineLag;
    q(".opening-typed-word", line).forEach((word, i) => {
      if (i) time += 0.055;
      const glyphs = q(".opening-typed-char", word);
      glyphs.forEach((el) => {
        const ch = el.textContent;
        tracks.push({ el, offset: time });
        const wave = 0.78 + 0.23 * Math.sin(n * 1.91) + 0.17 * Math.cos(n * 0.77);
        const ramp = 0.88 + 0.38 * Math.exp(-n / 4);
        time += timing.charBase * wave * ramp + (/[.,!?]/.test(ch) ? 0.15 : 0);
        n++;
      });
    });
  });
  return { tracks, duration: time };
}

const philosophy = typeTracks($("scene-philosophy"));
const title = typeTracks($("scene-title"));

function typeIn(track, t, start, showCaret = true) {
  let active = null;
  for (const w of track.tracks) {
    const p = t - start - w.offset;
    w.el.style.visibility = p >= 0 ? "visible" : "hidden";
    w.el.style.opacity = String(p >= 0 ? 0.8 + 0.2 * early(clamp(p / 0.075)) : 0);
    if (p >= 0) active = w.el;
  }
  if (active && showCaret) {
    const rect = active.getBoundingClientRect();
    caret.style.left = `${rect.right + 2}px`;
    caret.style.top = `${rect.top + rect.height * 0.16}px`;
    caret.style.height = `${rect.height * 0.7}px`;
    caret.style.opacity = String(
      t - start < track.duration ? 0.8 : 0.48 * (0.5 + 0.5 * Math.cos((t - start - track.duration) * Math.PI * 3)),
    );
  } else caret.style.opacity = "0";
}

function makeDust() {
  dustW = innerWidth;
  dustH = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  dust.width = Math.round(dustW * dpr);
  dust.height = Math.round(dustH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const mask = document.createElement("canvas");
  mask.width = dustW;
  mask.height = dustH;
  const m = mask.getContext("2d", { willReadFrequently: true });
  let lo = Infinity;
  let hi = -Infinity;
  for (const { el } of philosophy.tracks) {
    const r = el.getBoundingClientRect();
    const baseline = el.parentElement.querySelector(".opening-baseline").getBoundingClientRect().top;
    const style = getComputedStyle(el);
    m.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    m.fillStyle = "#fff";
    m.textBaseline = "alphabetic";
    m.fillText(el.textContent, r.left, baseline);
    lo = Math.min(lo, r.left);
    hi = Math.max(hi, r.right);
  }
  const data = m.getImageData(0, 0, dustW, dustH).data;
  const result = [];
  let seed = 9137;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const step = dustW > 900 ? 2 : 1.5;
  for (let y = 0; y < dustH; y += step) {
    for (let x = Math.max(0, Math.floor(lo)); x < Math.min(dustW, hi + 2); x += step) {
      const alpha = data[(Math.floor(y) * dustW + Math.floor(x)) * 4 + 3];
      if (alpha < 70) continue;
      const r = rand();
      result.push({
        x,
        y,
        alpha: alpha / 255,
        delay: 0.48 * (1 - (x - lo) / Math.max(1, hi - lo)) + 0.12 * r,
        dx: 22 + rand() * 110,
        dy: -42 + rand() * 75,
        g: 25 + rand() * 75,
        life: 0.5 + rand() * 0.25,
        size: 0.6 + rand() * 1.1,
        phase: rand() * 6.28,
      });
    }
  }
  particles = result;
  return { lo, hi };
}

function powder(t) {
  caret.style.opacity = "0";
  if (!particles || dustW !== innerWidth || dustH !== innerHeight) dustBounds = makeDust();
  const u = clamp(t / timing.powder);
  ctx.clearRect(0, 0, dustW, dustH);
  for (const { el } of philosophy.tracks) {
    const rect = el.getBoundingClientRect();
    const at = 0.48 * (1 - (rect.left + rect.width / 2 - dustBounds.lo) / Math.max(1, dustBounds.hi - dustBounds.lo));
    const fade = progress(u, at, 0.15, smooth5);
    el.style.opacity = String(1 - fade);
  }
  ctx.fillStyle = "#f0ede4";
  for (const p of particles) {
    const age = (u - p.delay) / Math.min(p.life, 1 - p.delay);
    if (age <= 0 || age >= 1) continue;
    const v = clamp(age);
    const launch = early(v);
    const fade = (1 - smooth5(v)) * smooth5(clamp(v / 0.14));
    ctx.globalAlpha = p.alpha * fade;
    const x = p.x + p.dx * launch + Math.sin(p.phase + v * 5) * 7 * v;
    const y = p.y + p.dy * launch + p.g * v * v;
    ctx.fillRect(x, y, p.size * (1 - 0.45 * v), p.size * (1 - 0.45 * v));
  }
  ctx.globalAlpha = 1;
}

function clearDust() {
  if (particles) {
    ctx.clearRect(0, 0, dustW, dustH);
    particles = null;
  }
  caret.style.opacity = "0";
}

const familyStops = [0];
CONFIG.languages.forEach((_, i) => {
  const x = i / (CONFIG.languages.length - 1);
  const d =
    i === 0
      ? timing.familyFirst
      : i === CONFIG.languages.length - 1
        ? timing.familyLast
        : mix(timing.familyFast, timing.familySlow, Math.pow(Math.abs(2 * x - 1), 2.25));
  familyStops.push(familyStops.at(-1) + d);
});
const F = familyStops.at(-1);
const P = F + 0.64;
const Pout = P + philosophy.duration + timing.philosophyHold;
const I = Pout + timing.powder + 0.16;
const L = I + title.duration + timing.introHold;
const D = L + timing.loader + timing.readHold;
const END = D + timing.dive;
const milestones = {
  family: 0,
  philosophy: P,
  powder: Pout,
  introduction: I,
  loader: L,
  allCards: L + timing.loader * CONFIG.cardTriggers.at(-1) + timing.cardDuration,
  dive: D,
  end: END,
};
window.GoldenBird = { config: CONFIG, milestones, curves: { smooth5, early, late, expS, editorial } };

function scene(id) {
  if (lastScene === id) return;
  lastScene = id;
  scenes.forEach((s) => s.classList.toggle("active", s.id === id));
  $("announce").textContent =
    id === "scene-family"
      ? "Family"
      : id === "scene-philosophy"
        ? "The family office reimagined. From First principles."
        : "Introducing Project Golden Bird.";
}

function irisPath(p) {
  const r = p * 1.46;
  const ratio = innerWidth / Math.max(1, innerHeight);
  const rx = r * Math.max(1, 1 / ratio);
  const ry = r * Math.max(1, ratio);
  const coords = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    coords.push(`${50 + 50 * rx * Math.cos(a)}% ${50 + 50 * ry * Math.sin(a)}%`);
  }
  return coords.join(",");
}

function render(t) {
  if (finished) return;
  if (t < P) {
    scene("scene-family");
    let i = familyStops.findIndex((v, k) => k > 0 && t < v) - 1;
    if (i < 0) i = CONFIG.languages.length - 1;
    if (i !== lastWord) {
      lastWord = i;
      const [text, label, lang, dir] = CONFIG.languages[i];
      family.textContent = text;
      family.lang = lang;
      family.dir = dir || "ltr";
      locale.textContent = label;
    }
    const inP = progress(t, 0, 0.62, early);
    const outP = progress(t, F, 0.64, late);
    family.style.opacity = String(inP * (1 - outP));
    family.style.transform = transform(0, mix(10, 0, inP) - 15 * outP, mix(0.985, 1, inP));
    locale.style.opacity = String(0.64 * inP * (1 - outP));
  } else if (t < I) {
    scene("scene-philosophy");
    typeIn(philosophy, t, P, t < Pout);
    if (t >= Pout) powder(t - Pout);
  } else {
    clearDust();
    scene("scene-title");
    typeIn(title, t, I, t < L - 0.22);
    const lp = progress(t, L - 0.15, 0.65, early);
    loader.style.opacity = String(lp);
    loader.style.transform = transform(0, 7 * (1 - lp));
    const z = clamp((t - L) / timing.loader);
    const fill = (0.64 * z + 0.36 * smooth5(z)) * bars.length;
    bars.forEach((bar, i) => {
      const f = smooth5(clamp(fill - i));
      bar.style.transform = `scale(${f})`;
      bar.style.opacity = String(0.55 + 0.45 * f);
    });
    cards.forEach((card, i) => {
      const start = L + timing.loader * CONFIG.cardTriggers[i];
      const u = clamp((t - start) / timing.cardDuration);
      const side = card.dataset.side === "left" ? -1 : 1;
      const distance = innerWidth < 850 ? 28 : 86;
      const x = side * distance * (1 - early(u));
      const y = (i % 3 === 0 ? 32 : 20) * (1 - smooth5(u));
      const scale = keys(u, [
        [0, 0.84],
        [0.63, 0.995, early],
        [1, 1, smooth5],
      ]);
      const a = progress(u, 0.04, 0.47, smooth5);
      card.style.visibility = t >= start ? "visible" : "hidden";
      card.style.opacity = String(a);
      card.style.transform = noteTransform(x, y, scale, noteAngle(u, i));
      if (t >= start && i > lastCard) {
        lastCard = i;
        $("announce").textContent = CONFIG.pillars[i].join(". ");
      }
    });
  }
  if (t >= D) {
    const u = clamp((t - D) / timing.dive);
    const move = keys(u, [
      [0, 0],
      [0.22, 0.045, late],
      [0.74, 0.88, expS],
      [1, 1, early],
    ]);
    const fade = keys(u, [
      [0, 1],
      [0.2, 1],
      [0.66, 0, early],
      [1, 0],
    ]);
    center.style.transform = transform(0, -12 * move, 1 + 0.31 * move);
    center.style.opacity = String(fade);
    cards.forEach((card, i) => {
      const offset = (i % 2) * 0.035 + i * 0.025;
      const v = progress(u, offset, 0.68, late);
      const side = card.dataset.side === "left" ? -1 : 1;
      card.style.transform = noteTransform(
        side * 165 * v,
        (-18 + i * 8) * v,
        1 + 0.035 * v,
        CONFIG.cardAngles[i] + side * 13 * progress(u, offset + 0.06, 0.7, late),
      );
      card.style.opacity = String(1 - v);
    });
    const aperture = keys(u, [
      [0, 0],
      [0.22, 0],
      [0.72, 0.83, expS],
      [1, 1, early],
    ]);
    curtain.style.clipPath = `polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0,${irisPath(aperture)})`;
    const h = progress(u, 0.18, 0.82, early);
    if (hero) {
      hero.style.transform = transform(0, 24 * (1 - h), 1.075 - 0.075 * h);
      hero.style.opacity = String(0.55 + 0.45 * h);
    }
    document.body.classList.add("opening-ready");
  }
  if (t >= END) complete();
}

function landingShell() {
  return [
    document.querySelector(".skip-link"),
    document.querySelector(".site-header"),
    document.getElementById("main"),
    document.querySelector(".site-footer"),
  ].filter(Boolean);
}

function setLandingInert(on) {
  for (const el of landingShell()) {
    el.inert = on;
    if (on) el.setAttribute("aria-hidden", "true");
    else el.removeAttribute("aria-hidden");
  }
}

function retireIntro(intro) {
  intro.classList.add("intro-complete");
  intro.inert = true;
  intro.setAttribute("aria-hidden", "true");
  intro.removeAttribute("aria-modal");
  intro.removeAttribute("role");
  intro.removeAttribute("aria-label");
  intro.removeAttribute("tabindex");
}

function complete() {
  if (finished) return;
  clearDust();
  finished = true;
  if (clock?.kill) clock.kill();
  const intro = $("intro");
  retireIntro(intro);
  setLandingInert(false);
  if (hero) hero.removeAttribute("style");
  document.body.classList.remove("intro-active");
  document.body.classList.add("opening-ready");
  const announce = $("announce");
  if (announce) announce.textContent = "Introduction complete. Project Golden Bird.";
  const main = $("main");
  if (main && (document.activeElement === intro || !document.activeElement || document.activeElement === document.body)) {
    main.focus({ preventScroll: true });
  }
  document.dispatchEvent(new CustomEvent("goldenbird:ready"));
}

const limit = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
const loadGSAP = () =>
  new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js";
    s.onload = () => resolve(window.gsap || null);
    s.onerror = () => resolve(null);
    document.head.append(s);
  });

document.body.classList.add("intro-active");
setLandingInert(true);
$("intro").focus({ preventScroll: true });
render(0);

(async () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    complete();
    return;
  }
  const [motion, gsap] = await Promise.all([
    limit(import("https://cdn.jsdelivr.net/npm/motion@12.23.12/+esm").catch(() => null), 1500),
    limit(loadGSAP(), 1500),
  ]);
  if (motion?.cubicBezier) editorial = motion.cubicBezier(0.48, 0, 0.22, 1);
  await limit(
    Promise.all([
      document.fonts.ready,
      document.fonts.load('400 72px "linden-hill"').catch(() => []),
      document.fonts.load('italic 400 72px "linden-hill"').catch(() => []),
    ]),
    1600,
  );
  if (finished) return;
  if (gsap) {
    const state = { t: 0 };
    document.documentElement.dataset.engine = "gsap" + (motion ? "+motion" : "");
    clock = gsap.to(state, {
      t: END,
      duration: END / CONFIG.speed,
      ease: "none",
      onUpdate: () => render(state.t),
      onComplete: complete,
    });
  } else if (motion?.animate) {
    document.documentElement.dataset.engine = "motion";
    clock = motion.animate(0, END, {
      duration: END / CONFIG.speed,
      ease: "linear",
      onUpdate: render,
      onComplete: complete,
    });
  } else {
    document.documentElement.dataset.engine = "native";
    let start;
    function tick(now) {
      if (finished) return;
      if (start === undefined) start = now;
      render(Math.min(END, ((now - start) / 1000) * CONFIG.speed));
      if (!finished) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
