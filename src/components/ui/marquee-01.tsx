"use client";

import { useState } from "react";
import { ArrowUpRight, Star } from "lucide-react";
import { Marquee } from "@/components/ui/marquee-01-utils/marquee";
import { TransformBox } from "@/components/ui/brutalist-motifs";
import type { GoogleReviewItem, Lang, ReviewsPublicState } from "@/lib/types";

interface JoheloReviewsMarqueeProps {
  state?: ReviewsPublicState;
  lang: Lang;
  /** Used ONLY inside `/admin` preview drawer; never true on public homepage. */
  previewMode?: boolean;
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "JS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ReviewAvatar({ name, photo }: { name: string; photo: string }) {
  const [failed, setFailed] = useState(false);

  if (photo && !failed) {
    return (
      <img
        src={photo}
        alt={name}
        width={38}
        height={38}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-9 w-9 shrink-0 rounded-full border border-johelo-paper/15 object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="font-display grid h-9 w-9 shrink-0 place-items-center rounded-full border border-johelo-orange/35 bg-johelo-orange/15 text-xs font-extrabold text-johelo-orange"
    >
      {initialsFromName(name)}
    </span>
  );
}

function ReviewCard({ review, lang }: { review: GoogleReviewItem; lang: Lang }) {
  const [expanded, setExpanded] = useState(false);
  const stars = Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5)));
  const subLabel =
    review.relative_time?.trim() || (lang === "es" ? "Reseña verificada en Google" : "Verified Google review");

  return (
    <article
      onClick={() => setExpanded((v) => !v)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setExpanded((v) => !v);
        }
      }}
      aria-expanded={expanded}
      className="flex w-[285px] shrink-0 cursor-pointer flex-col justify-between gap-3.5 rounded-2xl border border-johelo-paper/12 bg-johelo-ink-soft/95 p-5 text-left transition-colors hover:border-johelo-orange/55 sm:w-[340px]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <ReviewAvatar name={review.author_name} photo={review.author_photo} />
          <div className="min-w-0">
            <p className="m-0 truncate text-[14px] font-bold tracking-[-0.01em] text-johelo-paper">
              {review.author_name}
            </p>
            <p className="font-mono-tech m-0 truncate text-[10.5px] text-johelo-paper/52">
              {subLabel}
            </p>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-0.5 text-johelo-gold"
          aria-label={`${stars} de 5 estrellas`}
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <Star
              key={idx}
              className={`h-3.5 w-3.5 ${
                idx < stars ? "fill-current text-johelo-gold" : "text-johelo-paper/20"
              }`}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      <p
        className={`m-0 text-[13.5px] leading-relaxed text-johelo-paper/82 ${
          expanded ? "" : "line-clamp-3"
        }`}
      >
        “{review.body}”
      </p>

      <div className="flex items-center justify-between border-t border-johelo-paper/8 pt-2.5 text-xs text-johelo-paper/50">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-johelo-green" aria-hidden="true" />
          Google
        </span>
        {review.body.length > 130 && (
          <span className="font-semibold text-johelo-orange/85">
            {expanded
              ? lang === "es"
                ? "Ver menos"
                : "Show less"
              : lang === "es"
                ? "Leer completo"
                : "Read more"}
          </span>
        )}
      </div>
    </article>
  );
}

/**
 * Dual-row opposing infinite marquee of verified Google Business reviews.
 * - Strictly renders NOTHING on the public homepage until >= `min_reviews` (default 10) real reviews exist.
 * - Server-shuffled via Fisher-Yates so visitors see a fresh random selection as reviews grow.
 */
export function JoheloReviewsMarquee({
  state,
  lang,
  previewMode = false,
}: JoheloReviewsMarqueeProps) {
  if (!state) return null;
  if (!previewMode && (!state.enabled || state.reviews.length < state.min_reviews)) {
    return null;
  }

  const list = state.reviews;
  if (!list.length) return null;

  const isEs = lang === "es";
  const mid = Math.ceil(list.length / 2);
  const firstRow = list.slice(0, mid);
  const secondRow = list.length > 1 ? list.slice(mid) : list;

  const ratingDisplay =
    state.average_rating > 0 ? state.average_rating.toFixed(1) : "5.0";
  const countDisplay = Math.max(state.total_count, list.length);

  return (
    <section
      id="resenas"
      aria-label={isEs ? "Reseñas reales de clientes en Google" : "Verified Google client reviews"}
      className={
        previewMode
          ? "w-full overflow-hidden rounded-2xl border border-johelo-paper/12 bg-johelo-ink py-8 text-johelo-paper"
          : "bg-workbench-dark w-full overflow-hidden border-t border-johelo-paper/10 py-16 text-johelo-paper sm:py-24"
      }
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h2
              className="font-display m-0 text-[clamp(1.55rem,3.6vw,2.75rem)] leading-[1.06] font-black tracking-[-0.03em] text-johelo-paper uppercase"
              style={{ overflowWrap: "break-word" }}
            >
              {isEs ? (
                <>
                  CLIENTES QUE YA{" "}
                  <TransformBox className="text-johelo-orange">INVIRTIERON BIEN.</TransformBox>
                </>
              ) : (
                <>
                  CLIENTS WHO{" "}
                  <TransformBox className="text-johelo-orange">INVESTED SMART.</TransformBox>
                </>
              )}
            </h2>
            <p className="mt-2.5 mb-0 text-[14px] text-johelo-paper/62">
              {isEs
                ? "Comentarios reales sincronizados desde nuestro Perfil de Negocio en Google."
                : "Verified client reviews synced directly from our Google Business Profile."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-2xl border border-johelo-paper/14 bg-johelo-ink-soft/95 px-4 py-2.5">
              <span className="font-display text-2xl leading-none font-black tabular-nums text-johelo-paper">
                {ratingDisplay}
              </span>
              <div className="flex flex-col">
                <div className="flex items-center gap-0.5 text-johelo-gold">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <span className="font-mono-tech mt-0.5 text-[10.5px] text-johelo-paper/62">
                  {countDisplay}{" "}
                  {isEs ? "reseñas reales" : "verified reviews"}
                </span>
              </div>
            </div>

            {state.review_url && !previewMode && (
              <a
                href={state.review_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-johelo-paper/20 px-4 text-xs font-bold whitespace-nowrap text-johelo-paper no-underline transition-colors hover:border-johelo-orange hover:text-johelo-orange"
              >
                <span>{isEs ? "Dejar reseña en Google" : "Review on Google"}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Dual opposing infinite marquee rows with warm-carbon fade edges */}
      <div className="relative mt-9 flex w-full flex-col gap-3 sm:mt-11">
        <Marquee pauseOnHover repeat={3} className="[--duration:42s]">
          {firstRow.map((review) => (
            <ReviewCard key={`r1-${review.id}`} review={review} lang={lang} />
          ))}
        </Marquee>

        <Marquee reverse pauseOnHover repeat={3} className="[--duration:46s]">
          {secondRow.map((review) => (
            <ReviewCard key={`r2-${review.id}`} review={review} lang={lang} />
          ))}
        </Marquee>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-johelo-ink to-transparent sm:w-28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-johelo-ink to-transparent sm:w-28"
        />
      </div>
    </section>
  );
}

export default JoheloReviewsMarquee;
