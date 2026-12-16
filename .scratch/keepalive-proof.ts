/**
 * Dev server for apps/web — landing + proxied Counting House at /portfolio/.
 *
 * Lifecycle (Windows-critical):
 * - Keep the Vite child referenced (no child.unref): unref + drained pipes let
 *   Windows Bun fall through with exit 255/-1 after "Portfolio Vite ready".
 * - Spawn node+vite.js with stdout/stderr "inherit" (no pipe readers).
 * - Avoid node:child_process + windowsHide and `bun run` handoff wrappers.
 * - Ref'd setInterval heartbeat + Bun.serve keep the loop alive.
 *
 * Portfolio proxy (hydrate-critical):
 * - Strip hop-by-hop / Accept-Encoding headers; force identity encoding.
 * - Buffer upstream bodies and set a matching Content-Length (avoids browsers
 *   stuck at document.readyState === "loading" with an empty #root).
 * - Bridge WebSocket upgrades to Vite for /portfolio/@vite/client HMR.
 */
import { join } from "node:path";
import { appendFileSync, existsSync, statSync } from "node:fs";
import type { ServerWebSocket } from "bun";

const root = join(import.meta.dir, "..");
const srcDir = join(root, "apps", "web", "src");
const publicDir = join(root, "apps", "web", "public");
const assetsDir = join(root, "assets");
const tokensFile = join(root, "packages", "tokens", "tokens.css");
const fontsFile = join(root, "packages", "tokens", "fonts.css");
const portfolioDir = join(root, "apps", "portfolio", "apps", "frontend");
const port = Number(process.env.PORT ?? 3000);
const portfolioPort = Number(process.env.VITE_DEV_PORT ?? 1420);
const portfolioOrigin = `http://127.0.0.1:${portfolioPort}`;
const portfolioBase = "/portfolio";

const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

let portfolioChild: ReturnType<typeof Bun.spawn> | null = null;
let server: ReturnType<typeof Bun.serve> | null = null;
let shuttingDown = false;

function extOf(path: string) {
  const i = path.lastIndexOf(".");
  return i >= 0 ? path.slice(i) : "";
}

function resolveFile(rel: string): string | null {
  const bases = [srcDir, publicDir];
  for (const base of bases) {
    const direct = join(base, rel);
    if (existsSync(direct) && statSync(direct).isFile()) return direct;
    const asIndex = join(base, rel, "index.html");
    if (existsSync(asIndex) && statSync(asIndex).isFile()) return asIndex;
  }
  if (rel === "assets" || rel.startsWith("assets/") || rel.startsWith("assets\\")) {
    const fromRoot = join(assetsDir, rel.slice("assets/".length).replaceAll("\\", "/"));
    if (existsSync(fromRoot) && statSync(fromRoot).isFile()) return fromRoot;
  }
  return null;
}

