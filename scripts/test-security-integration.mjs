import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);
const runtime = await mkdtemp(path.join(tmpdir(), "church-security-"));
const config = path.resolve("dist/server/wrangler.json");
const cli = path.resolve("node_modules/wrangler/bin/wrangler.js");
const base = "http://127.0.0.1:8788";
const owner = "security-owner@example.test";
const editor = "security-editor@example.test";
const common = ["--config", config, "--local", "--persist-to", runtime];
const run = (args) => exec(process.execPath, [cli, ...args], { maxBuffer: 1024 * 1024 });
await run(["d1", "execute", "DB", ...common, "--file", path.resolve("drizzle/0000_complete_skin.sql")]);
await run(["d1", "execute", "DB", ...common, "--command", `INSERT INTO admins (id,email,name,role,active) VALUES ('editor-test','${editor}','Test editor','editor',1)`]);

const server = spawn(process.execPath, [cli, "dev", ...common, "--ip", "127.0.0.1", "--port", "8788", "--inspector-port", "0", "--var", `OWNER_EMAIL:${owner}`, "--var", "RESEND_API_KEY:", "--var", "TURNSTILE_SECRET_KEY:"], { stdio: ["ignore", "pipe", "pipe"] });
let logs = "";
server.stdout.on("data", (chunk) => { logs += chunk; });
server.stderr.on("data", (chunk) => { logs += chunk; });
const errors = [];

async function check(name, fn) {
  try { await fn(); console.log(`PASS ${name}`); }
  catch (error) { errors.push(error); console.error(`FAIL ${name}: ${error.message}`); }
}

async function request(route, options = {}, email) {
  const headers = new Headers(options.headers);
  if (email) headers.set("oai-authenticated-user-email", email);
  const response = await fetch(`${base}${route}`, { signal: AbortSignal.timeout(15_000), ...options, headers });
  await response.clone().arrayBuffer();
  return response;
}

function postJson(payload, email = owner, extraHeaders = {}) {
  return request("/api/admin", { method: "POST", headers: { origin: base, "content-type": "application/json", ...extraHeaders }, body: JSON.stringify(payload) }, email);
}

