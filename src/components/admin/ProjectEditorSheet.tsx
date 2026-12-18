"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  Clapperboard,
  CloudUpload,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Layers,
  Link2,
  Monitor,
  Play,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  buildCloudinaryPosterAtSecond,
  inferVideoMetadata,
  uploadToCloudinaryDirect,
} from "@/lib/external-video";
import { getPublishedLinkLabel, parseVideoUrl } from "@/lib/i18n";
import { prewarmVideo } from "@/lib/video-prewarm";
import type { ProjectCategory, ProjectItem, SiteSettings, VideoAspect } from "@/lib/types";

interface ProjectEditorSheetProps {
  isNew: boolean;
  initial: Partial<ProjectItem>;
  settings: SiteSettings;
  onClose: () => void;
  onOpenCloudSetup: () => void;
  onSaved: (item: ProjectItem) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_OPTIONS: { id: ProjectCategory; label: string }[] = [
  { id: "video", label: "Video & Reels" },
  { id: "web", label: "Página Web" },
  { id: "identity", label: "Identidad & Logo" },
  { id: "packaging", label: "Empaques & Impresión" },
];

const PLACEMENTS = [
  {
    key: "show_in_hero" as const,
    label: "Showreel del Hero",
    desc: "Aparece en la secuencia principal de portada.",
    icon: Film,
  },
  {
    key: "show_in_carousel" as const,
    label: "Capítulo Portafolio",
    desc: "Se muestra en grande en su capítulo por disciplina.",
    icon: Layers,
  },
  {
    key: "show_in_marquee" as const,
    label: "Túnel Líquido",
    desc: "Flota en las filas curvas con efecto arcoíris.",
    icon: Sparkles,
  },
];

function buildInitialDraft(initial: Partial<ProjectItem>): Partial<ProjectItem> {
  return {
    show_in_hero: 1,
    show_in_carousel: 1,
    show_in_marquee: 1,
    video_aspect: initial.category === "video" ? "9:16" : "16:9",
    published: 1,
    featured: 1,
    ...initial,
  };
}

/**
 * Corbel-styled Zero-Friction Project & Reel Sliding Drawer:
 * - Inherits Corbel theme (light/dark) and all 4 palettes automatically via --cb-* variables.
 * - Direct browser-to-Cloudinary CDN upload (0 KB on site) + live YouTube Private/Unlisted validator.
 * - 3-card placement picker + 9:16 vs 16:9 orientation toggle.
 */
export function ProjectEditorSheet({
  isNew,
  initial,
  settings,
  onClose,
  onOpenCloudSetup,
  onSaved,
  onNotify,
}: ProjectEditorSheetProps) {
  const [draft, setDraft] = useState<Partial<ProjectItem>>(() => buildInitialDraft(initial));
  const [showAdvanced, setShowAdvanced] = useState(() =>
    Boolean(initial.problem_es || initial.live_url || initial.title_en)
  );
  const [uploadingKind, setUploadingKind] = useState<"video" | "cover" | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [detectedHint, setDetectedHint] = useState("");
  const [detectedPoster, setDetectedPoster] = useState<string | null>(null);
  const [videoWarning, setVideoWarning] = useState("");
  const [checkingVideo, setCheckingVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoCurrentTime, setVideoCurrentTime] = useState(0);
  const [capturingFrame, setCapturingFrame] = useState(false);
  const [showEmbedPlayer, setShowEmbedPlayer] = useState(false);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);

  const parsedVideo = useMemo(() => parseVideoUrl(draft.video_url), [draft.video_url]);

  const isCloudinaryVideo = useMemo(
    () => Boolean(draft.video_url && buildCloudinaryPosterAtSecond(draft.video_url, 1)),
    [draft.video_url]
  );

