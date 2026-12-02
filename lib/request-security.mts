export class RequestError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "RequestError";
    this.status = status;
  }
}

export const BODY_LIMITS = {
  admin: 64 * 1024,
  prayer: 32 * 1024,
  upload: 5 * 1024 * 1024 + 64 * 1024,
};

export function isAdminPath(path: string) {
  return path === "/admin" || path.startsWith("/admin/") || path === "/api/admin" || path.startsWith("/api/admin/");
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || !origin || origin !== new URL(request.url).origin) {
    throw new RequestError("Запит має надходити з цього сайту. Оновіть сторінку й спробуйте ще раз.", 403);
  }
}

export function requireContentType(request: Request, allowed: string[]) {
  const type = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (!type || !allowed.includes(type)) throw new RequestError("Непідтримуваний формат запиту.", 415);
}

export function checkDeclaredSize(request: Request, maxBytes: number) {
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes)) {
    throw new RequestError("Запит завеликий.", 413);
  }
}

// Count the actual stream, so an omitted or false Content-Length cannot bypass the limit.
export async function readLimitedRequest(request: Request, maxBytes: number) {
  checkDeclaredSize(request, maxBytes);
  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { headers: request.headers });
  const chunks: Uint8Array[] = [];
  let size = 0;
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new RequestError("Час передавання запиту вичерпано.", 408));
      void reader.cancel().catch(() => {});
    }, 15_000);
  });
  try {
    while (true) {
      const { value, done } = await Promise.race([reader.read(), deadline]);
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new RequestError("Запит завеликий.", 413);
      }
      chunks.push(value);
    }
  } finally {
    clearTimeout(timer!);
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new Response(body, { headers: request.headers });
}

export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  requireContentType(request, ["application/json"]);
  const body = await readLimitedRequest(request, maxBytes);
  try {
    return await body.json();
  } catch {
    throw new RequestError("Некоректний JSON у запиті.");
  }
}

export async function readForm(request: Request, maxBytes: number) {
  requireContentType(request, ["multipart/form-data", "application/x-www-form-urlencoded"]);
  const body = await readLimitedRequest(request, maxBytes);
  try {
    return await body.formData();
  } catch {
    throw new RequestError("Не вдалося прочитати форму.");
  }
}

export function requestErrorResponse(error: unknown) {
  return Response.json(
    { error: error instanceof RequestError ? error.message : "Не вдалося виконати запит. Спробуйте пізніше." },
    { status: error instanceof RequestError ? error.status : 500, headers: { "Cache-Control": "private, no-store" } },
  );
}

export function createContentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

export function applySecurityHeaders(response: Response, path: string, policy: string) {
  const secured = new Response(response.body, response);
  secured.headers.set("Content-Security-Policy", policy);
  secured.headers.set("X-Frame-Options", "DENY");
  secured.headers.set("X-Content-Type-Options", "nosniff");
  secured.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  secured.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  secured.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (isAdminPath(path) || path.startsWith("/api/")) {
    secured.headers.set("Cache-Control", "private, no-store");
    secured.headers.set("CDN-Cache-Control", "no-store");
    secured.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return secured;
}

export function matchesImageType(bytes: Uint8Array, type: string) {
  const starts = (...prefix: number[]) => prefix.every((byte, index) => bytes[index] === byte);
  const text = (start: number, end: number) => new TextDecoder("ascii").decode(bytes.slice(start, end));
  if (type === "image/jpeg") return bytes.length >= 4 && starts(0xff, 0xd8, 0xff);
  if (type === "image/png") return bytes.length >= 33 && starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) && text(12, 16) === "IHDR";
  if (type === "image/webp") return bytes.length >= 16 && text(0, 4) === "RIFF" && text(8, 12) === "WEBP";
  if (type === "image/avif") {
    if (bytes.length < 24 || text(4, 8) !== "ftyp") return false;
    const boxLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
    if (boxLength < 24 || boxLength > bytes.length || boxLength > 256) return false;
    return text(8, 12) === "avif" || text(8, 12) === "avis" || Array.from({ length: (boxLength - 16) / 4 }, (_, index) => text(16 + index * 4, 20 + index * 4)).some((brand) => brand === "avif" || brand === "avis");
  }
  return false;
}
