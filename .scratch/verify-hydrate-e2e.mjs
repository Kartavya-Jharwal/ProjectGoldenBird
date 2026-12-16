/**
 * Foreground serve + hydrate proof. Spawns Vite + ci/dev-web as children of THIS
 * process so the agent host killing unrelated background shells is irrelevant.
 */
import { spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const frontend = join(root, "apps", "portfolio", "apps", "frontend");
const viteEntry = join(frontend, "node_modules", "vite", "bin", "vite.js");
const require = createRequire(import.meta.url);
const playwright = require(
  "C:/Users/KJ/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright",
);

const children = [];

function spawnLogged(cmd, args, opts) {
  const child = spawn(cmd, args, { ...opts, stdio: ["ignore", "pipe", "pipe"] });
  children.push(child);
  child.stdout.on("data", (d) => process.stdout.write(d));
  child.stderr.on("data", (d) => process.stderr.write(d));
  child.on("exit", (code, signal) => {
    console.error(`[child exit] ${cmd} ${args.join(" ")} → code=${code} signal=${signal}`);
  });
  return child;
}

async function waitUrl(url, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { headers: { "Accept-Encoding": "identity" } });
      if (res.ok || res.status === 304) {
        const buf = await res.arrayBuffer();
        return { ok: true, status: res.status, bytes: buf.byteLength };
      }
    } catch {
      /* booting */
    }
    await Bun.sleep(300);
  }
  return { ok: false };
}

function cleanup() {
  for (const c of children) {
    try {
      c.kill();
    } catch {
      /* ignore */
    }
  }
}

process.on("exit", cleanup);
process.on("SIGINT", () => {
  cleanup();
  process.exit(130);
});

const report = { http: {}, browser: {}, realVsNoise: {} };

