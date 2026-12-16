import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import {
  deleteGoogleReview,
  getRawSettingsForServer,
  listGoogleReviews,
  setGoogleReviewVisibility,
  updateSiteSettings,
  upsertGoogleReview,
} from "@/lib/db";
import { syncReviewsFromGooglePlaces } from "@/lib/google-reviews";

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();

  try {
    const body = (await request.json()) as {
      action?: "sync" | "upsert" | "toggle" | "delete";
      google_place_id?: string;
      google_places_api_key?: string;
      google_review_url?: string;
      google_reviews_webhook_secret?: string;
      google_reviews_min?: number;
      id?: string;
      visible?: boolean;
      review?: {
        author_name?: string;
        author_photo?: string;
        author_url?: string;
        rating?: number;
        body?: string;
        relative_time?: string;
        published_at?: string;
      };
    };

    if (body.action === "sync") {
      // Persist any updated Google credentials before syncing
      const patch: Record<string, unknown> = {};
      if (typeof body.google_place_id === "string") patch.google_place_id = body.google_place_id;
      if (typeof body.google_places_api_key === "string")
        patch.google_places_api_key = body.google_places_api_key;
      if (typeof body.google_review_url === "string")
        patch.google_review_url = body.google_review_url;
      if (typeof body.google_reviews_webhook_secret === "string")
        patch.google_reviews_webhook_secret = body.google_reviews_webhook_secret;
      if (typeof body.google_reviews_min === "number")
        patch.google_reviews_min = body.google_reviews_min;

      if (Object.keys(patch).length > 0) {
        await updateSiteSettings(patch);
      }

      const settings = await getRawSettingsForServer();
      const result = await syncReviewsFromGooglePlaces(settings);
      const reviews = await listGoogleReviews(true);

      return new Response(JSON.stringify({ ...result, reviews }), {
        status: result.ok ? 200 : 400,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    if (body.action === "upsert" && body.review) {
      const saved = await upsertGoogleReview({
        author_name: body.review.author_name || "",
        author_photo: body.review.author_photo || "",
        author_url: body.review.author_url || "",
        rating: body.review.rating ?? 5,
        body: body.review.body || "",
        relative_time: body.review.relative_time || "Google",
        published_at: body.review.published_at || new Date().toISOString(),
        source: "manual",
        visible: 1,
      });
      const reviews = await listGoogleReviews(true);
      return new Response(JSON.stringify({ ok: true, review: saved, reviews }), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    if (body.action === "toggle" && body.id) {
      await setGoogleReviewVisibility(body.id, Boolean(body.visible));
      const reviews = await listGoogleReviews(true);
      return new Response(JSON.stringify({ ok: true, reviews }), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    if (body.action === "delete" && body.id) {
      await deleteGoogleReview(body.id);
      const reviews = await listGoogleReviews(true);
      return new Response(JSON.stringify({ ok: true, reviews }), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    return new Response(JSON.stringify({ ok: false, error: "Acción de reseñas inválida." }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "admin_reviews_error", error: String(err) }));
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : "Error gestionando reseñas.",
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      }
    );
  }
};