  const keyframeChoices = useMemo(() => {
    if (!draft.video_url || !isCloudinaryVideo) return [];
    const dur = videoDuration > 1 ? videoDuration : 12;
    const fractions = [0.05, 0.25, 0.5, 0.72, 0.9];
    return fractions.map((f) => {
      const sec = Math.max(0.2, Math.round(dur * f * 10) / 10);
      const urls = buildCloudinaryPosterAtSecond(draft.video_url!, sec)!;
      return { sec, ...urls };
    });
  }, [draft.video_url, isCloudinaryVideo, videoDuration]);

  useEffect(() => {
    setVideoDuration(0);
    setVideoCurrentTime(0);
    setShowEmbedPlayer(false);
  }, [draft.video_url]);

  const formatTimecode = (sec: number) => {
    const safe = Math.max(0, sec);
    const m = Math.floor(safe / 60);
    const s = Math.floor(safe % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const applyFrameAtSecond = async (sec: number) => {
    const cleanSec = Math.max(0, Math.round(sec * 10) / 10);
    if (draft.video_url) {
      const cloudPoster = buildCloudinaryPosterAtSecond(draft.video_url, cleanSec);
      if (cloudPoster) {
        setDraft((prev) => ({
          ...prev,
          cover_image: cloudPoster.posterUrl,
          cover_image_sm: cloudPoster.posterSmUrl,
        }));
        onNotify(`Portada actualizada al segundo ${formatTimecode(cleanSec)}.`);
        return;
      }
    }

    // Fallback for non-Cloudinary direct MP4: capture paused frame via canvas
    const videoEl = previewVideoRef.current;
    if (!videoEl || videoEl.videoWidth === 0) {
      setErrorMsg("Espera a que cargue el video para capturar el fotograma.");
      return;
    }

    setCapturingFrame(true);
    setErrorMsg("");
    try {
      const canvas = document.createElement("canvas");
      const targetW = Math.min(1080, videoEl.videoWidth);
      const scale = targetW / videoEl.videoWidth;
      canvas.width = targetW;
      canvas.height = Math.round(videoEl.videoHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No se pudo inicializar el lienzo.");
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.88)
      );
      if (!blob) throw new Error("No se pudo extraer la imagen del video (CORS).");
      const file = new File([blob], `cover-${Math.round(cleanSec)}s.webp`, { type: "image/webp" });
      await handleCoverFileSelect(file);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo capturar este fotograma. Sube una imagen de portada manualmente."
      );
    } finally {
      setCapturingFrame(false);
    }
  };

