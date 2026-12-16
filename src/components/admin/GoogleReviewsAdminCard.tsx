"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Mail,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import { CorbelLand } from "./corbel-primitives";
import { JoheloReviewsMarquee } from "@/components/ui/marquee-01";
import { buildGoogleReviewsAppsScriptCode } from "@/lib/google-reviews-script";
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
    source: "google_webhook",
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
    source: "google_webhook",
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
    body: "Cada reseña nueva que llegue a tu Gmail desde Google Business entra automáticamente sin tarjeta ni Google Cloud Billing.",
    relative_time: "Vista previa",
    published_at: "",
    source: "google_webhook",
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
    body: "Al llegar a 10 reseñas reales también se activan automáticamente las estrellas AggregateRating en Google Search.",
    relative_time: "Vista previa",
    published_at: "",
    source: "google_webhook",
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
  const [savingToken, setSavingToken] = useState(false);
  const [syncingPlaces, setSyncingPlaces] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [showScriptGuide, setShowScriptGuide] = useState(false);
  const [showPlacesAdvanced, setShowPlacesAdvanced] = useState(false);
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
  const hasSecret = Boolean(settings.google_reviews_webhook_secret?.trim());

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/reviews`
      : "https://johelostudio.com/api/webhooks/reviews";

  const appsScriptCode = useMemo(
    () =>
      buildGoogleReviewsAppsScriptCode(
        webhookUrl,
        settings.google_reviews_webhook_secret || "",
        settings.brand_name || "Johelo Studio"
      ),
    [webhookUrl, settings.google_reviews_webhook_secret, settings.brand_name]
  );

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

  const persistReviewSettings = async (patch: Partial<SiteSettings>, okMsg: string) => {
    setSavingToken(true);
    setFeedback(null);
    const merged = { ...settings, ...patch };
    onChangeSettings(patch);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(merged),
      });
      if (res.ok) {
        setFeedback({ ok: true, msg: okMsg });
        onNotify(okMsg);
      } else {
        setFeedback({ ok: false, msg: "No se pudo guardar la configuración de reseñas." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Error de red guardando configuración." });
    } finally {
      setSavingToken(false);
    }
  };

  const handleGenerateAndSaveToken = async () => {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    setShowScriptGuide(true);
    await persistReviewSettings(
      { google_reviews_webhook_secret: token },
      "Token secreto generado y guardado. Ya puedes copiar el código en script.google.com."
    );
  };

  const handleSyncPlacesNow = async () => {
    setSyncingPlaces(true);
    setFeedback(null);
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
        setFeedback({ ok: true, msg });
        onNotify("Reseñas sincronizadas con Google.");
      } else {
        setFeedback({
          ok: false,
          msg: json.error || "No se pudo sincronizar con Google Places.",
        });
      }
    } catch {
      setFeedback({ ok: false, msg: "Error de red sincronizando reseñas." });
    } finally {
      setSyncingPlaces(false);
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
              Reseñas de Google automáticas ($0 · Sin tarjeta · Activa en ≥ {minRequired})
            </h2>
            <p className="cb-muted m-0 mt-0.5 text-xs leading-relaxed">
              No necesitas tarjeta ni Google Cloud Billing. Cada vez que Google te avise por Gmail
              que un cliente dejó reseña en <strong>Johelo Studio</strong>, tu puente gratuito la
              envía aquí; al llegar a <strong>{minRequired} reales</strong>, el carrusel aparece
              solo en orden aleatorio.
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

      {/* Essential zero-card settings */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="cb-muted text-xs font-semibold">
            Enlace directo para que tus clientes dejen reseña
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

      {/* Primary action bar ($0 Gmail bridge first!) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={savingToken}
          onClick={handleGenerateAndSaveToken}
          className="cb-btn cb-btn-accent cb-btn-sm"
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          {savingToken
            ? "Guardando…"
            : hasSecret
              ? "Regenerar token automático"
              : "Activar puente gratis ($0 sin tarjeta)"}
        </button>

        <button
          type="button"
          onClick={() => setShowScriptGuide((v) => !v)}
          className="cb-btn cb-btn-sm"
        >
          {showScriptGuide ? "Ocultar código y pasos" : "Ver código y pasos (2 min · $0)"}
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
          onClick={() => setShowManualForm((v) => !v)}
          className="cb-btn cb-btn-ghost cb-btn-sm"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Importar reseña real
        </button>
      </div>

      {feedback && (
        <p
          className={`m-0 rounded-xl px-3 py-2 text-xs font-bold ${
            feedback.ok
              ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
              : "bg-[var(--cb-down-soft)] text-[var(--cb-down)]"
          }`}
        >
          {feedback.msg}
        </p>
      )}

      {/* Private admin preview */}
      {showPreview && (
        <div className="space-y-2 rounded-2xl border border-[var(--cb-line)] p-3">
          <p className="cb-muted m-0 text-[11px] font-semibold">
            Vista previa privada del diseño (en <code>johelostudio.com</code> sigue oculta hasta
            llegar a {minRequired} reseñas reales):
          </p>
          <JoheloReviewsMarquee state={previewState} lang="es" previewMode />
        </div>
      )}

      {/* PRIMARY RECOMMENDED GUIDE: $0 Gmail + Apps Script (Zero credit card, zero billing, no 5-review cap!) */}
      {showScriptGuide && (
        <div className="cb-well space-y-3 rounded-2xl p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Check className="h-4 w-4 text-[var(--cb-up)]" aria-hidden="true" />
              Puente automático Gmail → Johelo Studio ($0 · Sin tarjeta · Sin límite de 5 reseñas)
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                hasSecret
                  ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                  : "bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]"
              }`}
            >
              {hasSecret ? "Token listo" : "Pulsa Activar puente gratis arriba"}
            </span>
          </div>

          <ol className="cb-muted m-0 list-decimal space-y-1.5 pl-5 leading-relaxed">
            <li>
              Pulsa <strong>Activar puente gratis</strong> arriba (si aún no aparece{" "}
              <em>Token listo</em>) y luego pulsa <strong>Copiar código</strong> abajo.
            </li>
            <li>
              Abre{" "}
              <a
                href="https://script.google.com/home/start"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[var(--cb-primary-ink)] underline"
              >
                script.google.com
              </a>{" "}
              con tu cuenta <strong>johelo156@gmail.com</strong> → <strong>Nuevo proyecto</strong> →
              borra el texto inicial y pega el código.
            </li>
            <li>
              Arriba, selecciona la función <code>activarSincronizacionAutomatica</code> y pulsa{" "}
              <strong>Ejecutar</strong> (acepta el permiso para leer los correos de notificación de
              Google Business).
            </li>
            <li>
              ¡Listo para siempre! Cada hora revisa si llegó una reseña nueva de Google a tu Gmail y
              la guarda aquí automáticamente (sin borrar las anteriores).
            </li>
          </ol>

          <div className="flex items-center justify-between gap-2">
            <span className="cb-faint font-mono text-[11px]">
              Código listo con tu token secreto:
            </span>
            <button
              type="button"
              onClick={() => onCopy("rev-apps-script", appsScriptCode, "Código Apps Script reseñas")}
              className="cb-btn cb-btn-ink cb-btn-sm"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copiedKey === "rev-apps-script" ? "¡Copiado!" : "Copiar código"}
            </button>
          </div>

          <pre className="cb-scroll m-0 max-h-56 overflow-auto rounded-xl bg-black/80 p-3 font-mono text-[11px] leading-relaxed text-johelo-paper">
            {appsScriptCode}
          </pre>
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

      {/* Secondary optional section: Google Places API (only if user already has Google Cloud Billing) */}
      <div className="border-t border-[var(--cb-line)] pt-2">
        <button
          type="button"
          onClick={() => setShowPlacesAdvanced((v) => !v)}
          className="cb-faint cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold underline"
        >
          {showPlacesAdvanced
            ? "Ocultar opción avanzada (Google Places API)"
            : "Opción avanzada: Google Places API (solo si ya tienes facturación en Google Cloud)"}
        </button>

        {showPlacesAdvanced && (
          <div className="cb-well mt-3 space-y-3 rounded-2xl p-4">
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
                  <span>Google Places API Key</span>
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
            </div>

            <button
              type="button"
              disabled={syncingPlaces}
              onClick={handleSyncPlacesNow}
              className="cb-btn cb-btn-sm"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncingPlaces ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {syncingPlaces ? "Sincronizando…" : "Sincronizar con Places API"}
            </button>
          </div>
        )}
      </div>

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
                          ? "Gmail / Webhook"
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
                    {rev.visible === 1 ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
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
