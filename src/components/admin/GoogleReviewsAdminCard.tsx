"use client";

import { useMemo, useState } from "react";
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import { CorbelLand } from "./corbel-primitives";
import { JoheloReviewsMarquee } from "@/components/ui/marquee-01";
import type { GoogleReviewItem, ReviewsPublicState, SiteSettings } from "@/lib/types";

interface GoogleReviewsAdminCardProps {
  settings: SiteSettings;
  reviews: GoogleReviewItem[];
  onChangeSettings: (patch: Partial<SiteSettings>) => void;
  onReviewsUpdated: (next: GoogleReviewItem[]) => void;
  onNotify: (msg: string) => void;
  copiedKey: string | null;
  onCopy: (key: string, text: string, label: string) => void;
}

const PREVIEW_PLACEHOLDER_REVIEWS: GoogleReviewItem[] = [
  {
    id: "prev-1",
    review_key: "prev-1",
    author_name: "Ejemplo · Cliente Web",
    author_photo: "",
    author_url: "",
    rating: 5,
    body: "Vista previa del diseño: cuando tengas 10 reseñas reales en tu Perfil de Negocio en Google, aquí rotarán automáticamente los comentarios reales en orden aleatorio.",
    relative_time: "Vista previa",
    published_at: "",
    source: "google_places",
    visible: 1,
    created_at: "",
  },
  {
    id: "prev-2",
    review_key: "prev-2",
    author_name: "Ejemplo · Marca Local",
    author_photo: "",
    author_url: "",
    rating: 5,
    body: "Tu sitio público mantiene esta sección completamente oculta hasta superar el mínimo real configurado.",
    relative_time: "Vista previa",
    published_at: "",
    source: "google_places",
    visible: 1,
    created_at: "",
  },
  {
    id: "prev-3",
    review_key: "prev-3",
    author_name: "Ejemplo · Pauta & Reels",
    author_photo: "",
    author_url: "",
    rating: 5,
    body: "Cada nueva reseña sincronizada desde Google se acumula permanentemente en tu base de datos Cloudflare D1.",
    relative_time: "Vista previa",
    published_at: "",
    source: "google_places",
    visible: 1,
    created_at: "",
  },
  {
    id: "prev-4",
    review_key: "prev-4",
    author_name: "Ejemplo · Identidad",
    author_photo: "",
    author_url: "",
    rating: 5,
    body: "También activa automáticamente las estrellas AggregateRating en Schema.org para Google Search.",
    relative_time: "Vista previa",
    published_at: "",
    source: "google_places",
    visible: 1,
    created_at: "",
  },
];