async function portfolioReady(timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${portfolioOrigin}${portfolioBase}/`);
      if (res.ok || res.status === 304) return true;
    } catch {
      /* Vite still booting */
    }
    await Bun.sleep(400);
  }
  return false;
}

function lifecycleLog(line: string) {
  const msg = `[dev-web ${new Date().toISOString()}] ${line}`;
  try {
    console.error(msg);
  } catch {
    /* stdout may be gone */
  }
  try {
    appendFileSync(join(root, ".scratch", "dev-web-lifecycle.log"), `${msg}\n`);
  } catch {
    /* scratch may be missing */
  }
}

async function viteAlreadyListening(): Promise<boolean> {
  try {
    const res = await fetch(`${portfolioOrigin}${portfolioBase}/`, {
      headers: { "Accept-Encoding": "identity" },
    });
    return res.ok || res.status === 304;
  } catch {
    return false;
  }
}

async function ensurePortfolioDev(): Promise<ReturnType<typeof Bun.spawn> | null> {
  // Split-process / reuse: if something already serves :1420 with VITE_BASE, skip spawn.
  if (await viteAlreadyListening()) {
    lifecycleLog(`Reusing existing Vite at ${portfolioOrigin}${portfolioBase}/ (skip spawn)`);
    console.log(`Reusing Portfolio Vite → ${portfolioOrigin}${portfolioBase}/`);
    return null;
  }

  // Spawn Vite directly. Avoid `bun run` wrappers (they print exit 255 after handoff
  // on Windows) and avoid piped stdio readers that can crash/detach the parent.
  const viteEntry = join(portfolioDir, "node_modules", "vite", "bin", "vite.js");
  if (!existsSync(viteEntry)) {
    throw new Error(`Vite entry missing: ${viteEntry}`);
  }

  const child = Bun.spawn(["node", viteEntry], {
    cwd: portfolioDir,
    env: {
      ...process.env,
      VITE_BASE: `${portfolioBase}/`,
      VITE_DEV_PORT: String(portfolioPort),
    },
    stdin: "ignore",
    stdout: "inherit",
    stderr: "inherit",
  });

  // Intentionally NOT unref'd — referenced child + Bun.serve keep the loop alive.

  void child.exited.then((code) => {
    if (shuttingDown) return;
    lifecycleLog(`Portfolio Vite exited with code ${code ?? "null"} (landing server still running)`);
  });

  return child;
}

/** Hop-by-hop + encoding headers that must not be blindly re-forwarded. */
const PROXY_SKIP_HEADERS = new Set([
  "accept-encoding",
  "connection",
  "content-encoding",
  "content-length",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

type PortfolioWsData = {
  path: string;
  protocol: string | null;
  upstream: WebSocket | null;
  pending: Array<string | Buffer | ArrayBuffer>;
};

function proxyRequestHeaders(src: Headers): Headers {
  const out = new Headers();
  src.forEach((value, key) => {
    if (PROXY_SKIP_HEADERS.has(key.toLowerCase())) return;
    out.set(key, value);
  });
  // Force identity so Bun's auto-decompress cannot desync Content-Length /
  // Content-Encoding on the way back to the browser (stuck readyState:loading).
  out.set("Accept-Encoding", "identity");
  return out;
}

function proxyResponseHeaders(src: Headers): Headers {
  const out = new Headers();
  src.forEach((value, key) => {
    if (PROXY_SKIP_HEADERS.has(key.toLowerCase())) return;
    out.set(key, value);
  });
  return out;
}

async function proxyPortfolio(req: Request, path: string) {
  const targetPath = path === portfolioBase ? `${portfolioBase}/` : path;
  const target = new URL(targetPath + new URL(req.url).search, portfolioOrigin);
  try {
    const method = req.method.toUpperCase();
    const upstream = await fetch(target, {
      method,
      headers: proxyRequestHeaders(req.headers),
      body: method === "GET" || method === "HEAD" ? undefined : req.body,
      // @ts-expect-error Bun supports duplex for streamed bodies
      duplex: "half",
      redirect: "manual",
    });

    const headers = proxyResponseHeaders(upstream.headers);

    if (method === "HEAD") {
      const cl = upstream.headers.get("content-length");
      if (cl) headers.set("Content-Length", cl);
      // Drain any body Bun may have attached so the socket stays healthy.
      try {
        await upstream.arrayBuffer();
      } catch {
        /* ignore */
      }
      return new Response(null, { status: upstream.status, headers });
    }

    // Buffer the decoded body and advertise the true length. Streaming
    // upstream.headers + upstream.body leaves browsers waiting forever when
    // Content-Length / Transfer-Encoding / keep-alive disagree with the bytes.
    const body = await upstream.arrayBuffer();
    headers.set("Content-Length", String(body.byteLength));
    return new Response(body, { status: upstream.status, headers });
  } catch {
    return new Response(
      "The Counting House is still opening. Wait a moment and refresh, or run `bun run --cwd apps/portfolio/apps/frontend dev` with VITE_BASE=/portfolio/.",
      { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
}

function bridgePortfolioWebSocket(ws: ServerWebSocket<PortfolioWsData>) {
  const { path, protocol } = ws.data;
  const target = `ws://127.0.0.1:${portfolioPort}${path}`;
  const upstream = protocol
    ? new WebSocket(target, { protocols: [protocol] })
    : new WebSocket(target);
  ws.data.upstream = upstream;

  const flush = () => {
    for (const msg of ws.data.pending) {
      try {
        upstream.send(msg);
      } catch {
        /* upstream gone */
      }
    }
    ws.data.pending = [];
  };

  upstream.addEventListener("open", flush);
  upstream.addEventListener("message", (event) => {
    try {
      if (typeof event.data === "string") ws.send(event.data);
      else ws.send(event.data);
    } catch {
      /* client gone */
    }
  });
  upstream.addEventListener("close", (event) => {
    try {
      ws.close(event.code, event.reason);
    } catch {
      /* already closed */
    }
  });
  upstream.addEventListener("error", () => {
    try {
      ws.close();
    } catch {
      /* already closed */
    }
  });
}