  const cloudinaryReady = Boolean(
    settings.cloudinary_cloud?.trim() && settings.cloudinary_preset?.trim()
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const url = (draft.video_url || "").trim();
    if (!url || !/(youtube\.com|youtu\.be|vimeo\.com)/i.test(url)) {
      setVideoWarning("");
      setCheckingVideo(false);
      return;
    }

    let cancelled = false;
    setCheckingVideo(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/check-video?url=${encodeURIComponent(url)}`);
        if (!res.ok || cancelled) return;
        const info = (await res.json()) as {
          embeddable?: boolean;
          message?: string;
          title?: string;
          thumbnailUrl?: string;
          aspect?: VideoAspect;
        };
        if (cancelled) return;

        if (info.embeddable === false) {
          setVideoWarning(
            info.message ||
              "YouTube bloqueó este video (Privado). Cámbialo a No listado / Oculto en YouTube Studio."
          );
          setDetectedHint("");
          return;
        }

        setVideoWarning("");
        if (info.message) setDetectedHint(info.message);
        if (info.thumbnailUrl) setDetectedPoster(info.thumbnailUrl);
        setDraft((prev) => {
          const next = { ...prev };
          if (info.aspect) next.video_aspect = info.aspect;
          if (info.title && !prev.title_es?.trim()) next.title_es = info.title;
          const isPlaceholder =
            !prev.cover_image || prev.cover_image.startsWith("/media/projects/web-showcase-1");
          if (info.thumbnailUrl && (isNew || isPlaceholder)) {
            next.cover_image = info.thumbnailUrl;
            next.cover_image_sm = info.thumbnailUrl;
          }
          return next;
        });
      } catch {
        // non-blocking
      } finally {
        if (!cancelled) setCheckingVideo(false);
      }
    }, 360);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draft.video_url, isNew]);

  const handleVideoFileSelect = async (file: File | undefined) => {
    if (!file) return;
    if (!cloudinaryReady) {
      setErrorMsg(
        "Conecta tu cuenta gratuita de Cloudinary en Ajustes (toma 1 minuto) para subir videos directos sin llenar tu web, o pega un enlace de YouTube No listado."
      );
      return;
    }

    const sizeMb = file.size / (1024 * 1024);
    if (sizeMb > 98) {
      setErrorMsg(
        `Este video pesa ${sizeMb.toFixed(1)} MB y supera el límite de 100 MB del plan gratuito de Cloudinary. Comprímelo a MP4 1080p (< 95 MB) antes de subirlo.`
      );
      return;
    }

    setErrorMsg("");
    setUploadingKind("video");
    setUploadPct(4);
    try {
      const result = await uploadToCloudinaryDirect({
        file,
        cloudName: settings.cloudinary_cloud!,
        uploadPreset: settings.cloudinary_preset!,
        resourceType: "video",
        onProgress: setUploadPct,
      });

      const updatedDraft: Partial<ProjectItem> = {
        ...draft,
        category: draft.category || "video",
        video_url: result.url,
        video_aspect: result.aspect || draft.video_aspect || "9:16",
        cover_image: result.posterUrl || draft.cover_image,
        cover_image_sm: result.posterSmUrl || result.posterUrl || draft.cover_image_sm,
      };
      setDraft(updatedDraft);
      // Warm Cloudinary adaptive HLS (`sp_auto`) immediately in the background
      void prewarmVideo(result.url, { includeFirstChunk: false });

      // Auto-persist in background when editing an existing project so the video is never lost,
      // while keeping the drawer open so Joel can pick the cover frame & paste the published link.
      if (!isNew && updatedDraft.id && updatedDraft.title_es?.trim()) {
        const saveRes = await fetch("/api/admin/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedDraft),
        });
        const saveJson = (await saveRes.json().catch(() => ({}))) as {
          ok?: boolean;
          project?: ProjectItem;
          error?: string;
        };
        if (saveRes.ok && saveJson.project) {
          setDetectedHint(
            `¡Video guardado (${result.aspect === "9:16" ? "Vertical 9:16" : "Horizontal 16:9"})! Elige abajo el fotograma de portada o pega dónde está publicado y pulsa «Guardar cambios».`
          );
          onNotify("Video subido y guardado. Puedes elegir su fotograma de portada abajo.");
          return;
        }
        setErrorMsg(saveJson.error || "El video subió a Cloudinary, pero falló el guardado. Pulsa Guardar cambios.");
        return;
      }

      setDetectedHint(
        `Subido directo a Cloudinary (${result.aspect === "9:16" ? "Vertical 9:16" : "Horizontal 16:9"}) · Portada automática · Pulsa «Publicar pieza» para guardar.`
      );
      onNotify("Video subido a Cloudinary. Pulsa Publicar pieza para guardar.");
    } catch (err) {
      const raw = err instanceof Error ? err.message : "No se pudo subir el video.";
      const friendly = /file size too large|maximum is/i.test(raw)
        ? `Cloudinary rechazó el video por tamaño (${sizeMb.toFixed(1)} MB; máximo 100 MB en plan gratis). Comprímelo primero a MP4 1080p.`
        : raw;
      setErrorMsg(friendly);
    } finally {
      setUploadingKind(null);
      setUploadPct(0);
    }
  };

  const handleCoverFileSelect = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg("");
    setUploadingKind("cover");
    setUploadPct(10);

    try {
      if (cloudinaryReady) {
        const result = await uploadToCloudinaryDirect({
          file,
          cloudName: settings.cloudinary_cloud!,
          uploadPreset: settings.cloudinary_preset!,
          resourceType: "image",
          onProgress: setUploadPct,
        });
        setDraft((prev) => ({
          ...prev,
          cover_image: result.url,
          cover_image_sm: result.posterSmUrl || result.url,
        }));
        onNotify("Portada subida a Cloudinary.");
        return;
      }

      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.url) {
        setErrorMsg(json.error || "Error subiendo la imagen.");
        return;
      }
      setDraft((prev) => ({
        ...prev,
        cover_image: json.url,
        cover_image_sm: json.url,
      }));
      onNotify("Portada subida.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error subiendo portada.");
    } finally {
      setUploadingKind(null);
      setUploadPct(0);
    }
  };

  const handleVideoUrlChange = (url: string) => {
    const meta = inferVideoMetadata(url);
    setDetectedHint(meta.label || "");
    setDetectedPoster(meta.posterUrl || null);
    setDraft((prev) => {
      const next: Partial<ProjectItem> = { ...prev, video_url: url };
      if (meta.aspect) next.video_aspect = meta.aspect;
      const isPlaceholderCover =
        !prev?.cover_image || prev.cover_image.startsWith("/media/projects/web-showcase-1");
      if (meta.posterUrl && (isNew || isPlaceholderCover)) {
        next.cover_image = meta.posterUrl;
        next.cover_image_sm = meta.posterUrl;
      }
      return next;
    });
  };

  const togglePlacement = (key: "show_in_hero" | "show_in_carousel" | "show_in_marquee") => {
    setDraft((prev) => ({
      ...prev,
      [key]: prev?.[key] === 0 ? 1 : 0,
    }));
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft.title_es?.trim()) {
      setErrorMsg("Escribe un título corto para identificar este proyecto o reel.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = (await res.json()) as { ok?: boolean; project?: ProjectItem; error?: string };
      if (!res.ok || !json.project) {
        setErrorMsg(json.error || "Error al guardar el proyecto.");
        setSaving(false);
        return;
      }
      onSaved(json.project);
    } catch {
      setErrorMsg("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90]">
      <div
        className="absolute inset-0 z-0 bg-black/45 backdrop-blur-[6px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={isNew ? "Subir proyecto o reel" : "Editar proyecto"}
        onClick={(e) => e.stopPropagation()}
        className="cb-float absolute top-3 right-3 bottom-3 z-10 flex w-[min(600px,calc(100vw-24px))] flex-col overflow-hidden rounded-[26px] max-sm:inset-0 max-sm:w-full max-sm:rounded-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--cb-line)] px-5 py-4">
          <div>
            <h2 className="m-0 text-[18px] font-bold tracking-[-0.02em]">
              {isNew ? "Nuevo proyecto o reel" : "Editar proyecto"}
            </h2>
            <p className="cb-muted m-0 mt-0.5 text-xs">
              Sube el archivo o enlace y elige en qué partes de tu web se muestra.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="cb-btn h-9 w-9 p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="cb-scroll flex-1 space-y-6 overflow-y-auto p-5">
            {/* STEP 1: Media */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold">
                  1. Video o portada (0 KB en tu web)
                </span>
                {cloudinaryReady ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-up-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--cb-up)]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Cloudinary activo
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenCloudSetup}
                    className="cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-[11.5px] font-bold text-[var(--cb-primary-ink)] underline underline-offset-2"
                  >
                    Conectar Cloudinary gratis (1 min)
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-start gap-3.5">
                <div className="cb-well relative h-28 w-28 flex-none overflow-hidden rounded-2xl border border-[var(--cb-line)]">
                  <img
                    src={draft.cover_image || "/media/projects/web-showcase-1.webp"}
                    alt="Vista previa"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (!el.dataset.fb) {
                        el.dataset.fb = "1";
                        el.src = "/media/projects/ciclico-video.webp";
                      }
                    }}
                    className="h-full w-full object-cover"
                  />
                  {draft.video_url && (
                    <span className="absolute right-1.5 bottom-1.5 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {draft.video_aspect === "9:16" ? "9:16" : "16:9"}
                    </span>
                  )}
                </div>

                <div className="min-w-[220px] flex-1 space-y-2.5">
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = "";
                      void handleVideoFileSelect(f);
                    }}
                  />
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/webp,image/jpeg,image/png,image/avif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = "";
                      void handleCoverFileSelect(f);
                    }}
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={uploadingKind !== null}
                      onClick={() =>
                        cloudinaryReady ? videoInputRef.current?.click() : onOpenCloudSetup()
                      }
                      className="cb-btn cb-btn-accent cb-btn-sm"
                    >
                      <CloudUpload className="h-4 w-4" aria-hidden="true" />
                      {uploadingKind === "video"
                        ? `Subiendo reel ${uploadPct}%`
                        : cloudinaryReady
                        ? "Subir video directo"
                        : "Activar subida directa"}
                    </button>

                    <button
                      type="button"
                      disabled={uploadingKind !== null}
                      onClick={() => coverInputRef.current?.click()}
                      className="cb-btn cb-btn-sm"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {uploadingKind === "cover" ? "Subiendo…" : "Subir imagen"}
                    </button>
                  </div>

                  {uploadingKind === "video" && (
                    <div className="cb-well h-1.5 w-full overflow-hidden rounded-full">
                      <div
                        className="h-full bg-[var(--cb-primary)] transition-transform duration-150"
                        style={{
                          transform: `scaleX(${Math.max(0.05, uploadPct / 100)})`,
                          transformOrigin: "left center",
                        }}
                      />
                    </div>
                  )}

                  <div className="relative">
                    <Link2
                      className="cb-faint pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="url"
                      value={draft.video_url || ""}
                      onChange={(e) => handleVideoUrlChange(e.target.value)}
                      placeholder="O pega enlace Google Drive (5TB) / YouTube No listado / Vimeo / Cloudinary…"
                      className="cb-input h-9 pr-3 pl-8 text-xs"
                    />
                  </div>

                  {checkingVideo && (
                    <p className="cb-faint m-0 text-[11px]">
                      Verificando permisos del enlace en YouTube…
                    </p>
                  )}

                  {videoWarning && (
                    <p className="m-0 rounded-xl bg-[var(--cb-warn-soft)] px-3 py-2 text-[11px] leading-relaxed font-semibold text-[var(--cb-warn)]">
                      {videoWarning}
                    </p>
                  )}

                  {errorMsg && (
                    <p
                      role="alert"
                      className="m-0 rounded-xl bg-[var(--cb-down-soft)] px-3 py-2 text-[11.5px] leading-relaxed font-semibold text-[var(--cb-down)]"
                    >
                      {errorMsg}
                    </p>
                  )}

                  {detectedHint && !videoWarning && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--cb-up)]">
                      <span>{detectedHint}</span>
                      {detectedPoster && draft.cover_image !== detectedPoster && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              cover_image: detectedPoster,
                              cover_image_sm: detectedPoster,
                            }))
                          }
                          className="cursor-pointer border-0 bg-transparent p-0 text-[11px] font-bold text-[var(--cb-primary-ink)] underline underline-offset-2"
                        >
                          Usar miniatura del video
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* LIVE VIDEO VISUALIZER + REEL COVER FRAME PICKER */}
              {parsedVideo && (
                <div className="cb-well space-y-3 rounded-2xl border border-[var(--cb-line)] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                      <Film className="h-3.5 w-3.5 text-[var(--cb-primary)]" aria-hidden="true" />
                      Visualizador del video{" "}
                      {parsedVideo.kind === "direct" ? "y selector de portada" : ""}
                    </span>
                    {parsedVideo.kind === "direct" && videoDuration > 0 && (
                      <span className="cb-faint font-mono text-[11px] tabular-nums">
                        {formatTimecode(videoCurrentTime)} / {formatTimecode(videoDuration)}
                      </span>
                    )}
                  </div>

                  {parsedVideo.kind === "direct" ? (
                    <>
                      <div
                        className={
                          draft.video_aspect === "9:16"
                            ? "mx-auto aspect-[9/16] max-h-[340px] w-auto overflow-hidden rounded-xl bg-black"
                            : "aspect-video w-full overflow-hidden rounded-xl bg-black"
                        }
                      >
                        <video
                          ref={previewVideoRef}
                          src={parsedVideo.src}
                          poster={draft.cover_image}
                          controls
                          playsInline
                          preload="metadata"
                          crossOrigin="anonymous"
                          onLoadedMetadata={(e) => {
                            const dur = e.currentTarget.duration;
                            if (Number.isFinite(dur) && dur > 0) setVideoDuration(dur);
                          }}
                          onTimeUpdate={(e) => setVideoCurrentTime(e.currentTarget.currentTime)}
                          className="h-full w-full bg-black object-contain"
                        />
                      </div>

                      {/* Timeline Scrubber + Capture Exact Frame Button */}
                      <div className="space-y-2.5">
                        {videoDuration > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="cb-muted font-semibold">
                                Desliza para elegir el fotograma exacto de portada
                              </span>
                              <span className="font-mono font-bold text-[var(--cb-primary-ink)]">
                                {formatTimecode(videoCurrentTime)}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={Math.max(0.1, videoDuration)}
                              step={0.1}
                              value={Math.min(videoCurrentTime, videoDuration)}
                              onChange={(e) => {
                                const t = Number(e.target.value);
                                setVideoCurrentTime(t);
                                if (previewVideoRef.current) {
                                  previewVideoRef.current.pause();
                                  previewVideoRef.current.currentTime = t;
                                }
                              }}
                              aria-label="Seleccionar segundo de portada"
                              className="w-full cursor-pointer accent-johelo-orange"
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={capturingFrame}
                            onClick={() => void applyFrameAtSecond(videoCurrentTime)}
                            className="cb-btn cb-btn-accent cb-btn-sm"
                          >
                            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                            {capturingFrame
                              ? "Capturando fotograma…"
                              : `Usar fotograma (${formatTimecode(videoCurrentTime)}) como portada`}
                          </button>
                          <span className="cb-faint text-[11px]">
                            {isCloudinaryVideo
                              ? "Instantáneo · 0 KB extra"
                              : "Captura directa del fotograma"}
                          </span>
                        </div>

                        {/* 5-Thumbnail Quick Reel Cover Strip (Cloudinary videos) */}
                        {keyframeChoices.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <span className="cb-faint block text-[11px] font-semibold">
                              O elige con 1 toque una portada sugerida del reel:
                            </span>
                            <div className="grid grid-cols-5 gap-1.5">
                              {keyframeChoices.map((kf) => {
                                const isPicked = draft.cover_image === kf.posterUrl;
                                return (
                                  <button
                                    key={kf.sec}
                                    type="button"
                                    onClick={() => {
                                      setVideoCurrentTime(kf.sec);
                                      if (previewVideoRef.current) {
                                        previewVideoRef.current.pause();
                                        previewVideoRef.current.currentTime = kf.sec;
                                      }
                                      void applyFrameAtSecond(kf.sec);
                                    }}
                                    className={`group relative overflow-hidden rounded-lg border-2 p-0 cursor-pointer transition-all ${
                                      draft.video_aspect === "9:16" ? "aspect-[9/16]" : "aspect-video"
                                    } ${
                                      isPicked
                                        ? "border-johelo-orange shadow-sm"
                                        : "border-transparent opacity-80 hover:opacity-100"
                                    }`}
                                  >
                                    <img
                                      src={kf.thumbUrl}
                                      alt={`Portada ${formatTimecode(kf.sec)}`}
                                      loading="lazy"
                                      className="h-full w-full object-cover"
                                    />
                                    <span className="absolute right-0.5 bottom-0.5 rounded bg-black/80 px-1 py-0.5 font-mono text-[9px] font-bold text-white">
                                      {formatTimecode(kf.sec)}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2">
                      {showEmbedPlayer ? (
                        <div
                          className={
                            draft.video_aspect === "9:16"
                              ? "mx-auto aspect-[9/16] max-h-[320px] w-auto overflow-hidden rounded-xl bg-black"
                              : "aspect-video w-full overflow-hidden rounded-xl bg-black"
                          }
                        >
                          <iframe
                            src={parsedVideo.embedUrl}
                            title={draft.title_es || "Vista previa de video"}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowEmbedPlayer(true)}
                          className="cb-btn cb-btn-sm"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          Previsualizar reproductor embebido
                        </button>
                      )}
                      <p className="cb-faint m-0 text-[11px]">
                        Para videos embebidos externos (Drive/YouTube), puedes cambiar la portada
                        con «Subir imagen» arriba.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                {(
                  [
                    {
                      id: "9:16" as VideoAspect,
                      label: "Vertical 9:16 (Reel / TikTok)",
                      icon: Smartphone,
                    },
                    {
                      id: "16:9" as VideoAspect,
                      label: "Horizontal 16:9 (Comercial / Web)",
                      icon: Monitor,
                    },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = (draft.video_aspect || "16:9") === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDraft({ ...draft, video_aspect: opt.id })}
                      className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[var(--cb-primary)] bg-[var(--cb-primary-soft)] text-[var(--cb-text)]"
                          : "border-[var(--cb-line-2)] bg-transparent text-[var(--cb-muted)] hover:text-[var(--cb-text)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* STEP 2: Website Placement */}
            <section className="space-y-2.5 border-t border-[var(--cb-line)] pt-5">
              <div>
                <span className="block text-xs font-bold">2. ¿Dónde se muestra en tu web?</span>
                <p className="cb-muted m-0 mt-0.5 text-xs">
                  Activa las secciones donde quieres que aparezca esta pieza.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {PLACEMENTS.map((pl) => {
                  const Icon = pl.icon;
                  const active = draft[pl.key] !== 0;
                  return (
                    <button
                      key={pl.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePlacement(pl.key)}
                      className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-colors ${
                        active
                          ? "border-[var(--cb-primary)] bg-[var(--cb-primary-soft)] text-[var(--cb-text)]"
                          : "border-[var(--cb-line-2)] bg-transparent text-[var(--cb-muted)] hover:border-[var(--cb-text)]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <Icon
                          className={`h-4 w-4 ${active ? "text-[var(--cb-primary)]" : "cb-faint"}`}
                          aria-hidden="true"
                        />
                        <span
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${
                            active
                              ? "border-[var(--cb-primary)] bg-[var(--cb-primary)] text-white"
                              : "border-[var(--cb-line-2)]"
                          }`}
                        >
                          {active && <Check className="h-3 w-3" aria-hidden="true" />}
                        </span>
                      </div>
                      <span className="text-xs font-bold">{pl.label}</span>
                      <span className="cb-muted text-[11px] leading-snug">{pl.desc}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* STEP 3: Project Details */}
            <section className="space-y-3 border-t border-[var(--cb-line)] pt-5">
              <span className="block text-xs font-bold">3. Datos del proyecto</span>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="grid gap-1 sm:col-span-2">
                  <span className="cb-muted text-xs font-semibold">Título *</span>
                  <input
                    required
                    value={draft.title_es || ""}
                    onChange={(e) => setDraft({ ...draft, title_es: e.target.value })}
                    placeholder="Ej: Reel Campaña Zapatos · Ep. 02"
                    className="cb-input"
                  />
                </label>