export function GoogleReviewsAdminCard({
  settings,
  reviews,
  onChangeSettings,
  onReviewsUpdated,
  onNotify,
  copiedKey,
  onCopy,
}: GoogleReviewsAdminCardProps) {
  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);

  const [mAuthor, setMAuthor] = useState("");
  const [mRating, setMRating] = useState(5);
  const [mBody, setMBody] = useState("");
  const [mRelative, setMRelative] = useState("Google");
  const [savingManual, setSavingManual] = useState(false);

  const minRequired = Math.max(1, Number(settings.google_reviews_min ?? 10) || 10);
  const visibleCount = useMemo(
    () => reviews.filter((r) => r.visible === 1 && r.body.trim().length > 0).length,
    [reviews]
  );
  const isActiveLive = visibleCount >= minRequired;
  const pct = Math.min(100, Math.round((visibleCount / minRequired) * 100));

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/reviews`
      : "https://johelostudio.com/api/webhooks/reviews";

  const previewState: ReviewsPublicState = useMemo(() => {
    const visible = reviews.filter((r) => r.visible === 1 && r.body.trim().length > 0);
    const list = visible.length >= 2 ? visible : PREVIEW_PLACEHOLDER_REVIEWS;
    return {
      enabled: true,
      min_reviews: minRequired,
      visible_count: visible.length,
      total_count: Math.max(visible.length, Number(settings.google_rating_count || 0), 10),
      average_rating: Number(settings.google_rating || 0) || 5.0,
      review_url: settings.google_review_url || "",
      reviews: list,
    };
  }, [reviews, minRequired, settings.google_rating, settings.google_rating_count, settings.google_review_url]);

  const handleGenerateWebhookSecret = () => {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    onChangeSettings({ google_reviews_webhook_secret: token });
    onNotify("Token de webhook generado. Pulsa Guardar cambios abajo para activarlo.");
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sync",
          google_place_id: settings.google_place_id || "",
          google_places_api_key: settings.google_places_api_key || "",
          google_review_url: settings.google_review_url || "",
          google_reviews_webhook_secret: settings.google_reviews_webhook_secret || "",
          google_reviews_min: minRequired,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        syncedCount?: number;
        visibleCount?: number;
        businessName?: string;
        reviews?: GoogleReviewItem[];
        error?: string;
      };

      if (json.reviews) onReviewsUpdated(json.reviews);

      if (res.ok && json.ok) {
        const msg = `Sincronizado con ${json.businessName || "Google Business"} · ${
          json.syncedCount ?? 0
        } leídas ahora · ${json.visibleCount ?? visibleCount}/${minRequired} reales acumuladas.`;
        setSyncFeedback({ ok: true, msg });
        onNotify("Reseñas sincronizadas con Google.");
      } else {
        setSyncFeedback({
          ok: false,
          msg: json.error || "No se pudo sincronizar con Google Places.",
        });
      }
    } catch {
      setSyncFeedback({ ok: false, msg: "Error de red sincronizando reseñas." });
    } finally {
      setSyncing(false);
    }
  };

  const handleAddManual = async () => {
    if (!mAuthor.trim() || !mBody.trim()) return;
    setSavingManual(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert",
          review: {
            author_name: mAuthor.trim(),
            rating: mRating,
            body: mBody.trim(),
            relative_time: mRelative.trim() || "Google",
          },
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        reviews?: GoogleReviewItem[];
        error?: string;
      };
      if (res.ok && json.ok && json.reviews) {
        onReviewsUpdated(json.reviews);
        setMAuthor("");
        setMBody("");
        setMRating(5);
        setShowManualForm(false);
        onNotify("Reseña guardada en el acumulador.");
      } else {
        onNotify(json.error || "No se pudo guardar la reseña.");
      }
    } finally {
      setSavingManual(false);
    }
  };

  const handleToggleVisible = async (rev: GoogleReviewItem) => {
    const res = await fetch("/api/admin/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle",
        id: rev.id,
        visible: rev.visible !== 1,
      }),
    });
    const json = (await res.json()) as { ok?: boolean; reviews?: GoogleReviewItem[] };
    if (res.ok && json.ok && json.reviews) {
      onReviewsUpdated(json.reviews);
    }
  };

  const handleDeleteReview = async (rev: GoogleReviewItem) => {
    const res = await fetch("/api/admin/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id: rev.id }),
    });
    const json = (await res.json()) as { ok?: boolean; reviews?: GoogleReviewItem[] };
    if (res.ok && json.ok && json.reviews) {
      onReviewsUpdated(json.reviews);
      onNotify("Reseña eliminada.");
    }
  };

  return (
    <CorbelLand i={2} className="cb-pane space-y-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]">
            <Star className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="m-0 text-base font-bold">
              Reseñas de Google Business (auto-activación ≥ {minRequired})
            </h2>
            <p className="cb-muted m-0 mt-0.5 text-xs leading-relaxed">
              Sincroniza automáticamente tus reseñas de Google y las acumula en Cloudflare D1. La
              sección del inicio permanece <strong>oculta</strong> hasta alcanzar{" "}
              <strong>{minRequired} reseñas reales</strong>; luego aparece sola en orden aleatorio.
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            isActiveLive
              ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
              : "bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]"
          }`}
        >
          {isActiveLive
            ? `Activa en vivo (${visibleCount})`
            : `Oculta (${visibleCount}/${minRequired})`}
        </span>
      </div>

      {/* Live progress bar toward activation threshold */}
      <div className="cb-well space-y-2 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold">
            Progreso de activación automática: {visibleCount} de {minRequired} reseñas reales
          </span>
          <span className="cb-muted font-mono text-[11px]">
            {isActiveLive
              ? "Sección visible + Schema estrellas activo"
              : `Faltan ${Math.max(0, minRequired - visibleCount)} para activarse sola`}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--cb-line)]">
          <div
            className="h-full rounded-full bg-johelo-orange transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Google Places API credentials & review link */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="cb-muted flex items-center justify-between text-xs font-semibold">
            <span>Google Place ID</span>
            <a
              href="https://developers.google.com/maps/documentation/javascript/examples/places-placeid-finder"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[var(--cb-primary-ink)] underline"
            >
              Buscar Place ID <ExternalLink className="h-3 w-3" />
            </a>
          </span>
          <input
            value={settings.google_place_id || ""}
            onChange={(e) => onChangeSettings({ google_place_id: e.target.value })}
            placeholder="Ej: ChIJ..."
            className="cb-input"
          />
        </label>

        <label className="grid gap-1">
          <span className="cb-muted flex items-center justify-between text-xs font-semibold">
            <span>Google Places API Key (solo servidor)</span>
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="cb-muted inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[11px] font-semibold"
            >
              {showKey ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {showKey ? "Ocultar" : "Ver"}
            </button>
          </span>
          <input
            type={showKey ? "text" : "password"}
            value={settings.google_places_api_key || ""}
            onChange={(e) => onChangeSettings({ google_places_api_key: e.target.value })}
            placeholder="AIzaSy..."
            autoComplete="off"
            className="cb-input"
          />
        </label>

        <label className="grid gap-1">
          <span className="cb-muted text-xs font-semibold">
            Enlace directo para dejar reseña (opcional)
          </span>
          <input
            value={settings.google_review_url || ""}
            onChange={(e) => onChangeSettings({ google_review_url: e.target.value })}
            placeholder="https://g.page/r/.../review"
            className="cb-input"
          />
        </label>

        <label className="grid gap-1">
          <span className="cb-muted text-xs font-semibold">
            Mínimo de reseñas reales para mostrar en la web
          </span>
          <input
            type="number"
            min={1}
            max={100}
            value={minRequired}
            onChange={(e) =>
              onChangeSettings({
                google_reviews_min: Math.max(1, Math.min(100, Number(e.target.value) || 10)),
              })
            }
            className="cb-input"
          />
        </label>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={syncing}
          onClick={handleSyncNow}
          className="cb-btn cb-btn-accent cb-btn-sm"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} aria-hidden="true" />
          {syncing ? "Sincronizando con Google…" : "Guardar y sincronizar ahora"}
        </button>

        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="cb-btn cb-btn-sm"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          {showPreview ? "Ocultar vista previa" : "Previsualizar carrusel"}
        </button>

        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="cb-btn cb-btn-sm"
        >
          {showGuide ? "Ocultar guía y webhook" : "Cómo enlazar con Google"}
        </button>

        <button
          type="button"
          onClick={() => setShowManualForm((v) => !v)}
          className="cb-btn cb-btn-ghost cb-btn-sm"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Importar reseña real
        </button>
      </div>

      {syncFeedback && (
        <p
          className={`m-0 rounded-xl px-3 py-2 text-xs font-bold ${
            syncFeedback.ok
              ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
              : "bg-[var(--cb-down-soft)] text-[var(--cb-down)]"
          }`}
        >
          {syncFeedback.msg}
        </p>
      )}

      {/* Private admin preview of the adapted Johelo marquee */}
      {showPreview && (
        <div className="space-y-2 rounded-2xl border border-[var(--cb-line)] p-3">
          <p className="cb-muted m-0 text-[11px] font-semibold">
            Vista previa privada del diseño (en <code>johelostudio.com</code> sigue oculta hasta
            llegar a {minRequired} reseñas reales):
          </p>
          <JoheloReviewsMarquee state={previewState} lang="es" previewMode />
        </div>
      )}

      {/* Setup guide: Places API (auto every 6h) + Real-time Webhook */}
      {showGuide && (
        <div className="cb-well space-y-3 rounded-2xl p-4 text-xs">
          <p className="m-0 font-bold">
            Opción A — Conexión directa con Google Places API (automática cada 6 horas, $0):
          </p>
          <ol className="cb-muted m-0 list-decimal space-y-1.5 pl-5 leading-relaxed">
            <li>
              Cuando Google verifique tu Perfil de Negocio <strong>Johelo Studio</strong>, busca tu{" "}
              <strong>Place ID</strong> con el enlace de arriba (empieza por <code>ChIJ...</code>).
            </li>
            <li>
              En{" "}
              <a
                href="https://console.cloud.google.com/apis/library/places-backend.googleapis.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[var(--cb-primary-ink)] underline"
              >
                Google Cloud Console
              </a>{" "}
              activa <strong>Places API (New)</strong>, crea una API Key restringida solo a Places
              API y pégala arriba.
            </li>
            <li>
              Pulsa <strong>Guardar y sincronizar ahora</strong>. Desde ahí, tu web consulta Google
              sola cada 6 horas y <strong>acumula cada reseña nueva en D1</strong> sin borrar las
              anteriores.
            </li>
          </ol>

          <div className="border-t border-[var(--cb-line)] pt-3">
            <p className="m-0 font-bold">
              Opción B — Webhook instantáneo (Make.com / Zapier → tiempo real en 2 seg):
            </p>
            <p className="cb-muted m-0 mt-1 leading-relaxed">
              Si quieres que cada nueva reseña de Google Business Profile entre al segundo exacto
              (sin depender del límite de 5 por lectura de Places), envía un <code>POST</code> JSON
              a esta URL con la cabecera <code>x-johelo-secret</code>:
            </p>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <input readOnly value={webhookUrl} className="cb-input flex-1 font-mono text-[11px]" />
                <button
                  type="button"
                  onClick={() => onCopy("rev-webhook-url", webhookUrl, "URL Webhook reseñas")}
                  className="cb-btn cb-btn-sm shrink-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedKey === "rev-webhook-url" ? "¡Ok!" : "Copiar"}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={settings.google_reviews_webhook_secret || ""}
                  onChange={(e) =>
                    onChangeSettings({ google_reviews_webhook_secret: e.target.value })
                  }
                  placeholder="Token secreto x-johelo-secret"
                  className="cb-input flex-1 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={handleGenerateWebhookSecret}
                  className="cb-btn cb-btn-sm shrink-0"
                >
                  Generar
                </button>
              </div>
            </div>
            <pre className="cb-scroll mt-2 mb-0 overflow-auto rounded-xl bg-black/80 p-2.5 font-mono text-[10.5px] leading-relaxed text-johelo-paper">
{`POST ${webhookUrl}
Header: x-johelo-secret: ${settings.google_reviews_webhook_secret || "<tu-token>"}
Body:   { "author_name": "Nombre", "rating": 5, "body": "Comentario real de Google", "published_at": "2026-12-16T15:00:00Z" }`}
            </pre>
          </div>
        </div>
      )}

      {/* Manual historical review import form */}
      {showManualForm && (
        <div className="cb-well space-y-3 rounded-2xl p-4">
          <p className="m-0 text-xs font-bold">Importar reseña real de tu perfil de Google</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              value={mAuthor}
              onChange={(e) => setMAuthor(e.target.value)}
              placeholder="Nombre del cliente (como sale en Google)"
              className="cb-input sm:col-span-2"
            />
            <select
              value={mRating}
              onChange={(e) => setMRating(Number(e.target.value))}
              className="cb-input"
            >
              <option value={5}>5 estrellas</option>
              <option value={4}>4 estrellas</option>
              <option value={3}>3 estrellas</option>
              <option value={2}>2 estrellas</option>
              <option value={1}>1 estrella</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={mBody}
            onChange={(e) => setMBody(e.target.value)}
            placeholder="Pega exactamente el comentario real que dejó en Google…"
            className="cb-input w-full resize-y py-2"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              value={mRelative}
              onChange={(e) => setMRelative(e.target.value)}
              placeholder="Etiqueta ej. Hace 2 semanas / Google"
              className="cb-input max-w-[240px]"
            />
            <button
              type="button"
              disabled={savingManual || !mAuthor.trim() || !mBody.trim()}
              onClick={handleAddManual}
              className="cb-btn cb-btn-ink cb-btn-sm"
            >
              {savingManual ? "Guardando…" : "Guardar reseña"}
            </button>
          </div>
        </div>
      )}

      {/* Accumulated reviews list */}
      {reviews.length > 0 && (
        <div className="space-y-2 border-t border-[var(--cb-line)] pt-3">
          <p className="cb-muted m-0 text-xs font-bold">
            Reseñas acumuladas en D1 ({reviews.length})
          </p>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="cb-well flex items-start justify-between gap-3 rounded-xl p-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{rev.author_name}</span>
                    <span className="font-mono text-[11px] text-johelo-orange">
                      {"★".repeat(Math.min(5, Math.max(1, rev.rating)))}
                    </span>
                    <span className="cb-faint font-mono text-[10px] uppercase">
                      {rev.source === "google_places"
                        ? "Google Places"
                        : rev.source === "google_webhook"
                          ? "Webhook"
                          : "Importada"}
                    </span>
                    {rev.visible !== 1 && (
                      <span className="rounded-full bg-[var(--cb-warn-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--cb-warn)]">
                        Oculta
                      </span>
                    )}
                  </div>
                  <p className="cb-muted m-0 mt-1 line-clamp-2 leading-relaxed">{rev.body}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    title={rev.visible === 1 ? "Ocultar" : "Mostrar"}
                    onClick={() => handleToggleVisible(rev)}
                    className="cb-btn cb-btn-ghost cb-btn-sm"
                  >
                    {rev.visible === 1 ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    title="Eliminar reseña"
                    onClick={() => handleDeleteReview(rev)}
                    className="cb-btn cb-btn-ghost cb-btn-sm text-[var(--cb-down)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </CorbelLand>
  );
}
