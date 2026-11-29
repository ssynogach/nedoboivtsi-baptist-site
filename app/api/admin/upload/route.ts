import { env } from "cloudflare:workers";
import { getAdminSession, requirePermission } from "@/lib/auth";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function extension(type: string) {
  return ({
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
  } as Record<string, string>)[type] || "bin";
}

export async function POST(request: Request) {
  const session = await getAdminSession(request.headers);
  if (!requirePermission(session, "content")) {
    return Response.json({ error: "Недостатньо прав." }, { status: 403 });
  }
  if (!env.BUCKET) {
    return Response.json({ error: "Сховище зображень ще не підключене." }, { status: 503 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Оберіть файл." }, { status: 400 });
  }
  if (!allowedTypes.has(file.type)) {
    return Response.json({ error: "Підтримуються JPEG, PNG, WebP та AVIF." }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return Response.json({ error: "Файл має бути не більшим за 5 МБ." }, { status: 400 });
  }

  const key = `events/${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${extension(file.type)}`;
  await env.BUCKET.put(key, file.stream(), {
    httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
    customMetadata: { uploadedBy: session!.email },
  });

  return Response.json({ ok: true, url: `/media/${key}` }, { status: 201 });
}
