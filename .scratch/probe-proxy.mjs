async function probe(label, url, reqHeaders) {
  const r = await fetch(url, { headers: reqHeaders });
  const buf = new Uint8Array(await r.arrayBuffer());
  const cl = r.headers.get("content-length");
  console.log(label, {
    status: r.status,
    cl,
    bytes: buf.length,
    mismatch: cl != null && Number(cl) !== buf.length,
    ce: r.headers.get("content-encoding"),
    te: r.headers.get("transfer-encoding"),
    conn: r.headers.get("connection"),
  });
  return buf;
}

const browserHeaders = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Encoding": "gzip, deflate, br, zstd",
  "Accept-Language": "en-US,en;q=0.9",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

const d = await probe("direct", "http://127.0.0.1:1420/portfolio/", browserHeaders);
const p = await probe("proxy", "http://127.0.0.1:3000/portfolio/", browserHeaders);
console.log("html equal", Buffer.from(d).equals(Buffer.from(p)));
const html = new TextDecoder().decode(p);
const scripts = [...html.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);
const hrefs = [...html.matchAll(/href="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((h) => h.startsWith("/") || h.includes("splash") || h.includes("brand"));
console.log("scripts", scripts);
console.log("local hrefs", hrefs);

const up = await fetch("http://127.0.0.1:1420/portfolio/", { headers: browserHeaders });
const wrapped = new Response(up.body, { status: up.status, headers: up.headers });
const wrappedBuf = new Uint8Array(await wrapped.arrayBuffer());
console.log("wrapped", {
  cl: wrapped.headers.get("content-length"),
  bytes: wrappedBuf.length,
  mismatch: Number(wrapped.headers.get("content-length")) !== wrappedBuf.length,
});

const up2headers = new Headers(browserHeaders);
up2headers.set("Host", "127.0.0.1:3000");
const up2 = await fetch("http://127.0.0.1:1420/portfolio/", { headers: up2headers });
const b2 = new Uint8Array(await up2.arrayBuffer());
console.log("with Host:3000", {
  status: up2.status,
  cl: up2.headers.get("content-length"),
  bytes: b2.length,
  start: new TextDecoder().decode(b2.slice(0, 80)),
});

// Check a few asset URLs through proxy for hang
for (const path of [
  "/portfolio/@vite/client",
  "/portfolio/@react-refresh",
  "/portfolio/src/main.tsx",
  "/portfolio/src/globals.css",
  "/portfolio/splash.css",
  "/portfolio/brand-mark.svg",
]) {
  const t0 = Date.now();
  try {
    const r = await fetch(`http://127.0.0.1:3000${path}`, {
      headers: { ...browserHeaders, Accept: "*/*" },
    });
    const buf = new Uint8Array(await r.arrayBuffer());
    const cl = r.headers.get("content-length");
    console.log(path, {
      status: r.status,
      ms: Date.now() - t0,
      cl,
      bytes: buf.length,
      mismatch: cl != null && Number(cl) !== buf.length,
      ct: r.headers.get("content-type"),
    });
  } catch (e) {
    console.log(path, "ERR", e.message, "ms", Date.now() - t0);
  }
}
