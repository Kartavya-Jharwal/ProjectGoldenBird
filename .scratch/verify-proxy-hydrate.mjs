/**
 * One-shot proxy hydrate probe while :3000/:1420 are up.
 */
const browserHeaders = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Encoding": "gzip, deflate, br, zstd",
  "Accept-Language": "en-US,en;q=0.9",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

async function get(url) {
  const t0 = Date.now();
  const res = await fetch(url, { headers: browserHeaders });
  const buf = new Uint8Array(await res.arrayBuffer());
  return {
    url,
    status: res.status,
    ms: Date.now() - t0,
    bytes: buf.length,
    cl: res.headers.get("content-length"),
    ce: res.headers.get("content-encoding"),
    te: res.headers.get("transfer-encoding"),
    conn: res.headers.get("connection"),
    mismatch: res.headers.get("content-length") != null && Number(res.headers.get("content-length")) !== buf.length,
    start: new TextDecoder().decode(buf.slice(0, 40)),
    hasDoctype: buf.length > 0 && new TextDecoder().decode(buf.slice(0, 15)).toLowerCase().includes("<!doctype"),
  };
}

const urls = [
  "http://127.0.0.1:1420/portfolio/",
  "http://127.0.0.1:3000/portfolio/",
  "http://127.0.0.1:3000/portfolio/src/main.tsx",
  "http://127.0.0.1:3000/portfolio/@vite/client",
  "http://127.0.0.1:3000/",
];

const results = [];
for (const u of urls) {
  try {
    results.push(await get(u));
  } catch (e) {
    results.push({ url: u, error: e.message });
  }
}

const proxyHtml = results.find((r) => r.url?.endsWith(":3000/portfolio/"));
const viteHtml = results.find((r) => r.url?.includes(":1420/portfolio/"));
const ok =
  proxyHtml?.status === 200 &&
  proxyHtml?.bytes > 1000 &&
  proxyHtml?.hasDoctype &&
  !proxyHtml?.mismatch &&
  viteHtml?.bytes === proxyHtml?.bytes;

console.log(JSON.stringify({ ok, results }, null, 2));
process.exit(ok ? 0 : 1);
