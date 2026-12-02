import { env } from "cloudflare:workers";

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  if (!env.BUCKET) return new Response("Not found", { status: 404 });
  const { key } = await context.params;
  if (!/^events\/\d{4}\/[a-f0-9-]{36}\.(jpg|png|webp|avif)$/.test(key.join("/"))) {
    return new Response("Not found", { status: 404 });
  }
  const object = await env.BUCKET.get(key.join("/"));
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-disposition", "inline");
  headers.set("content-security-policy", "default-src 'none'; frame-ancestors 'none'; sandbox");
  return new Response(object.body, { headers });
}