                <label className="grid gap-1">
                  <span className="cb-muted text-xs font-semibold">Capítulo / Categoría</span>
                  <select
                    value={draft.category || "video"}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value as ProjectCategory })
                    }
                    className="cb-input"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1">
                  <span className="cb-muted text-xs font-semibold">Cliente / Marca</span>
                  <input
                    value={draft.client_name || ""}
                    onChange={(e) => setDraft({ ...draft, client_name: e.target.value })}
                    placeholder="Ej: Cíclico Menswear"
                    className="cb-input"
                  />
                </label>

                <label className="grid gap-1 sm:col-span-2">
                  <span className="cb-muted flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                    <span>
                      Enlace donde está publicado (Instagram, TikTok, YouTube, Behance o Web)
                    </span>
                    {draft.live_url?.trim() && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--cb-primary-ink)]">
                        Botón: {getPublishedLinkLabel(draft.live_url, draft.category || "video", "es")}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <input
                    type="url"
                    value={draft.live_url || ""}
                    onChange={(e) => setDraft({ ...draft, live_url: e.target.value })}
                    placeholder="https://www.instagram.com/reel/... · https://tiktok.com/... · https://..."
                    className="cb-input"
                  />
                </label>
              </div>

              <div className="cb-well rounded-2xl border border-[var(--cb-line)]">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent px-3.5 text-xs font-semibold text-[var(--cb-muted)] hover:text-[var(--cb-text)]"
                >
                  <span className="truncate">Detalles opcionales (historia, portada manual o inglés)</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                {showAdvanced && (
                  <div className="grid grid-cols-1 gap-3 border-t border-[var(--cb-line)] p-3.5 sm:grid-cols-2">
                    <input
                      value={draft.title_en || ""}
                      onChange={(e) => setDraft({ ...draft, title_en: e.target.value })}
                      placeholder="Título en inglés (opcional)"
                      className="cb-input h-9 text-xs sm:col-span-2"
                    />
                    <input
                      value={draft.cover_image || ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          cover_image: e.target.value,
                          cover_image_sm: e.target.value,
                        })
                      }
                      placeholder="URL de portada manual"
                      className="cb-input h-9 text-xs sm:col-span-2"
                    />
                    <textarea
                      rows={2}
                      value={draft.problem_es || ""}
                      onChange={(e) => setDraft({ ...draft, problem_es: e.target.value })}
                      placeholder="Reto del cliente (opcional)"
                      className="cb-textarea text-xs"
                    />
                    <textarea
                      rows={2}
                      value={draft.solution_es || ""}
                      onChange={(e) => setDraft({ ...draft, solution_es: e.target.value })}
                      placeholder="Qué hiciste tú (opcional)"
                      className="cb-textarea text-xs"
                    />
                    <textarea
                      rows={2}
                      value={draft.result_es || ""}
                      onChange={(e) => setDraft({ ...draft, result_es: e.target.value })}
                      placeholder="Resultado obtenido (opcional)"
                      className="cb-textarea text-xs sm:col-span-2"
                    />
                  </div>
                )}
              </div>
            </section>

            {errorMsg && (
              <p className="m-0 rounded-xl bg-[var(--cb-down-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--cb-down)]">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Sticky Drawer Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-[var(--cb-line)] px-5 py-3.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={draft.published !== 0}
                onChange={(e) => setDraft({ ...draft, published: e.target.checked ? 1 : 0 })}
                className="h-4 w-4 accent-[var(--cb-primary)]"
              />
              <span>Visible al público</span>
            </label>

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="cb-btn cb-btn-ghost cb-btn-sm">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || uploadingKind !== null}
                className="cb-btn cb-btn-ink cb-btn-sm"
              >
                {saving ? (
                  "Guardando…"
                ) : (
                  <>
                    <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                    {isNew ? "Publicar pieza" : "Guardar cambios"}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProjectEditorSheet;