try {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error(logs.slice(-3000));
    try { if ((await fetch(`${base}/history`, { signal: AbortSignal.timeout(1000) })).ok) break; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  await check("security headers and nonce on home, history, admin and APIs", async () => {
    const nonces = [];
    for (const route of ["/", "/history", "/admin", "/api/admin", "/api/admin/upload"]) {
      const response = await request(route);
      const policy = response.headers.get("content-security-policy");
      assert.match(policy, /frame-ancestors 'none'/);
      assert.equal(response.headers.get("x-frame-options"), "DENY");
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      const nonce = policy.match(/'nonce-([^']+)'/)[1];
      nonces.push(nonce);
      if (route.startsWith("/api/") || route === "/admin") assert.match(response.headers.get("cache-control"), /no-store/);
      if (route === "/" || route === "/history") {
        assert.equal(response.status, 200);
        const html = await response.text();
        for (const script of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
          if (!/\bsrc=/.test(script[1]) && script[2].trim() && !/type="application\/(ld\+)?json"/.test(script[1])) assert.ok(script[1].includes(`nonce="${nonce}"`), `Inline script lacks CSP nonce on ${route}`);
        }
      }
    }
    assert.equal(new Set(nonces).size, nonces.length);
  });

  await check("anonymous administrator access denied", async () => {
    assert.equal((await request("/api/admin")).status, 401);
    assert.equal((await postJson({ action: "content.save" }, "")).status, 401);
    assert.equal((await request("/api/admin/upload")).status, 403);
  });

  await check("cross-site and missing-origin writes denied before handler", async () => {
    assert.equal((await postJson({}, owner, { origin: "https://attacker.example" })).status, 403);
    assert.equal((await request("/api/admin", { method: "POST", body: "{}" }, owner)).status, 403);
    assert.equal((await request("/api/prayer", { method: "POST", headers: { origin: "https://attacker.example" } })).status, 403);
  });

  await check("authenticated owner can read and save content", async () => {
    const response = await request("/api/admin", {}, owner);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).session.role, "owner");
    const saved = await postJson({ action: "content.save", item: { kind: "news", title: '<img src=x onerror="alert(1)">', status: "published", summary: "Security integration test" } });
    assert.equal(saved.status, 200);
    const home = await (await request("/")).text();
    assert.ok(home.includes("&lt;img src=x onerror="));
    assert.ok(!home.includes('<h3><img src=x onerror="alert(1)">'));
  });

  await check("editor cannot see prayers or grant administrator access", async () => {
    const response = await request("/api/admin", {}, editor);
    const data = await response.json();
    assert.equal(data.session.canViewPrayer, false);
    assert.deepEqual(data.prayers, []);
    assert.equal((await postJson({ action: "admin.save", email: "intruder@example.test", role: "owner" }, editor)).status, 403);
    assert.equal((await postJson({ action: "prayer.delete", id: crypto.randomUUID() }, editor)).status, 403);
  });

  await check("owner cannot revoke or downgrade their active access", async () => {
    assert.equal((await postJson({ action: "admin.save", email: owner, role: "editor" })).status, 400);
  });

  await check("JSON content types, malformed payloads and oversized streams rejected", async () => {
    assert.equal((await request("/api/admin", { method: "POST", headers: { origin: base, "content-type": "text/plain" }, body: "{}" }, owner)).status, 415);
    assert.equal((await request("/api/admin", { method: "POST", headers: { origin: base, "content-type": "application/json" }, body: "{" }, owner)).status, 400);
    const body = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("x".repeat(70 * 1024))); controller.close(); } });
    assert.equal((await request("/api/admin", { method: "POST", headers: { origin: base, "content-type": "application/json" }, body, duplex: "half" }, owner)).status, 413);
  });

  await check("fake image rejected and genuine PNG accepted", async () => {
    const fake = new FormData();
    fake.set("file", new File(["<svg onload=alert(1)></svg>"], "fake.png", { type: "image/png" }));
    assert.equal((await request("/api/admin/upload", { method: "POST", headers: { origin: base }, body: fake }, owner)).status, 400);
    const form = new FormData();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=", "base64");
    form.set("file", new File([png], "real.png", { type: "image/png" }));
    const response = await request("/api/admin/upload", { method: "POST", headers: { origin: base }, body: form }, owner);
    assert.equal(response.status, 201);
    const item = await response.json();
    assert.equal((await request(item.item.url)).status, 200);
  });

  await check("parallel prayer burst accepts at most five submissions", async () => {
    const responses = await Promise.all(Array.from({ length: 12 }, () => {
      const body = new FormData();
      body.set("message", "Local integration security test prayer request");
      body.set("consent", "on");
      return request("/api/prayer", { method: "POST", headers: { origin: base }, body });
    }));
    assert.equal(responses.filter((response) => response.status === 201).length, 5);
    assert.equal(responses.filter((response) => response.status === 429).length, 7);
    assert.ok(responses.filter((response) => response.status === 429).every((response) => response.headers.has("retry-after")));
  });

  await check("public page reads do not write to the database", async () => {
    const saved = await postJson({ action: "content.save", item: { kind: "event", title: "Expired test event", status: "published", startsAt: "2020-01-01T09:00:00.000Z", endsAt: "2020-01-01T11:00:00.000Z" } });
    assert.equal(saved.status, 200);
    const { id } = await saved.json();
    const home = await (await request("/")).text();
    assert.ok(!home.includes("Expired test event"));
    const result = await run(["d1", "execute", "DB", ...common, "--json", "--command", `SELECT status FROM content_items WHERE id = '${id}'`]);
    const rows = JSON.parse(result.stdout);
    assert.equal(rows[0].results[0].status, "published");
  });

  await check("administrative mutation burst is limited", async () => {
    const responses = await Promise.all(Array.from({ length: 32 }, () => postJson({ action: "unknown" })));
    assert.ok(responses.some((response) => response.status === 429));
    assert.ok(responses.every((response) => response.status === 400 || response.status === 429));
  });
} finally {
  server.kill("SIGTERM");
  console.log(`Isolated test data: ${runtime}`);
}
if (errors.length) throw new AggregateError(errors, `${errors.length} security checks failed`);
