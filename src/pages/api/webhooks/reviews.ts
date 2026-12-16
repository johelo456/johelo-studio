import type { APIRoute } from "astro";
import {
  getRawSettingsForServer,
  listGoogleReviews,
  updateGoogleReviewsMeta,
  upsertGoogleReview,
} from "@/lib/db";
import { timingSafeSecretMatch } from "@/lib/google-reviews";
import { checkRateLimit, getClientIp, recordRateLimitHit } from "@/lib/rate-limit";

interface WebhookReviewPayload {
  review_key?: string;
  author_name?: string;
  author?: string;
  name?: string;
  author_photo?: string;
  photo?: string;
  author_url?: string;
  rating?: number;
  stars?: number;
  body?: string;
  comment?: string;
  text?: string;
  relative_time?: string;
  published_at?: string;
}

/**
 * Real-time Webhook for Make.com / Zapier / Google Business Profile automation.
 * Receives new Google reviews the moment a client posts them, deduplicates by
 * `review_key`, and stores them in D1 `google_reviews`.
 *
 * Auth: header `x-johelo-secret: <token>` (or `Authorization: Bearer <token>` or JSON `secret`).
 */
export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const rl = await checkRateLimit({
    bucket: "reviews_webhook",
    key: ip,
    limit: 60,
    windowSec: 3600,
  });
  if (!rl.allowed) {
    return new Response(JSON.stringify({ ok: false, error: "Rate limit exceeded." }), {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Retry-After": String(rl.retryAfterSec),
      },
    });
  }
  await recordRateLimitHit({ bucket: "reviews_webhook", key: ip, windowSec: 3600 });

  try {
    const settings = await getRawSettingsForServer();
    const expectedSecret = (settings.google_reviews_webhook_secret || "").trim();
    if (!expectedSecret) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "Webhook de reseñas no activado aún (genera un token en /admin → Ajustes).",
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }
      );
    }

    const rawBody = (await request.json().catch(() => ({}))) as WebhookReviewPayload & {
      action?: "ping";
      secret?: string;
      reviews?: WebhookReviewPayload[];
      average_rating?: number;
      total_count?: number;
    };

    const bearer = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const providedSecret =
      request.headers.get("x-johelo-secret") || bearer || rawBody.secret || "";

    if (!timingSafeSecretMatch(expectedSecret, providedSecret)) {
      return new Response(JSON.stringify({ ok: false, error: "Token secreto inválido." }), {
        status: 401,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    if (rawBody.action === "ping") {
      const visibleNow = await listGoogleReviews(false);
      const minNow = Math.max(1, Number(settings.google_reviews_min ?? 10) || 10);
      return new Response(
        JSON.stringify({
          ok: true,
          message: "Conexión verificada con Johelo Studio. Listo para recibir tus reseñas reales.",
          visibleCount: visibleNow.length,
          minReviews: minNow,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }
      );
    }

    const items: WebhookReviewPayload[] = Array.isArray(rawBody.reviews)
      ? rawBody.reviews
      : [rawBody];

    let savedCount = 0;
    for (const r of items) {
      const author = (r.author_name || r.author || r.name || "").trim();
      const comment = (r.body || r.comment || r.text || "").trim();
      if (!author || !comment) continue;

      await upsertGoogleReview({
        review_key: r.review_key ? `wh:${r.review_key}` : undefined,
        author_name: author,
        author_photo: r.author_photo || r.photo || "",
        author_url: r.author_url || "",
        rating: Number(r.rating ?? r.stars ?? 5) || 5,
        body: comment,
        relative_time: r.relative_time || "Google",
        published_at: r.published_at || new Date().toISOString(),
        source: "google_webhook",
        visible: 1,
      });
      savedCount++;
    }

    if (rawBody.average_rating || rawBody.total_count) {
      await updateGoogleReviewsMeta({
        google_rating: Number(rawBody.average_rating ?? 0) || 0,
        google_rating_count: Number(rawBody.total_count ?? 0) || 0,
        google_reviews_last_sync: new Date().toISOString(),
      });
    }

    const visible = await listGoogleReviews(false);
    const minReq = Math.max(1, Number(settings.google_reviews_min ?? 10) || 10);

    return new Response(
      JSON.stringify({
        ok: true,
        savedCount,
        visibleCount: visible.length,
        minReviews: minReq,
        activeOnWebsite: visible.length >= minReq,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    console.error(JSON.stringify({ event: "reviews_webhook_error", error: String(err) }));
    return new Response(JSON.stringify({ ok: false, error: "Payload inválido." }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};
