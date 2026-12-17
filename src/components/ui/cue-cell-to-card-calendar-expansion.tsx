"use client";

import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Video,
  X,
} from "lucide-react";
import { UI_COPY } from "@/lib/i18n";
import { formatISODate } from "@/lib/default-data";
import type { AvailabilityDay, Lang, MeetingMode, ServiceItem, SiteSettings } from "@/lib/types";

/**
 * JoheloBookingCalendar — Awwwards-grade sculpted obsidian calendar with:
 * - Strict privacy & security rule: NEVER exposes physical encounters/locations on the public grid.
 *   Only shows pure availability: emerald green dot = Available, warm amber dot = Few slots left.
 * - Pure GPU-composited FLIP cell-to-card expansion (`transform: translate3d + scale` only).
 * - GSAP wave stagger entrance on month change + 60fps pointer-tracked obsidian border sheen.
 * - Triggers ambient WebGL GLSL shader pulse on user interaction.
 */

export interface JoheloBookingCalendarProps {
  lang: Lang;
  settings: SiteSettings;
  availability: AvailabilityDay[];
  services: ServiceItem[];
  preselectedService?: string;
  preselectedPlan?: string;
  onInteract?: () => void;
}

const SCOPED_CSS = `
.jcal-surface {
  --mx: 50%;
  --my: 35%;
  position: relative;
  background: rgba(22, 18, 15, 0.86);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.jcal-surface::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(
    260px circle at var(--mx) var(--my),
    rgba(255, 106, 0, 0.16),
    rgba(245, 239, 228, 0.03) 45%,
    transparent 75%
  );
  opacity: 0;
  transition: opacity 0.3s ease;
}
.jcal-surface:hover::before {
  opacity: 1;
}
.jcal-cell {
  transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
              background-color 0.2s ease,
              border-color 0.2s ease;
}
.jcal-cell.is-open:hover {
  transform: translate3d(0, -2px, 0) scale(1.045);
  z-index: 5;
  border-color: rgba(255, 106, 0, 0.72);
  background-color: rgba(36, 30, 26, 0.96);
}
.jcal-cell.is-open:active {
  transform: scale(0.97);
}
.jcal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(14, 12, 10, 0.78);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.34s cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 70;
}
.jcal-overlay.active {
  opacity: 1;
  pointer-events: auto;
}
.jcal-card {
  position: fixed;
  background: #15120f;
  border: 1px solid rgba(245, 239, 228, 0.14);
  border-radius: 24px;
  overflow: hidden;
  z-index: 75;
  opacity: 0;
  pointer-events: none;
  transform-origin: center center;
  will-change: transform, opacity;
}
.jcal-card.active {
  opacity: 1;
  pointer-events: auto;
}
`;

