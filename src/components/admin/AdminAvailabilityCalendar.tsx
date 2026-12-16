"use client";

import * as React from "react";
import { useMemo, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MessageSquareText,
  Save,
  Video,
  MapPin,
} from "lucide-react";
import type { AvailabilityDay, AvailabilityStatus, BookingItem } from "@/lib/types";

interface AdminAvailabilityCalendarProps {
  availability: AvailabilityDay[];
  bookings: BookingItem[];
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  availDraft: AvailabilityDay;
  onChangeDraft: (next: AvailabilityDay) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void | Promise<void>;
  onOpenBookingChat: (bookingId: string) => void;
}

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function parseIsoParts(iso: string): { y: number; m: number; d: number } {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) };
  }
  const now = new Date();
  return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
}

export function AdminAvailabilityCalendar({
  availability,
  bookings,
  selectedDate,
  onSelectDate,
  availDraft,
  onChangeDraft,
  onSubmit,
  onOpenBookingChat,
}: AdminAvailabilityCalendarProps) {
  const today = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const initialParts = parseIsoParts(selectedDate || today);
  const [viewYear, setViewYear] = useState(initialParts.y);
  const [viewMonth, setViewMonth] = useState(initialParts.m);

  const availMap = useMemo(() => {
    const map = new Map<string, AvailabilityDay>();
    for (const day of availability) map.set(day.date, day);
    return map;
  }, [availability]);

  // Group non-archived bookings by date (`YYYY-MM-DD`)
  const bookingsByDate = useMemo(() => {
    const map = new Map<string, BookingItem[]>();
    for (const b of bookings) {
      if (b.status === "archived") continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.requested_date)) continue;
      const list = map.get(b.requested_date) ?? [];
      list.push(b);
      map.set(b.requested_date, list);
    }
    return map;
  }, [bookings]);

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first offset: JS getDay() is 0=Sun..6=Sat -> 0=Mon..6=Sun
    const offset = (first.getDay() + 6) % 7;
    const total = Math.ceil((offset + daysInMonth) / 7) * 7;
    return Array.from({ length: total }, (_, idx) => {
      const dayNum = idx - offset + 1;
      if (dayNum < 1 || dayNum > daysInMonth) return null;
      const iso = toIsoDate(viewYear, viewMonth, dayNum);
      const dayOfWeek = new Date(viewYear, viewMonth, dayNum).getDay();
      const record = availMap.get(iso);
      const status: AvailabilityStatus =
        record?.status ?? (dayOfWeek === 0 ? "booked" : "open");
      const dayBookings = bookingsByDate.get(iso) ?? [];
      return {
        iso,
        dayNum,
        status,
        bookings: dayBookings,
        isToday: iso === today,
        isPast: iso < today,
      };
    });
  }, [viewYear, viewMonth, availMap, bookingsByDate, today]);

  const selectedDayBookings = bookingsByDate.get(selectedDate) ?? [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const p = parseIsoParts(today);
    setViewYear(p.y);
    setViewMonth(p.m);
    onSelectDate(today);
  };

  const handleDateInputChange = (val: string) => {
    onSelectDate(val);
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const p = parseIsoParts(val);
      setViewYear(p.y);
      setViewMonth(p.m);
    }
  };

  const statusOptions: { id: AvailabilityStatus; label: string; dot: string }[] = [
    { id: "open", label: "Disponible", dot: "bg-johelo-green" },
    { id: "limited", label: "Pocos cupos", dot: "bg-johelo-gold" },
    { id: "booked", label: "Cerrado", dot: "bg-[var(--cb-down)]" },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.9fr)]">
      {/* LEFT: INTERACTIVE MONTHLY VISUAL CALENDAR */}
      <div className="cb-pane space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="m-0 text-base font-bold">
              {MONTHS[viewMonth]} {viewYear}
            </h3>
            <p className="cb-muted m-0 mt-0.5 text-xs">
              Toca cualquier día para editar su disponibilidad o ver las citas agendadas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Mes anterior"
              className="cb-btn cb-btn-sm h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={goToday} className="cb-btn cb-btn-sm h-8 px-3 text-xs">
              Hoy
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Mes siguiente"
              className="cb-btn cb-btn-sm h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <a
              href="https://calendar.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="cb-btn cb-btn-ghost cb-btn-sm h-8 px-2.5 text-xs no-underline"
            >
              <span>Google Calendar</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Weekday header */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="cb-faint py-1 font-mono text-[11px] font-bold uppercase">
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar cells */}
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-14 rounded-2xl opacity-0 sm:h-16" />;
            }
            const isSelected = cell.iso === selectedDate;
            const dotClass =
              cell.status === "open"
                ? "bg-johelo-green"
                : cell.status === "limited"
                  ? "bg-johelo-gold"
                  : "bg-[var(--cb-line-2)]";

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => onSelectDate(cell.iso)}
                className={`relative flex h-14 cursor-pointer flex-col items-center justify-between rounded-2xl border p-2 text-left transition-all sm:h-16 ${
                  isSelected
                    ? "border-johelo-orange bg-[var(--cb-primary-soft)] shadow-sm"
                    : cell.isToday
                      ? "border-[var(--cb-text)]/40 bg-[var(--cb-surface-2)]"
                      : "border-[var(--cb-line)] bg-[var(--cb-surface-1)] hover:border-[var(--cb-line-2)] hover:bg-[var(--cb-surface-2)]"
                } ${cell.isPast && !isSelected ? "opacity-50" : ""}`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span
                    className={`text-xs font-bold tabular-nums sm:text-[13px] ${
                      isSelected ? "text-[var(--cb-primary-ink)]" : ""
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {cell.bookings.length > 0 && (
                    <span
                      title={`${cell.bookings.length} cita(s)`}
                      className="grid h-4 min-w-[16px] place-items-center rounded-full bg-johelo-orange px-1 font-mono text-[10px] font-extrabold text-johelo-ink"
                    >
                      {cell.bookings.length}
                    </span>
                  )}
                </div>

                <div className="flex w-full items-center justify-between">
                  <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
                  {cell.isToday && (
                    <span className="cb-faint font-mono text-[9px] font-bold uppercase">Hoy</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Visual legend */}
        <div className="cb-muted flex flex-wrap items-center gap-4 border-t border-[var(--cb-line)] pt-3 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-johelo-green" /> Disponible
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-johelo-gold" /> Pocos cupos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--cb-line-2)]" /> Cerrado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-johelo-orange font-mono text-[9px] font-black text-johelo-ink">
              1
            </span>{" "}
            Cita agendada (solo visible para ti)
          </span>
        </div>
      </div>

      {/* RIGHT: DAY AVAILABILITY EDITOR + SCHEDULED MEETINGS FOR SELECTED DAY */}
      <div className="space-y-4">
        <form onSubmit={onSubmit} className="cb-pane space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-[var(--cb-primary)]" />
            <h3 className="m-0 text-sm font-bold">Editar día seleccionado</h3>
          </div>
          <p className="cb-muted m-0 text-xs">
            El público solo ve punto verde o amarillo. Nunca se muestran tus citas ni ubicaciones por
            seguridad.
          </p>

          <label className="grid gap-1">
            <span className="cb-muted text-xs font-semibold">Fecha</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateInputChange(e.target.value)}
              className="cb-input"
            />
          </label>

          <div className="grid gap-1.5">
            <span className="cb-muted text-xs font-semibold">Estado del día</span>
            <div className="grid grid-cols-3 gap-2">
              {statusOptions.map((opt) => {
                const active = availDraft.status === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDraft({ ...availDraft, status: opt.id })}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-bold transition-all ${
                      active
                        ? "border-johelo-orange bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]"
                        : "border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)] hover:bg-[var(--cb-surface-2)]"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${opt.dot}`} aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="grid gap-1">
              <span className="cb-muted text-xs font-semibold">Modalidad</span>
              <select
                value={availDraft.modes}
                onChange={(e) => onChangeDraft({ ...availDraft, modes: e.target.value })}
                className="cb-input"
              >
                <option value="in_person,video">Videollamada y Presencial</option>
                <option value="video">Solo Videollamada</option>
                <option value="in_person">Solo Presencial</option>
              </select>
            </label>
            <label className="grid gap-1">
              <span className="cb-muted text-xs font-semibold">Horarios (coma)</span>
              <input
                value={availDraft.slots}
                onChange={(e) => onChangeDraft({ ...availDraft, slots: e.target.value })}
                placeholder="09:30,11:30,15:00,17:00"
                className="cb-input"
              />
            </label>
          </div>

          <button type="submit" className="cb-btn cb-btn-ink w-full justify-center">
            <Save className="h-3.5 w-3.5" />
            Guardar disponibilidad del {selectedDate}
          </button>
        </form>

        {/* Scheduled bookings for selected day */}
        <div className="cb-pane space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="m-0 text-xs font-bold uppercase tracking-wide">
              Citas del {selectedDate}
            </h4>
            <span className="cb-faint font-mono text-[11px]">
              {selectedDayBookings.length} agendada(s)
            </span>
          </div>

          {selectedDayBookings.length === 0 ? (
            <p className="cb-muted m-0 text-xs">
              No tienes reuniones registradas para esta fecha.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedDayBookings.map((b) => (
                <div
                  key={b.id}
                  className="cb-well flex items-center justify-between gap-3 rounded-xl p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate font-bold">{b.client_name}</p>
                    <p className="cb-muted m-0 mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="h-3 w-3" /> {b.requested_slot}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {b.meeting_mode === "in_person" ? (
                          <>
                            <MapPin className="h-3 w-3" /> Presencial
                          </>
                        ) : (
                          <>
                            <Video className="h-3 w-3" /> Videollamada
                          </>
                        )}
                      </span>
                    </p>
                    <p className="cb-faint m-0 mt-0.5 truncate text-[11px]">
                      {b.plan_name || b.service_interest}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBookingChat(b.id)}
                    className="cb-btn cb-btn-sm shrink-0"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Chat
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
