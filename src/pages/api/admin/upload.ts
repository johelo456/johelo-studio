import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { getMediaBucket } from "@/lib/db";

const ALLOWED_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
  "video/mp4",
  "video/webm",
]);

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB safe cap for Workers streaming uploads

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();

  const bucket = getMediaBucket();
  if (!bucket) {
    return new Response(
      JSON.stringify({ error: "Bucket R2 (MEDIA) no está conectado en este entorno." }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: "No se envió archivo." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return new Response(
        JSON.stringify({ error: "Formato no permitido. Usa WebP, JPG, PNG, AVIF, MP4 o WebM." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (file.size > MAX_BYTES) {
      return new Response(
        JSON.stringify({
          error: "El archivo supera 25 MB. Comprímelo primero con `npm run compress:video`.",
        }),
        { status: 413, headers: { "Content-Type": "application/json" } }
      );
    }

    const folder = file.type.startsWith("video/") ? "videos" : "images";
    const safeName = file.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9.\-_]+/g, "-")
      .slice(0, 80);
    const key = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 6)}-${safeName}`;

    await bucket.put(key, file.stream(), {
      httpMetadata: {
        contentType: file.type,
        cacheControl: "public, max-age=31536000, immutable",
      },
    });

    return new Response(
      JSON.stringify({
        ok: true,
        key,
        url: `/api/media/${key}`,
        contentType: file.type,
        size: file.size,
      }),
      { status: 201, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