export function JoheloBookingCalendar({
  lang,
  availability,
  services,
  preselectedService,
  preselectedPlan,
  onInteract,
}: JoheloBookingCalendarProps) {
  const t = UI_COPY[lang].booking;
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const todayIso = useMemo(() => formatISODate(today), [today]);

  const [monthOffset, setMonthOffset] = useState(0);
  const viewMonthDate = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() + monthOffset, 1),
    [today, monthOffset]
  );

  const availMap = useMemo(() => {
    const map = new Map<string, AvailabilityDay>();
    for (const day of availability) map.set(day.date, day);
    return map;
  }, [availability]);

  const [selectedDay, setSelectedDay] = useState<AvailabilityDay | null>(null);
  const [cardOpen, setCardOpen] = useState(false);

  const [selectedMode, setSelectedMode] = useState<MeetingMode>("video");
  const [selectedSlot, setSelectedSlot] = useState("09:30");
  const [serviceInterest, setServiceInterest] = useState(
    preselectedService || (lang === "es" ? "Páginas Web de Conversión" : "High-Converting Websites")
  );
  const [clientName, setClientName] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [budgetRange, setBudgetRange] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [chatRoomUrl, setChatRoomUrl] = useState<string | null>(null);
  const [clientCalendarUrl, setClientCalendarUrl] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedService) setServiceInterest(preselectedService);
  }, [preselectedService]);

  const surfaceRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const lastTransformRef = useRef<string>("translate3d(0,0,0) scale(0.92)");
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!cardOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cardOpen]);

  // GSAP staggered wave entrance whenever the viewed month changes (client-only dynamic import for Cloudflare Workers SSR)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let revert: (() => void) | undefined;

    import("gsap")
      .then(({ default: gsap }) => {
        if (cancelled || !gridRef.current) return;
        const ctx = gsap.context(() => {
          const cells = gsap.utils.toArray<HTMLElement>(".jcal-cell", gridRef.current);
          if (!cells.length) return;
          gsap.fromTo(
            cells,
            { opacity: 0.35, y: 6, scale: 0.96 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.34,
              ease: "power3.out",
              stagger: { each: 0.008, from: "start", grid: "auto" },
              clearProps: "transform,opacity",
            }
          );
        }, gridRef);
        revert = () => ctx.revert();
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      revert?.();
    };
  }, [monthOffset]);

  const handleSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = surfaceRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  const monthCells = useMemo(() => {
    const year = viewMonthDate.getFullYear();
    const month = viewMonthDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, i) => {
      if (i < startOffset || i >= startOffset + daysInMonth) {
        return { empty: true as const, key: `e-${year}-${month}-${i}` };
      }
      const dayNum = i - startOffset + 1;
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      const isPast = iso < todayIso;
      const isToday = iso === todayIso;
      const info = !isPast ? availMap.get(iso) : undefined;
      const selectable = Boolean(info && info.status !== "booked");
      return {
        empty: false as const,
        key: iso,
        dayNum,
        iso,
        isPast,
        isToday,
        info,
        selectable,
      };
    });
  }, [viewMonthDate, todayIso, availMap]);

  // True GPU FLIP expansion: positions statically at final center, inverts with translate3d + scale, then plays to identity!
  const openCardFromCell = (cellEl: HTMLButtonElement, day: AvailabilityDay) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    onInteract?.();

    const card = cardRef.current;
    if (!card) return;

    const slots = day.slots
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const modes = day.modes
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    setSelectedDay(day);
    setSelectedSlot(slots[0] || "10:00");
    setSelectedMode(modes.includes("video") ? "video" : "in_person");
    setErrorMsg("");
    setChatRoomUrl(null);
    setClientCalendarUrl(null);

    const rect = cellEl.getBoundingClientRect();
    const finalW = Math.min(448, window.innerWidth - 24);
    const finalH = Math.min(600, window.innerHeight - 28);
    const finalTop = Math.max(14, (window.innerHeight - finalH) / 2);
    const finalLeft = Math.max(12, (window.innerWidth - finalW) / 2);

    const cellCenterX = rect.left + rect.width / 2;
    const cellCenterY = rect.top + rect.height / 2;
    const finalCenterX = finalLeft + finalW / 2;
    const finalCenterY = finalTop + finalH / 2;

    const dx = cellCenterX - finalCenterX;
    const dy = cellCenterY - finalCenterY;
    const sx = Math.max(0.14, rect.width / finalW);
    const sy = Math.max(0.12, rect.height / finalH);
    const invertTransform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    lastTransformRef.current = invertTransform;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    card.style.transition = "none";
    card.style.top = `${finalTop}px`;
    card.style.left = `${finalLeft}px`;
    card.style.width = `${finalW}px`;
    card.style.height = `${finalH}px`;
    card.style.transform = reduced ? "translate3d(0,0,0) scale(1)" : invertTransform;
    card.style.opacity = "0";

    setCardOpen(true);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!cardRef.current) return;
        cardRef.current.style.transition = reduced
          ? "opacity 0.15s ease"
          : "transform 0.52s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s ease";
        cardRef.current.style.transform = "translate3d(0, 0, 0) scale(1, 1)";
        cardRef.current.style.opacity = "1";
      });
    });
  };

  const closeCard = () => {
    setCardOpen(false);
    const card = cardRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (card) {
      card.style.transition = reduced
        ? "opacity 0.15s ease"
        : "transform 0.36s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.26s ease";
      card.style.transform = reduced ? "translate3d(0,0,0) scale(1)" : lastTransformRef.current;
      card.style.opacity = "0";
    }
    closeTimerRef.current = setTimeout(() => {
      setSelectedDay(null);
    }, 340);
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedDay) return;
    if (!clientName.trim() || !clientContact.trim()) {
      setErrorMsg(
        lang === "es"
          ? "Escribe tu nombre y tu WhatsApp o correo para confirmar."
          : "Enter your name and WhatsApp or email to confirm."
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: clientName.trim(),
          client_contact: clientContact.trim(),
          service_interest: serviceInterest,
          plan_name: preselectedPlan || "",
          meeting_mode: selectedMode,
          requested_date: selectedDay.date,
          requested_slot: selectedSlot,
          budget_range: budgetRange,
          notes: notes.trim(),
          lang,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        chatUrl?: string;
        calendarUrl?: string | null;
      };
      if (!res.ok || !json.chatUrl) {
        setErrorMsg(json.error || "Error al guardar tu solicitud.");
        setSubmitting(false);
        return;
      }

      onInteract?.();
      setChatRoomUrl(json.chatUrl);
      setClientCalendarUrl(json.calendarUrl || null);
      setSubmitting(false);
    } catch {
      setErrorMsg(
        lang === "es"
          ? "Error de conexión al registrar tu solicitud. Intenta de nuevo."
          : "Connection error saving your request. Please try again."
      );
      setSubmitting(false);
    }
  };

  const activeSlots = selectedDay
    ? selectedDay.slots
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const activeModes = selectedDay
    ? selectedDay.modes
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : ["in_person", "video"];

  const monthTitle = `${t.months[viewMonthDate.getMonth()]} ${viewMonthDate.getFullYear()}`;

  return (
    <div className="w-full">
      <style>{SCOPED_CSS}</style>

      <div
        ref={surfaceRef}
        onPointerMove={handleSurfacePointerMove}
        className="jcal-surface rounded-[28px] border border-johelo-paper/12 p-4 sm:p-6"
      >
        {/* Month navigation header */}
        <div className="relative z-10 mb-5 flex items-center justify-between gap-2">
          <div>
            <h2 className="m-0 text-xl font-semibold tracking-[-0.02em] text-johelo-paper sm:text-2xl">
              {monthTitle}
            </h2>
            <p className="mt-0.5 mb-0 text-[13px] text-johelo-paper/58">
              {lang === "es"
                ? "Elige una fecha disponible para coordinar nuestra reunión."
                : "Select an available date to coordinate our meeting."}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMonthOffset((m) => Math.max(0, m - 1));
                onInteract?.();
              }}
              disabled={monthOffset === 0}
              aria-label={t.prevMonth}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-johelo-paper/14 bg-johelo-paper/5 text-johelo-paper transition-colors hover:border-johelo-orange/60 hover:bg-johelo-paper/10"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMonthOffset((m) => Math.min(2, m + 1));
                onInteract?.();
              }}
              disabled={monthOffset >= 2}
              aria-label={t.nextMonth}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-johelo-paper/14 bg-johelo-paper/5 text-johelo-paper transition-colors hover:border-johelo-orange/60 hover:bg-johelo-paper/10"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Weekday headers — clean sentence case, zero noisy tracking */}
        <div className="relative z-10 mb-2 grid grid-cols-7 gap-1.5 sm:gap-2">
          {t.weekdays.map((wd) => (
            <div
              key={wd}
              className="flex h-8 items-center justify-center text-xs font-medium text-johelo-paper/50"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar 7-column grid — ONLY green (open) & amber (few slots), zero encounter pins for privacy */}
        <div ref={gridRef} className="relative z-10 grid grid-cols-7 gap-1.5 sm:gap-2">
          {monthCells.map((cell) => {
            if (cell.empty) {
              return <div key={cell.key} className="aspect-square rounded-2xl" aria-hidden="true" />;
            }

            const status = cell.info?.status;

            return (
              <button
                key={cell.key}
                type="button"
                disabled={!cell.selectable}
                onClick={
                  cell.selectable && cell.info
                    ? (e) => openCardFromCell(e.currentTarget, cell.info!)
                    : undefined
                }
                className={`jcal-cell relative flex aspect-square min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl border p-1 text-center ${
                  cell.selectable
                    ? "is-open cursor-pointer border-johelo-paper/10 bg-johelo-ink-soft/90 text-johelo-paper"
                    : "cursor-default border-transparent bg-johelo-ink/50 text-johelo-paper/24"
                } ${cell.isToday ? "ring-1 ring-johelo-orange" : ""}`}
                aria-label={
                  cell.selectable
                    ? `${cell.iso} (${status === "limited" ? t.legendLimited : t.legendOpen})`
                    : cell.iso
                }
              >
                <span
                  className={`text-sm font-semibold tabular-nums sm:text-[15px] ${
                    cell.isToday ? "text-johelo-orange" : ""
                  }`}
                >
                  {cell.dayNum}
                </span>

                {/* Pure availability dot only: green = available, amber = few slots left */}
                {cell.selectable ? (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      status === "limited" ? "bg-johelo-gold" : "bg-johelo-green"
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <span className="h-1.5 w-1.5" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Minimal 2-state availability legend (NO encounter/location indicator!) */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-johelo-paper/10 pt-3.5 text-xs text-johelo-paper/62">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-johelo-green" aria-hidden="true" />
              {t.legendOpen}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-johelo-gold" aria-hidden="true" />
              {t.legendLimited}
            </span>
          </div>
          <span className="text-johelo-paper/48">
            {lang === "es" ? "Toca una fecha para ver horarios" : "Tap any open date for slots"}
          </span>
        </div>
      </div>

      {/* GPU FLIP Expanded Booking Dialog */}
      <div
        className={`jcal-overlay ${cardOpen ? "active" : ""}`}
        onClick={closeCard}
        aria-hidden={!cardOpen}
      />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label={selectedDay ? `${t.heading} ${selectedDay.date}` : t.heading}
        className={`jcal-card ${cardOpen ? "active" : ""}`}
      >
        {selectedDay && (
          <div className="flex h-full flex-col overflow-y-auto p-5 text-johelo-paper">
            <div className="flex items-start justify-between gap-3 border-b border-johelo-paper/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-johelo-orange/18 text-johelo-orange">
                  <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="m-0 text-sm font-bold text-johelo-paper">{selectedDay.date}</p>
                  <p className="m-0 text-xs text-johelo-paper/62">
                    {selectedDay.status === "limited"
                      ? lang === "es"
                        ? "Pocos horarios disponibles para hoy"
                        : "Limited time slots remaining"
                      : lang === "es"
                      ? "Horarios disponibles para reunirnos"
                      : "Open slots to meet"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCard}
                aria-label={lang === "es" ? "Cerrar" : "Close"}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-johelo-paper/8 text-johelo-paper/75 transition-colors hover:bg-johelo-paper/16 hover:text-johelo-paper"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {chatRoomUrl ? (
              <div className="my-auto flex flex-col items-center gap-3 py-6 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-johelo-green/20 text-johelo-green">
                  <MessageCircle className="h-6 w-6" aria-hidden="true" />
                </span>
                <h4 className="m-0 text-lg font-bold text-johelo-paper">{t.successTitle}</h4>
                <p className="m-0 max-w-xs text-sm leading-relaxed text-johelo-paper/75">
                  {lang === "es"
                    ? "Abrimos tu chat privado conmigo para coordinar detalles y compartir enlaces o referencias de tu proyecto."
                    : "Your private project chat is ready to finalize details and share reference links directly with me."}
                </p>
                <a
                  href={chatRoomUrl}
                  className="mt-2 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-johelo-orange px-6 py-3 text-sm font-bold text-johelo-ink no-underline"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {lang === "es" ? "Entrar a mi chat privado" : "Open my private chat"}
                </a>
                {clientCalendarUrl && (
                  <a
                    href={clientCalendarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-johelo-paper/18 bg-johelo-paper/6 px-5 py-2 text-xs font-semibold text-johelo-paper no-underline transition-colors hover:border-johelo-orange hover:text-johelo-orange"
                  >
                    <CalendarCheck className="h-4 w-4 text-johelo-orange" aria-hidden="true" />
                    {lang === "es" ? "Agregar a mi Google Calendar" : "Add to my Google Calendar"}
                  </a>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-3.5 flex flex-1 flex-col gap-3">
                {/* Meeting preference (chosen privately inside form, never advertised publicly on calendar) */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-johelo-paper/70">
                    {t.selectMode}
                  </label>
                  <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                    {activeModes.includes("video") && (
                      <button
                        type="button"
                        onClick={() => setSelectedMode("video")}
                        className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                          selectedMode === "video"
                            ? "border-johelo-orange bg-johelo-orange/20 text-johelo-paper"
                            : "border-johelo-paper/12 bg-johelo-paper/5 text-johelo-paper/70 hover:bg-johelo-paper/10"
                        }`}
                      >
                        <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.videoCall}</span>
                      </button>
                    )}
                    {activeModes.includes("in_person") && (
                      <button
                        type="button"
                        onClick={() => setSelectedMode("in_person")}
                        className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                          selectedMode === "in_person"
                            ? "border-johelo-orange bg-johelo-orange/20 text-johelo-paper"
                            : "border-johelo-paper/12 bg-johelo-paper/5 text-johelo-paper/70 hover:bg-johelo-paper/10"
                        }`}
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === "es" ? "Reunión presencial" : "In person"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Time slots */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-medium text-johelo-paper/70">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {t.selectSlot} (COT)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`min-h-[36px] cursor-pointer rounded-lg border px-3 text-xs font-bold tabular-nums transition-colors ${
                          selectedSlot === slot
                            ? "border-johelo-orange bg-johelo-orange text-johelo-ink"
                            : "border-johelo-paper/14 bg-johelo-paper/5 text-johelo-paper/80 hover:bg-johelo-paper/10"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Service select */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-johelo-paper/70">
                    {t.selectService}
                  </label>
                  <select
                    value={serviceInterest}
                    onChange={(e) => setServiceInterest(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-johelo-paper/14 bg-johelo-ink-soft px-3 py-2 text-[16px] leading-normal font-medium text-johelo-paper sm:min-h-[40px] sm:text-xs"
                  >
                    {services.map((s) => {
                      const label = lang === "es" ? s.title_es : s.title_en;
                      return (
                        <option key={s.id} value={label}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Client Name + Contact */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder={t.namePlaceholder}
                    className="h-11 rounded-xl border border-johelo-paper/14 bg-johelo-ink-soft px-3 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 sm:h-10 sm:text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={clientContact}
                    onChange={(e) => setClientContact(e.target.value)}
                    placeholder={t.contactPlaceholder}
                    className="h-11 rounded-xl border border-johelo-paper/14 bg-johelo-ink-soft px-3 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 sm:h-10 sm:text-xs"
                  />
                </div>

                {/* Budget + Notes */}
                <div className="grid grid-cols-1 gap-2">
                  <select
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-johelo-paper/14 bg-johelo-ink-soft px-3 py-2 text-[16px] leading-normal text-johelo-paper sm:min-h-[40px] sm:text-xs"
                  >
                    <option value="">{t.budgetLabel}</option>
                    {t.budgets.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.notesPlaceholder}
                    className="w-full resize-none rounded-xl border border-johelo-paper/14 bg-johelo-ink-soft px-3 py-2 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 sm:text-xs"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-johelo-paper/65">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-johelo-orange"
                  />
                  <span>
                    {lang === "es" ? (
                      <>
                        Autorizo el uso de mis datos solo para coordinar mi proyecto (
                        <a
                          href="/privacidad"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-johelo-orange underline"
                        >
                          Política de Privacidad
                        </a>
                        ).
                      </>
                    ) : (
                      <>
                        I agree to process my contact details solely to coordinate my project (
                        <a
                          href="/privacidad"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-johelo-orange underline"
                        >
                          Privacy Policy
                        </a>
                        ).
                      </>
                    )}
                  </span>
                </label>

                {errorMsg && <p className="m-0 text-xs font-medium text-johelo-orange">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-auto inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-johelo-orange px-5 py-2.5 text-sm font-bold text-johelo-ink transition-opacity hover:opacity-95"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {submitting
                    ? t.submitting
                    : lang === "es"
                    ? "Confirmar reunión y abrir chat"
                    : "Confirm meeting & open chat"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default JoheloBookingCalendar;