try {
  console.log("→ spawn Vite :1420");
  spawnLogged("node", [viteEntry], {
    cwd: frontend,
    env: { ...process.env, VITE_BASE: "/portfolio/", VITE_DEV_PORT: "1420" },
    windowsHide: true,
  });

  const viteReady = await waitUrl("http://127.0.0.1:1420/portfolio/");
  report.http.vite = viteReady;
  if (!viteReady.ok) throw new Error("Vite did not become ready on :1420");

  console.log("→ spawn ci/dev-web.ts (should reuse :1420)");
  spawnLogged("bun", ["run", "ci/dev-web.ts"], {
    cwd: root,
    env: { ...process.env, PORT: "3000", VITE_DEV_PORT: "1420" },
    windowsHide: true,
  });

  const proxyReady = await waitUrl("http://127.0.0.1:3000/portfolio/");
  report.http.proxy = proxyReady;
  if (!proxyReady.ok) throw new Error("Proxy did not become ready on :3000");

  // Browser-like Accept-Encoding probe (the historical empty-body case).
  const browserHeaders = {
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Encoding": "gzip, deflate, br, zstd",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  };
  const [viteHtml, proxyHtml, mainJs, viteClient] = await Promise.all([
    fetch("http://127.0.0.1:1420/portfolio/", { headers: browserHeaders }).then(async (r) => ({
      status: r.status,
      cl: r.headers.get("content-length"),
      ce: r.headers.get("content-encoding"),
      conn: r.headers.get("connection"),
      bytes: (await r.arrayBuffer()).byteLength,
    })),
    fetch("http://127.0.0.1:3000/portfolio/", { headers: browserHeaders }).then(async (r) => ({
      status: r.status,
      cl: r.headers.get("content-length"),
      ce: r.headers.get("content-encoding"),
      conn: r.headers.get("connection"),
      bytes: (await r.arrayBuffer()).byteLength,
    })),
    fetch("http://127.0.0.1:3000/portfolio/src/main.tsx", {
      headers: { ...browserHeaders, Accept: "*/*" },
    }).then(async (r) => ({
      status: r.status,
      ct: r.headers.get("content-type"),
      bytes: (await r.arrayBuffer()).byteLength,
    })),
    fetch("http://127.0.0.1:3000/portfolio/@vite/client", {
      headers: { ...browserHeaders, Accept: "*/*" },
    }).then(async (r) => ({
      status: r.status,
      ct: r.headers.get("content-type"),
      bytes: (await r.arrayBuffer()).byteLength,
    })),
  ]);

  report.http.viteHtml = viteHtml;
  report.http.proxyHtml = proxyHtml;
  report.http.mainJs = mainJs;
  report.http.viteClient = viteClient;

  const htmlOk =
    proxyHtml.status === 200 &&
    proxyHtml.bytes > 1000 &&
    proxyHtml.bytes === viteHtml.bytes &&
    Number(proxyHtml.cl) === proxyHtml.bytes &&
    !proxyHtml.ce &&
    proxyHtml.conn == null; // hop-by-hop stripped

  const modulesOk =
    mainJs.status === 200 &&
    mainJs.bytes > 500 &&
    String(mainJs.ct || "").includes("javascript") &&
    viteClient.status === 200 &&
    viteClient.bytes > 1000 &&
    String(viteClient.ct || "").includes("javascript");

  report.http.htmlOk = htmlOk;
  report.http.modulesOk = modulesOk;
  if (!htmlOk) throw new Error("Proxy HTML body/headers still wrong");
  if (!modulesOk) throw new Error("Proxied modules missing or wrong MIME");

  console.log("→ Playwright hydrate check");
  const launchOpts = { headless: true, timeout: 30_000 };
  // Prefer bundled Chromium; Edge channel often hangs under this agent host.
  let browser;
  try {
    browser = await playwright.chromium.launch(launchOpts);
  } catch (err) {
    console.error("bundled chromium launch failed, trying msedge:", err.message);
    browser = await playwright.chromium.launch({ ...launchOpts, channel: "msedge" });
  }
  try {
    const page = await browser.newPage();
    const consoleErrors = [];
    page.on("pageerror", (e) => consoleErrors.push(String(e.message || e)));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("http://127.0.0.1:3000/portfolio/?choose-profile=1#/office/home", {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });

    // Wait for React Account/role UI, not blank #root / stuck loading.
    await page.waitForFunction(
      () => {
        const ready = document.readyState === "complete" || document.readyState === "interactive";
        const root = document.getElementById("root");
        const text = document.body?.innerText || "";
        return (
          ready &&
          root &&
          root.childElementCount > 0 &&
          /Account|Family Patriarch|Open profile|Golden Bird Family Office/i.test(text)
        );
      },
      { timeout: 60_000 },
    );

    const diag = await page.evaluate(() => {
      const root = document.getElementById("root");
      return {
        ready: document.readyState,
        title: document.title,
        href: location.href,
        rootKids: root?.childElementCount ?? -1,
        bodySnippet: (document.body?.innerText || "").slice(0, 400),
      };
    });

    report.browser = { ...diag, consoleErrors: consoleErrors.slice(0, 10) };
    report.browser.hydrated =
      diag.ready !== "loading" &&
      diag.rootKids > 0 &&
      /Account|Family Patriarch|Open profile/i.test(diag.bodySnippet);

    if (!report.browser.hydrated) {
      throw new Error(`SPA did not hydrate: ${JSON.stringify(diag)}`);
    }
  } finally {
    await browser.close();
  }

  report.ok = true;
  report.realVsNoise = {
    realProxyBug:
      "Empty/truncated HTML through Bun proxy when re-wrapping upstream.body with hop-by-hop headers + Accept-Encoding (Content-Length/encoding desync → readyState stuck loading).",
    fix:
      "Force Accept-Encoding: identity, strip hop-by-hop / content-encoding / content-length, buffer body, set matching Content-Length; WebSocket bridge for HMR.",
    hostKillNoise:
      "Background Shell jobs for Vite/dev-web exit ~9–25s with code 4294967295 (-1/255). Same for standalone Vite. Not Bun.serve dying after Portfolio Vite ready.",
    skipSpawn: "ci/dev-web.ts reuses :1420 when already answering.",
  };

  console.log(JSON.stringify(report, null, 2));
  cleanup();
  process.exit(0);
} catch (err) {
  report.ok = false;
  report.error = String(err?.stack || err);
  console.error(JSON.stringify(report, null, 2));
  cleanup();
  process.exit(1);
}
