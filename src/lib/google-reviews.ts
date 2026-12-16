import {
  listGoogleReviews,
  updateGoogleReviewsMeta,
  upsertGoogleReview,
} from "./db";
import type { SiteSettings } from "./types";

const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // Refresh every 6 hours automatically

interface GooglePlacesNewReview {
  name?: string;
  relativePublishTimeDescription?: string;
  rating?: number;
  text?: { text?: string; languageCode?: string };
  originalText?: { text?: string; languageCode?: string };
  authorAttribution?: {
    displayName?: string;
    uri?: string;
    photoUri?: string;
  };
  publishTime?: string;
}

interface GooglePlacesNewResponse {
  id?: string;
  displayName?: { text?: string };
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: GooglePlacesNewReview[];
  error?: { code?: number; message?: string; status?: string };
}

export interface SyncReviewsResult {
  ok: boolean;
  syncedCount: number;
  visibleCount: number;
  totalCount: number;
  averageRating: number;
  businessName?: string;
  error?: string;
}

export function timingSafeSecretMatch(expected: string, provided: string): boolean {
  const a = expected.trim();
  const b = provided.trim();
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Fetches latest reviews & aggregate stats from official Google Places API (New)
 * and UPSERTS them into D1 `google_reviews` so new reviews accumulate permanently
 * beyond Google Places' 5-review per-response cap.
 */
export async function syncReviewsFromGooglePlaces(
  settings: Pick<
    SiteSettings,
    "google_place_id" | "google_places_api_key" | "google_review_url"
  >,
  timeoutMs = 8000
): Promise<SyncReviewsResult> {
  const placeId = (settings.google_place_id || "").trim();
  const apiKey = (settings.google_places_api_key || "").trim();

  if (!placeId || !apiKey) {
    return {
      ok: false,
      syncedCount: 0,
      visibleCount: 0,
      totalCount: 0,
      averageRating: 0,
      error: "Falta configurar el Place ID y la API Key de Google Places.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(
      placeId
    )}?languageCode=es`;

    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "id,displayName,rating,userRatingCount,reviews,googleMapsUri",
      },
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => ({}))) as GooglePlacesNewResponse;

    if (!res.ok) {
      const apiMsg = payload.error?.message || `HTTP ${res.status}`;
      return {
        ok: false,
        syncedCount: 0,
        visibleCount: 0,
        totalCount: 0,
        averageRating: 0,
        error: `Google Places respondiÃ³ error: ${apiMsg}`,
      };
    }

    const incoming = Array.isArray(payload.reviews) ? payload.reviews : [];
    let syncedCount = 0;

    for (const r of incoming) {
      const author = (r.authorAttribution?.displayName || "").trim();
      const text = (r.originalText?.text || r.text?.text || "").trim();
      if (!author || !text) continue;

      await upsertGoogleReview({
        review_key: r.name ? `gp:${r.name}` : undefined,
        author_name: author,
        author_photo: r.authorAttribution?.photoUri || "",
        author_url: r.authorAttribution?.uri || "",
        rating: Number(r.rating ?? 5) || 5,
        body: text,
        relative_time: r.relativePublishTimeDescription || "",
        published_at: r.publishTime || new Date().toISOString(),
        source: "google_places",
        visible: 1,
      });
      syncedCount++;
    }

    const nowIso = new Date().toISOString();
    const fallbackReviewUrl =
      payload.googleMapsUri ||
      `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;

    await updateGoogleReviewsMeta({
      google_rating: Number(payload.rating ?? 0) || 0,
      google_rating_count: Number(payload.userRatingCount ?? 0) || 0,
      google_review_url: fallbackReviewUrl,
      google_reviews_last_sync: nowIso,
    });

    const visibleList = await listGoogleReviews(false);
    const visibleCount = visibleList.length;
    const avg =
      Number(payload.rating ?? 0) > 0
        ? Math.round(Number(payload.rating) * 10) / 10
        : visibleCount > 0
          ? Math.round(
              (visibleList.reduce((acc, item) => acc + item.rating, 0) / visibleCount) * 10
            ) / 10
          : 0;

    return {
      ok: true,
      syncedCount,
      visibleCount,
      totalCount: Math.max(visibleCount, Number(payload.userRatingCount ?? 0) || 0),
      averageRating: avg,
      businessName: payload.displayName?.text,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      syncedCount: 0,
      visibleCount: 0,
      totalCount: 0,
      averageRating: 0,
      error: isAbort
        ? "Tiempo de espera agotado consultando Google Places."
        : `Error de red consultando Google Places: ${String(err)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Lazy, non-breaking auto-sync executed at most once every 6 hours when
 * Place ID + API Key are configured. Never throws or blocks page delivery.
 */
export async function maybeAutoSyncGoogleReviews(settings: SiteSettings): Promise<boolean> {
  if (!settings.google_place_id?.trim() || !settings.google_places_api_key?.trim()) {
    return false;
  }

  const last = settings.google_reviews_last_sync?.trim();
  if (last) {
    const parsed = Date.parse(last);
    if (!Number.isNaN(parsed) && Date.now() - parsed < SYNC_INTERVAL_MS) {
      return false;
    }
  }

  try {
    const res = await syncReviewsFromGooglePlaces(settings, 2600);
    return res.ok && res.syncedCount > 0;
  } catch {
    return false;
  }
}
