/** Hold Vite + proxied :3000 alive for browser MCP verification. */
import { spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const frontend = join(root, "apps", "portfolio", "apps", "frontend");
const viteEntry = join(frontend, "node_modules", "vite", "bin", "vite.js");
const readyFile = join(root, ".scratch", "dev-ready.json");
const children = [];

function spawnLogged(cmd, args, opts) {
  const child = spawn(cmd, args, { ...opts, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  children.push(child);
  child.stdout.on("data", (d) => process.stdout.write(d));
  child.stderr.on("data", (d) => process.stderr.write(d));
  return child;
}

async function waitUrl(url, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { headers: { "Accept-Encoding": "identity" } });
      if (res.ok || res.status === 304) return true;
    } catch {
      /* booting */
    }
    await Bun.sleep(250);
  }
  return false;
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

spawnLogged("node", [viteEntry], {
  cwd: frontend,
  env: { ...process.env, VITE_BASE: "/portfolio/", VITE_DEV_PORT: "1420" },
});
if (!(await waitUrl("http://127.0.0.1:1420/portfolio/"))) {
  console.error("VITE_NOT_READY");
  process.exit(1);
}

spawnLogged("bun", ["run", "ci/dev-web.ts"], {
  cwd: root,
  env: { ...process.env, PORT: "3000", VITE_DEV_PORT: "1420" },
});
if (!(await waitUrl("http://127.0.0.1:3000/portfolio/"))) {
  console.error("PROXY_NOT_READY");
  process.exit(1);
}

const proxy = await fetch("http://127.0.0.1:3000/portfolio/", {
  headers: { "Accept-Encoding": "gzip, deflate, br", Accept: "text/html" },
});
const body = await proxy.arrayBuffer();
const payload = {
  ready: true,
  proxyStatus: proxy.status,
  proxyBytes: body.byteLength,
  proxyConn: proxy.headers.get("connection"),
  proxyCl: proxy.headers.get("content-length"),
  at: new Date().toISOString(),
};
writeFileSync(readyFile, JSON.stringify(payload, null, 2));
console.log("DEV_READY " + JSON.stringify(payload));

const holdMs = Number(process.env.HOLD_MS || 90_000);
await Bun.sleep(holdMs);
console.log("HOLD_DONE");
cleanup();
