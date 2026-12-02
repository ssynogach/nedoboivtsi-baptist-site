import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { applySecurityHeaders, checkDeclaredSize, createContentSecurityPolicy, matchesImageType, readForm, readJson, readLimitedRequest, RequestError, requireSameOrigin } from "../lib/request-security.mts";
import { RESERVE_RATE_SQL } from "../lib/rate-limit-sql.mts";

const address = "https://church.example/api/admin";
const failsWith = (status: number) => (error: unknown) => error instanceof RequestError && error.status === status;

test("writes require an exact same origin, including port and scheme", () => {
  assert.doesNotThrow(() => requireSameOrigin(new Request(address, { headers: { origin: "https://church.example" } })));
  const rejectedHeaders: Record<string, string>[] = [{}, { origin: "null" }, { origin: "http://church.example" }, { origin: "https://church.example.attacker.test" }, { origin: "https://church.example:444" }, { origin: "https://church.example", "sec-fetch-site": "cross-site" }];
  for (const headers of rejectedHeaders) {
    assert.throws(() => requireSameOrigin(new Request(address, { headers })), failsWith(403));
  }
});

test("body limits reject oversized and invalid Content-Length", () => {
  for (const length of ["101", "-1", "NaN"]) assert.throws(() => checkDeclaredSize(new Request(address, { headers: { "content-length": length } }), 100), failsWith(413));
});

test("stream limit rejects a chunked payload and cancels its source", async () => {
  let canceled = false;
  const body = new ReadableStream({ pull(controller) { controller.enqueue(new Uint8Array(20)); }, cancel() { canceled = true; } });
  const request = new Request(address, { method: "POST", body, duplex: "half" } as RequestInit);
  await assert.rejects(readLimitedRequest(request, 30), failsWith(413));
  assert.equal(canceled, true);
});

test("actual bytes are checked even when Content-Length claims less", async () => {
  const request = new Request(address, { method: "POST", headers: { "content-length": "1" }, body: "x".repeat(40) });
  await assert.rejects(readLimitedRequest(request, 30), failsWith(413));
});

test("JSON body accepts valid bounded input and rejects invalid types and JSON", async () => {
  assert.deepEqual(await readJson(new Request(address, { method: "POST", headers: { "content-type": "application/json" }, body: '{"action":"save"}' }), 100), { action: "save" });
  await assert.rejects(readJson(new Request(address, { method: "POST", body: "{}" }), 100), failsWith(415));
  await assert.rejects(readJson(new Request(address, { method: "POST", headers: { "content-type": "application/json" }, body: "{" }), 100), failsWith(400));
});

test("form reader accepts browser FormData within the size limit", async () => {
  const form = new FormData();
  form.set("message", "Please pray");
  const result = await readForm(new Request(address, { method: "POST", body: form }), 1000);
  assert.equal(result.get("message"), "Please pray");
});

test("declared image type cannot turn HTML or SVG into an image", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp", "image/avif"]) {
    assert.equal(matchesImageType(new TextEncoder().encode('<svg onload="alert(1)"></svg>'), type), false);
    assert.equal(matchesImageType(new TextEncoder().encode("<!DOCTYPE html><script>alert(1)</script>"), type), false);
  }
});

test("raster signatures are recognized, with mismatched types rejected", () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=", "base64");
  assert.equal(matchesImageType(png, "image/png"), true);
  assert.equal(matchesImageType(png, "image/jpeg"), false);
  assert.equal(matchesImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"), true);
  assert.equal(matchesImageType(new TextEncoder().encode("RIFF0000WEBPVP8 "), "image/webp"), true);
});

test("all administrative paths and API responses are private and uncacheable", () => {
  for (const path of ["/admin", "/admin/anything", "/api/admin", "/api/admin/upload", "/api/prayer"]) {
    const response = applySecurityHeaders(new Response("hello"), path, createContentSecurityPolicy("testnonce"));
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("cdn-cache-control"), "no-store");
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  }
});

test("CSP blocks inline scripts without a nonce and allows Turnstile", () => {
  const policy = createContentSecurityPolicy("random-nonce");
  const scripts = policy.split(";").find((directive) => directive.trim().startsWith("script-src"))!;
  assert.match(scripts, /'nonce-random-nonce'/);
  assert.doesNotMatch(scripts, /unsafe-inline|unsafe-eval/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /frame-src https:\/\/challenges.cloudflare.com/);
});

test("rate reservation atomically limits bursts and separates users, scopes and expiry", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE submission_limits (id TEXT PRIMARY KEY, fingerprint TEXT, created_at TEXT)");
  const reserve = db.prepare(RESERVE_RATE_SQL);
  const now = "2026-12-01T12:00:00.000Z";
  const cutoff = "2026-12-01T11:00:00.000Z";
  const attempt = (identity: string, index: number) => reserve.get(`${identity}-${index}`, identity, now, identity, cutoff, 5);
  const accepted = Array.from({ length: 20 }, (_, index) => attempt("prayer-user", index)).filter(Boolean);
  assert.equal(accepted.length, 5);
  assert.ok(attempt("another-user", 1));
  assert.ok(attempt("upload-scope", 1));
  db.prepare("INSERT INTO submission_limits VALUES (?, ?, ?)").run("expired", "expired-user", "2026-12-01 10:59:00");
  assert.ok(attempt("expired-user", 1));
  // Legacy SQLite timestamps must count together with new ISO timestamps.
  for (let index = 0; index < 5; index++) db.prepare("INSERT INTO submission_limits VALUES (?, ?, ?)").run(`legacy-${index}`, "legacy-user", "2026-12-01 11:30:00");
  assert.equal(attempt("legacy-user", 6), undefined);
  db.close();
});
