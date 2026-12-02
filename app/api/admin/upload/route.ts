import { env } from "cloudflare:workers";
import { getAdminSession, requirePermission } from "@/lib/auth";
import { BODY_LIMITS, matchesImageType, readForm, requestErrorResponse, requireSameOrigin } from "@/lib/request-security.mjs";
import { rateLimitResponse, reserveRateLimit } from "@/lib/rate-limit";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

const builtInImages = [
  { url: "/assets/images/events/rizdvyane-bohosluzhinnia.jpg", label: "Різдвяне богослужіння" },
  { url: "/assets/images/events/velykodnie-bohosluzhinnia.jpg", label: "Великоднє богослужіння" },
  { url: "/assets/images/events/sviato-zhnyv.jpg", label: "Свято жнив" },
  { url: "/assets/images/events/vodne-khreshchennia.jpg", label: "Водне хрещення" },
  { url: "/assets/images/events/novorichne-bohosluzhinnia.jpg", label: "Новорічне богослужіння" },
  { url: "/assets/images/church/hero-church.jpg", label: "Будівля церкви" },
  { url: "/assets/images/church/community.jpg", label: "Громада" },
  { url: "/assets/images/church/worship.jpg", label: "Богослужіння" },
  { url: "/assets/images/church/choir.jpg", label: "Основний хор" },
  { url: "/assets/images/church/youth.jpg", label: "Молодь" },
  { url: "/assets/images/church/children.jpg", label: "Дитяче служіння" },
  { url: "/assets/images/church/pastors-group.jpg", label: "Пастори" },
  { url: "/assets/images/church/sign.jpg", label: "Церковна табличка" },
];

function extension(type: string) {
  return ({
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
  } as Record<string, string>)[type] || "bin";
}

export async function GET(request: Request) {
  const session = await getAdminSession(request.headers);
  if (!requirePermission(session, "content")) {
    return Response.json({ error: "Недостатньо прав." }, { status: 403 });
  }

  if (!(await reserveRateLimit("upload.read", session!.email, 60, 60))) return rateLimitResponse(60);

  const uploaded = env.BUCKET
    ? await env.BUCKET.list({ prefix: "events/", limit: 100 })
    : { objects: [] };

  const uploadedImages = uploaded.objects
    .sort((left, right) => right.uploaded.getTime() - left.uploaded.getTime())
    .map((object) => ({
      url: `/media/${object.key}`,
      label: `Завантажено ${new Intl.DateTimeFormat("uk-UA", {
        timeZone: "Europe/Kyiv",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(object.uploaded)}`,
    }));

  return Response.json({ items: [...uploadedImages, ...builtInImages] });
}

export async function POST(request: Request) {
  try {
  requireSameOrigin(request);
  const session = await getAdminSession(request.headers);
  if (!requirePermission(session, "content")) {
    return Response.json({ error: "Недостатньо прав." }, { status: 403 });
  }
  if (!env.BUCKET) {
    return Response.json({ error: "Сховище зображень ще не підключене." }, { status: 503 });
  }

  if (!(await reserveRateLimit("upload.write", session!.email, 20, 3600))) return rateLimitResponse(3600);
  const form = await readForm(request, BODY_LIMITS.upload);
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Оберіть файл." }, { status: 400 });
  }
  if (!allowedTypes.has(file.type)) {
    return Response.json({ error: "Підтримуються JPEG, PNG, WebP та AVIF." }, { status: 400 });
  }
  if (!file.size || file.size > 5 * 1024 * 1024) {
    return Response.json({ error: "Файл має бути не більшим за 5 МБ." }, { status: 400 });
  }
  if (!matchesImageType(new Uint8Array(await file.slice(0, 256).arrayBuffer()), file.type)) {
    return Response.json({ error: "Файл не відповідає заявленому формату зображення." }, { status: 400 });
  }

  const key = `events/${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${extension(file.type)}`;
  await env.BUCKET.put(key, file.stream(), {
    httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
    customMetadata: { uploadedBy: session!.email },
  });

  return Response.json({
    ok: true,
    item: {
      url: `/media/${key}`,
      label: "Щойно завантажено",
    },
  }, { status: 201 });
  } catch (error) {
    return requestErrorResponse(error);
  }
}
