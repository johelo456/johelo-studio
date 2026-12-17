"use client";

import { useState } from "react";
import { Eye, EyeOff, Globe, Play, X } from "lucide-react";
import type { LinkAttachment } from "@/lib/types";

/**
 * Renders reference links pasted in the internal chat INLINE inside the chat
 * bubble (YouTube/Vimeo player, image lightbox, direct video, or OpenGraph
 * card with optional inline iframe preview) — never forcing a page redirect.
 */
export function InlineLinkPreview({ link }: { link: LinkAttachment }) {
  const [playing, setPlaying] = useState(false);
  const [showIframe, setShowIframe] = useState(false);
  const [zoomImage, setZoomImage] = useState(false);

  if ((link.kind === "youtube" || link.kind === "vimeo") && link.embedUrl) {
    return (
      <div className="mt-2 overflow-hidden rounded-xl border border-white/12 bg-black">
        <div className="relative aspect-video w-full">
          {playing ? (
            <iframe
              src={link.embedUrl}
              title={link.title || "Video de referencia"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="group relative flex h-full w-full cursor-pointer items-center justify-center border-0 bg-johelo-ink-soft p-0"
            >
              {link.image && (
                <img
                  src={link.image}
                  alt={link.title || "Video"}
                  loading="lazy"
                  className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-95"
                />
              )}
              <span className="absolute inline-flex items-center gap-1.5 rounded-full bg-johelo-orange px-4 py-2 text-xs font-bold text-johelo-ink shadow-lg">
                <Play className="h-3.5 w-3.5 fill-current" />
                Ver video aquí
              </span>
            </button>
          )}
        </div>
        <div className="flex items-center justify-between px-3 py-1.5 text-[11px] text-johelo-paper/65">
          <span className="truncate">{link.title || link.domain}</span>
          <span className="shrink-0 opacity-70">{link.domain}</span>
        </div>
      </div>
    );
  }

  if (link.kind === "image" && link.image) {
    return (
      <>
        <button
          type="button"
          onClick={() => setZoomImage(true)}
          className="mt-2 block w-full overflow-hidden rounded-xl border border-white/12 bg-black p-0 text-left"
        >
          <img
            src={link.image}
            alt={link.title || "Imagen de referencia"}
            loading="lazy"
            className="max-h-56 w-full object-cover"
          />
          <span className="block truncate px-2.5 py-1 text-[11px] text-johelo-paper/65">
            {link.title || link.domain}
          </span>
        </button>

        {zoomImage && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setZoomImage(false)}
            className="fixed inset-0 z-90 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => setZoomImage(false)}
              aria-label="Cerrar imagen"
              className="fixed top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={link.image}
              alt={link.title || "Referencia"}
              className="max-h-[88svh] max-w-full rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </>
    );
  }

  if (link.kind === "video" && link.embedUrl) {
    return (
      <div className="mt-2 overflow-hidden rounded-xl border border-white/12 bg-black">
        <video
          src={link.embedUrl}
          controls
          playsInline
          preload="metadata"
          className="max-h-64 w-full object-contain"
        />
      </div>
    );
  }

  // Rich inline website / social reference card + optional embedded preview frame
  return (
    <div className="mt-2 overflow-hidden rounded-xl border border-johelo-paper/12 bg-johelo-ink">
      {link.image && (
        <img
          src={link.image}
          alt={link.title || link.domain || "Referencia"}
          loading="lazy"
          className="max-h-40 w-full object-cover"
        />
      )}
      <div className="p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-johelo-orange">
          <Globe className="h-3 w-3 shrink-0" />
          <span className="truncate">{link.domain || link.url}</span>
        </div>
        {link.title && (
          <p className="mt-1 mb-0 line-clamp-2 text-xs font-bold text-johelo-paper">{link.title}</p>
        )}
        {link.description && (
          <p className="mt-1 mb-0 line-clamp-2 text-[11px] leading-relaxed text-johelo-paper/65">
            {link.description}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowIframe((v) => !v)}
            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full border border-johelo-paper/15 bg-johelo-paper/8 px-2.5 text-[11px] font-semibold text-johelo-paper hover:bg-johelo-paper/14"
          >
            {showIframe ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            {showIframe ? "Ocultar vista" : "Previsualizar aquí"}
          </button>
          <span className="truncate text-[10px] text-johelo-paper/45">{link.url}</span>
        </div>
      </div>

      {showIframe && (
        <div className="border-t border-white/10 bg-white">
          <iframe
            src={link.url}
            title={link.title || link.domain || "Vista previa"}
            sandbox="allow-scripts allow-same-origin allow-forms"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-64 w-full border-0"
          />
        </div>
      )}
    </div>
  );
}