function shutdown(reason: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nShutting down (${reason})…`);
  try {
    portfolioChild?.kill();
  } catch {
    /* already gone */
  }
  try {
    server?.stop(true);
  } catch {
    /* already stopped */
  }
  // Give Vite a moment to release :1420, then exit explicitly.
  setTimeout(() => process.exit(0), 200).unref?.();
}

async function main() {
  portfolioChild = await ensurePortfolioDev();

  // Readiness is informational only — settling must never end the process.
  void portfolioReady()
    .then((ok) => {
      if (ok) console.log(`Portfolio Vite ready → ${portfolioOrigin}${portfolioBase}/`);
      else console.error(`Portfolio Vite did not answer at ${portfolioOrigin}${portfolioBase}/`);
    })
    .catch((err) => {
      console.error("Portfolio ready check failed:", err);
    });

  server = Bun.serve<PortfolioWsData>({
    port,
    async fetch(req, srv) {
      const url = new URL(req.url);
      let path = decodeURIComponent(url.pathname);

      if (path === portfolioBase || path.startsWith(`${portfolioBase}/`)) {
        // Vite HMR / @vite/client speak WebSocket on the page origin (:3000).
        // fetch() cannot carry an upgrade — bridge socket-to-socket instead.
        if (req.headers.get("upgrade")?.toLowerCase() === "websocket") {
          const protocol = req.headers.get("sec-websocket-protocol");
          const ok = srv.upgrade(req, {
            data: {
              path: path + url.search,
              protocol: protocol?.split(",")[0]?.trim() || null,
              upstream: null,
              pending: [],
            },
            headers: protocol
              ? { "Sec-WebSocket-Protocol": protocol.split(",")[0]!.trim() }
              : undefined,
          });
          if (ok) return undefined as unknown as Response;
          return new Response("WebSocket upgrade failed", { status: 400 });
        }
        return proxyPortfolio(req, path);
      }

      if (path === "/") path = "/index.html";
      if (path.endsWith("/")) path = `${path}index.html`;

      if (path === "/tokens/tokens.css") {
        return new Response(Bun.file(tokensFile), {
          headers: { "Content-Type": "text/css; charset=utf-8" },
        });
      }

      if (path === "/tokens/fonts.css") {
        return new Response(Bun.file(fontsFile), {
          headers: { "Content-Type": "text/css; charset=utf-8" },
        });
      }

      const filePath = resolveFile(path.slice(1));
      if (!filePath) {
        return new Response("Not found", { status: 404 });
      }

      return new Response(Bun.file(filePath), {
        headers: {
          "Content-Type": mime[extOf(filePath)] ?? "application/octet-stream",
        },
      });
    },
    websocket: {
      open(ws) {
        bridgePortfolioWebSocket(ws);
      },
      message(ws, message) {
        const upstream = ws.data.upstream;
        if (upstream && upstream.readyState === WebSocket.OPEN) {
          upstream.send(message);
          return;
        }
        ws.data.pending.push(message);
      },
      close(ws) {
        try {
          ws.data.upstream?.close();
        } catch {
          /* already closed */
        }
        ws.data.upstream = null;
      },
    },
  });

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("uncaughtException", (err) => {
    lifecycleLog(`uncaughtException: ${err?.stack || err}`);
  });
  process.on("unhandledRejection", (reason) => {
    lifecycleLog(`unhandledRejection: ${reason}`);
  });
  process.on("beforeExit", (code) => {
    lifecycleLog(`beforeExit code=${code}`);
  });
  process.on("exit", (code) => {
    lifecycleLog(`exit code=${code}`);
  });

  console.log(`ProjectGoldenBird web → http://localhost:${port} (pid ${process.pid})`);
  console.log(`Account / office entry → http://localhost:${port}${portfolioBase}/?choose-profile=1#/office/home`);

  // Ref'd heartbeat — must NOT be .unref()'d.
  setInterval(() => {
    lifecycleLog(`heartbeat pid=${process.pid} child=${portfolioChild?.pid ?? "none"}`);
  }, 30_000);

  lifecycleLog(`started pid=${process.pid} child=${portfolioChild?.pid ?? "none"}`);

  // Critical on Windows Bun: after `await ensurePortfolioDev()` the module's
  // top-level await would otherwise complete and the package-script runner can
  // report `script "dev" exited with code 255` even while sockets linger.
  // Park forever here so the foreground script never settles.
  await new Promise<never>(() => {});
}

await main();
