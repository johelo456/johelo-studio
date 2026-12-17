"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Filter,
  Grid3x3,
  List,
  MapPin,
  MessageSquareText,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  Video,
  X,
} from "lucide-react";
import type {
  AvailabilityDay,
  AvailabilityStatus,
  BookingItem,
  BookingStatus,
  StudioEventItem,
} from "@/lib/types";

export interface CalendarEvent {
  id: string;
  kind: "booking" | "studio";
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  color: string;
  category: string;
  tags: string[];
  booking?: BookingItem;
  studioEvent?: StudioEventItem;
}

export interface JoheloEventManagerProps {
  availability: AvailabilityDay[];
  bookings: BookingItem[];
  studioEvents: StudioEventItem[];
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  availDraft: AvailabilityDay;
  onChangeAvailDraft: (next: AvailabilityDay) => void;
  onSaveAvailability: (e: React.SyntheticEvent<HTMLFormElement>) => void | Promise<void>;
  onOpenBookingChat: (bookingId: string) => void;
  onBookingReschedule: (bookingId: string, dateIso: string, slotHHMM: string) => Promise<void>;
  onBookingStatusChange: (bookingId: string, status: BookingStatus) => Promise<void>;
  onStudioEventSave: (payload: {
    id?: string;
    title: string;
    description: string;
    start_iso: string;
    end_iso: string;
    color: string;
    category: string;
    tags: string[];
  }) => Promise<void>;
  onStudioEventDelete: (id: string) => Promise<void>;
}

const EVENT_COLORS = [
  { name: "Naranja", value: "orange", bg: "bg-[#ff6a00]", text: "text-[#0e0c0a]", dot: "bg-[#ff6a00]" },
  { name: "Verde", value: "green", bg: "bg-[#19c37d]", text: "text-[#0e0c0a]", dot: "bg-[#19c37d]" },
  { name: "Azul", value: "blue", bg: "bg-[#2563eb]", text: "text-white", dot: "bg-[#2563eb]" },
  { name: "Morado", value: "purple", bg: "bg-[#7c3aed]", text: "text-white", dot: "bg-[#7c3aed]" },
  { name: "Dorado", value: "gold", bg: "bg-[#eab308]", text: "text-[#0e0c0a]", dot: "bg-[#eab308]" },
  { name: "Rojo", value: "red", bg: "bg-[#dc2626]", text: "text-white", dot: "bg-[#dc2626]" },
] as const;

const STUDIO_CATEGORIES = [
  "Cita presencial",
  "Videollamada",
  "Producción",
  "Entrega",
  "Recordatorio",
  "Personal",
];

const AVAILABLE_TAGS = ["Cliente", "Urgente", "Video/Reel", "Web", "Marca", "Personal"];

const WEEKDAYS_FULL = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS_ES = [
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

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toLocalDatetimeInput(d: Date): string {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function toHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function parseBookingDates(dateStr: string, slotStr: string): { start: Date; end: Date } | null {
  const dm = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dm) return null;
  const sm = slotStr.match(/(\d{1,2}):(\d{2})/);
  const h = sm ? Number(sm[1]) : 10;
  const min = sm ? Number(sm[2]) : 0;
  const start = new Date(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]), h, min, 0, 0);
  const end = new Date(start.getTime() + 45 * 60000);
  return { start, end };
}

function formatTimeRange(start: Date, end: Date): string {
  return `${toHHMM(start)} – ${toHHMM(end)}`;
}

function getDurationLabel(start: Date, end: Date): string {
  const diff = Math.max(0, end.getTime() - start.getTime());
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function getColorMeta(colorValue: string) {
  return EVENT_COLORS.find((c) => c.value === colorValue) || EVENT_COLORS[0];
}

/**
 * Johelo Studio EventManager Calendar (adapted to Corbel Glass Admin):
 * - 4 full views: Mes · Semana · Día · Lista
 * - Merges live client bookings + persistent D1 studio events + public day availability dots
 * - Drag-and-drop rescheduling (updates D1 immediately)
 * - Search + Category & Color filters + Hover preview cards + Day Availability modal
 */
export function JoheloEventManager({
  availability,
  bookings,
  studioEvents,
  selectedDate,
  onSelectDate,
  availDraft,
  onChangeAvailDraft,
  onSaveAvailability,
  onOpenBookingChat,
  onBookingReschedule,
  onBookingStatusChange,
  onStudioEventSave,
  onStudioEventDelete,
}: JoheloEventManagerProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [view, setView] = useState<"month" | "week" | "day" | "list">("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const [draggedEvent, setDraggedEvent] = useState<CalendarEvent | null>(null);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [availDialogOpen, setAvailDialogOpen] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);

  // Form state for creating/editing a studio event or rescheduling a booking
  const [evTitle, setEvTitle] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [evStart, setEvStart] = useState("");
  const [evEnd, setEvEnd] = useState("");
  const [evColor, setEvColor] = useState("orange");
  const [evCategory, setEvCategory] = useState("Producción");
  const [evTags, setEvTags] = useState<string[]>([]);
  const [bkStatusDraft, setBkStatusDraft] = useState<BookingStatus>("new");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEventDialogOpen(false);
        setAvailDialogOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const availMap = useMemo(() => {
    const map = new Map<string, AvailabilityDay>();
    for (const d of availability) map.set(d.date, d);
    return map;
  }, [availability]);

  // Merge real client bookings + persistent personal studio events into unified CalendarEvent[]
  const allEvents = useMemo<CalendarEvent[]>(() => {
    const out: CalendarEvent[] = [];

    for (const b of bookings) {
      if (b.status === "archived") continue;
      const dates = parseBookingDates(b.requested_date, b.requested_slot);
      if (!dates) continue;

      const color =
        b.payment_confirmed === 1
          ? "green"
          : b.meeting_mode === "in_person"
            ? "orange"
            : "blue";
      const category = b.meeting_mode === "in_person" ? "Cita presencial" : "Videollamada";
      const tags = ["Cliente"];
      if (b.payment_confirmed === 1) tags.push("Pagado");
      else if (b.status === "new") tags.push("Urgente");

      out.push({
        id: b.id,
        kind: "booking",
        title: `${b.client_name} · ${b.plan_name || b.service_interest}`,
        description: b.notes || `${b.service_interest} (${b.client_contact})`,
        startTime: dates.start,
        endTime: dates.end,
        color,
        category,
        tags,
        booking: b,
      });
    }

    for (const se of studioEvents) {
      const start = new Date(se.start_iso);
      const end = new Date(se.end_iso);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
      out.push({
        id: se.id,
        kind: "studio",
        title: se.title,
        description: se.description,
        startTime: start,
        endTime: end,
        color: se.color || "purple",
        category: se.category || "Producción",
        tags: se.tags || [],
        studioEvent: se,
      });
    }

    return out;
  }, [bookings, studioEvents]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEvents.filter((ev) => {
      if (q) {
        const hit =
          ev.title.toLowerCase().includes(q) ||
          (ev.description || "").toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          ev.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (selectedColors.length > 0 && !selectedColors.includes(ev.color)) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(ev.category)) return false;
      if (selectedTags.length > 0 && !ev.tags.some((t) => selectedTags.includes(t))) return false;
      return true;
    });
  }, [allEvents, searchQuery, selectedColors, selectedCategories, selectedTags]);

  const hasActiveFilters =
    selectedColors.length > 0 || selectedCategories.length > 0 || selectedTags.length > 0 || Boolean(searchQuery);

  const clearFilters = () => {
    setSelectedColors([]);
    setSelectedCategories([]);
    setSelectedTags([]);
    setSearchQuery("");
  };

  const navigateDate = useCallback(
    (direction: "prev" | "next") => {
      setCurrentDate((prev) => {
        const next = new Date(prev);
        if (view === "month") next.setMonth(prev.getMonth() + (direction === "next" ? 1 : -1));
        else if (view === "week") next.setDate(prev.getDate() + (direction === "next" ? 7 : -7));
        else next.setDate(prev.getDate() + (direction === "next" ? 1 : -1));
        return next;
      });
    },
    [view]
  );

  const openCreateEventModal = (baseDate?: Date, hour?: number) => {
    const start = baseDate ? new Date(baseDate) : new Date();
    start.setHours(hour !== undefined ? hour : 10, 0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60000);

    setActiveEvent(null);
    setIsCreating(true);
    setEvTitle("");
    setEvDesc("");
    setEvStart(toLocalDatetimeInput(start));
    setEvEnd(toLocalDatetimeInput(end));
    setEvColor("orange");
    setEvCategory("Producción");
    setEvTags([]);
    setEventDialogOpen(true);
  };

  const openInspectEventModal = (ev: CalendarEvent) => {
    setActiveEvent(ev);
    setIsCreating(false);
    setEvTitle(ev.title);
    setEvDesc(ev.description || "");
    setEvStart(toLocalDatetimeInput(ev.startTime));
    setEvEnd(toLocalDatetimeInput(ev.endTime));
    setEvColor(ev.color);
    setEvCategory(ev.category);
    setEvTags(ev.tags);
    if (ev.booking) setBkStatusDraft(ev.booking.status);
    setEventDialogOpen(true);
  };

  const openDayAvailabilityModal = (day: Date) => {
    const iso = toIsoDate(day);
    onSelectDate(iso);
    setAvailDialogOpen(true);
  };

  const handleDropEvent = async (targetDate: Date, targetHour?: number) => {
    if (!draggedEvent) return;
    const ev = draggedEvent;
    setDraggedEvent(null);

    const newStart = new Date(targetDate);
    if (targetHour !== undefined) {
      newStart.setHours(targetHour, 0, 0, 0);
    } else {
      newStart.setHours(ev.startTime.getHours(), ev.startTime.getMinutes(), 0, 0);
    }
    const dur = Math.max(30 * 60000, ev.endTime.getTime() - ev.startTime.getTime());
    const newEnd = new Date(newStart.getTime() + dur);

    if (ev.kind === "booking" && ev.booking) {
      await onBookingReschedule(ev.booking.id, toIsoDate(newStart), toHHMM(newStart));
    } else if (ev.kind === "studio") {
      await onStudioEventSave({
        id: ev.id,
        title: ev.title,
        description: ev.description || "",
        start_iso: newStart.toISOString(),
        end_iso: newEnd.toISOString(),
        color: ev.color,
        category: ev.category,
        tags: ev.tags,
      });
    }
  };

  const handleSaveModal = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingEvent(true);
    try {
      if (activeEvent?.kind === "booking" && activeEvent.booking) {
        const nextStart = new Date(evStart);
        if (!Number.isNaN(nextStart.getTime())) {
          await onBookingReschedule(
            activeEvent.booking.id,
            toIsoDate(nextStart),
            toHHMM(nextStart)
          );
        }
        if (bkStatusDraft !== activeEvent.booking.status) {
          await onBookingStatusChange(activeEvent.booking.id, bkStatusDraft);
        }
        setEventDialogOpen(false);
        return;
      }

      if (!evTitle.trim() || !evStart || !evEnd) return;
      const startDate = new Date(evStart);
      let endDate = new Date(evEnd);
      if (Number.isNaN(startDate.getTime())) return;
      if (Number.isNaN(endDate.getTime()) || endDate.getTime() <= startDate.getTime()) {
        endDate = new Date(startDate.getTime() + 60 * 60000);
      }

      await onStudioEventSave({
        id: isCreating ? undefined : activeEvent?.id,
        title: evTitle.trim(),
        description: evDesc.trim(),
        start_iso: startDate.toISOString(),
        end_iso: endDate.toISOString(),
        color: evColor,
        category: evCategory,
        tags: evTags,
      });
      setEventDialogOpen(false);
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteCurrentEvent = async () => {
    if (!activeEvent || activeEvent.kind !== "studio") return;
    setSavingEvent(true);
    try {
      await onStudioEventDelete(activeEvent.id);
      setEventDialogOpen(false);
    } finally {
      setSavingEvent(false);
    }
  };

  const headerTitle = useMemo(() => {
    if (view === "month") {
      return `${MONTHS_ES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }
    if (view === "week") {
      const start = new Date(currentDate);
      const diff = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - diff);
      return `Semana del ${start.getDate()} de ${MONTHS_ES[start.getMonth()].toLowerCase()}`;
    }
    if (view === "day") {
      return currentDate.toLocaleDateString("es-CO", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    return "Agenda completa";
  }, [currentDate, view]);

  const statusOptions: { id: AvailabilityStatus; label: string; dot: string }[] = [
    { id: "open", label: "Disponible", dot: "bg-johelo-green" },
    { id: "limited", label: "Pocos cupos", dot: "bg-johelo-gold" },
    { id: "booked", label: "Cerrado", dot: "bg-[var(--cb-down)]" },
  ];

  return (
    <div className="rounded-xl border border-[var(--cb-line)] bg-[var(--cb-glass)] backdrop-blur-md">
      {/* INTEGRATED TOP HEADER BAR */}
      <div className="flex flex-col gap-3 border-b border-[var(--cb-line)] px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="m-0 text-lg font-bold tracking-[-0.02em] capitalize sm:text-xl">
            {headerTitle}
          </h2>
          {/* Joined navigation control: < | Hoy | > */}
          <div className="inline-flex items-center divide-x divide-[var(--cb-line)] overflow-hidden rounded-lg border border-[var(--cb-line)] bg-[var(--cb-glass-2)]">
            <button
              type="button"
              onClick={() => navigateDate("prev")}
              aria-label="Anterior"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border-0 bg-transparent text-[var(--cb-text)] transition-colors hover:bg-[var(--cb-well)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentDate(new Date())}
              className="inline-flex h-8 cursor-pointer items-center justify-center border-0 bg-transparent px-3 text-xs font-semibold text-[var(--cb-text)] transition-colors hover:bg-[var(--cb-well)]"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => navigateDate("next")}
              aria-label="Siguiente"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border-0 bg-transparent text-[var(--cb-text)] transition-colors hover:bg-[var(--cb-well)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 4-View Switcher (Mes | Semana | Día | Lista) */}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-well)] p-0.5">
            {(
              [
                { id: "month", label: "Mes", icon: Calendar },
                { id: "week", label: "Semana", icon: Grid3x3 },
                { id: "day", label: "Día", icon: Clock },
                { id: "list", label: "Lista", icon: List },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Vista ${item.label}`}
                  title={`Vista ${item.label}`}
                  onClick={() => setView(item.id)}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border-0 px-2.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-sm"
                      : "bg-transparent text-[var(--cb-muted)] hover:text-[var(--cb-text)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openDayAvailabilityModal(currentDate)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-glass-2)] px-2.5 text-xs font-semibold text-[var(--cb-text)] transition-colors hover:bg-[var(--cb-glass-3)]"
            title="Editar disponibilidad pública de un día"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Disponibilidad</span>
          </button>

          <a
            href="https://calendar.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)] no-underline transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
            title="Abrir tu Google Calendar personal"
            aria-label="Abrir Google Calendar"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => openCreateEventModal(currentDate, 10)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[var(--cb-primary)] px-3 text-xs font-bold text-[var(--cb-on-primary)] transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nuevo evento</span>
          </button>
        </div>
      </div>

      {/* INTEGRATED SEARCH + FILTER + LEGEND STRIP */}
      <div className="flex flex-col gap-2.5 border-b border-[var(--cb-line)] px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="cb-faint pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar citas, clientes, entregas…"
              className="h-8 w-full rounded-lg border border-[var(--cb-line)] bg-[var(--cb-well)] pr-8 pl-9 text-xs text-[var(--cb-text)] placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearchQuery("")}
                className="cb-faint absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-1 hover:text-[var(--cb-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              showFilters || hasActiveFilters
                ? "border-[var(--cb-pill)] bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                : "border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
            }`}
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filtros</span>
            {selectedColors.length + selectedCategories.length + selectedTags.length > 0 && (
              <span className="rounded bg-johelo-orange px-1.5 font-mono text-[10px] font-black text-johelo-ink">
                {selectedColors.length + selectedCategories.length + selectedTags.length}
              </span>
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border-0 bg-transparent px-2 text-xs font-semibold text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
            >
              <X className="h-3.5 w-3.5" /> Limpiar
            </button>
          )}
        </div>

        {/* Inline Legend */}
        <div className="cb-muted flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-johelo-green" /> Disponible
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-johelo-gold" /> Pocos cupos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--cb-line-2)]" /> Cerrado
          </span>
          <span className="cb-faint hidden xl:inline">· Arrastra eventos para mover</span>
        </div>
      </div>

      {/* Collapsible Filter Drawer (Flush inside the same frame) */}
      {showFilters && (
        <div className="grid grid-cols-1 gap-3 border-b border-[var(--cb-line)] bg-[var(--cb-well)]/50 px-4 py-3 md:grid-cols-3">
          <div className="space-y-1.5">
            <span className="cb-faint block text-[10px] font-bold uppercase tracking-wider">Color</span>
            <div className="flex flex-wrap gap-1.5">
              {EVENT_COLORS.map((c) => {
                const active = selectedColors.includes(c.value);
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() =>
                      setSelectedColors((prev) =>
                        active ? prev.filter((x) => x !== c.value) : [...prev, c.value]
                      )
                    }
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold transition-all ${
                      active
                        ? "border-johelo-orange bg-[var(--cb-primary-soft)] text-[var(--cb-text)]"
                        : "border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)] hover:text-[var(--cb-text)]"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="cb-faint block text-[10px] font-bold uppercase tracking-wider">Categoría</span>
            <div className="flex flex-wrap gap-1.5">
              {STUDIO_CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setSelectedCategories((prev) =>
                        active ? prev.filter((x) => x !== cat) : [...prev, cat]
                      )
                    }
                    className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-all ${
                      active
                        ? "border-johelo-orange bg-[var(--cb-primary-soft)] text-[var(--cb-text)]"
                        : "border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)] hover:text-[var(--cb-text)]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="cb-faint block text-[10px] font-bold uppercase tracking-wider">Etiqueta</span>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setSelectedTags((prev) =>
                        active ? prev.filter((x) => x !== tag) : [...prev, tag]
                      )
                    }
                    className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-all ${
                      active
                        ? "border-johelo-orange bg-[var(--cb-primary-soft)] text-[var(--cb-text)]"
                        : "border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)] hover:text-[var(--cb-text)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE CALENDAR VIEW (Flush inside the same unified container) */}
      {view === "month" && (
        <MonthView
          currentDate={currentDate}
          events={filteredEvents}
          availMap={availMap}
          onEventClick={openInspectEventModal}
          onDayClick={openDayAvailabilityModal}
          onDragStart={setDraggedEvent}
          onDragEnd={() => setDraggedEvent(null)}
          onDrop={handleDropEvent}
        />
      )}

      {view === "week" && (
        <WeekView
          currentDate={currentDate}
          events={filteredEvents}
          onEventClick={openInspectEventModal}
          onSlotClick={(d, h) => openCreateEventModal(d, h)}
          onDragStart={setDraggedEvent}
          onDragEnd={() => setDraggedEvent(null)}
          onDrop={handleDropEvent}
        />
      )}

      {view === "day" && (
        <DayView
          currentDate={currentDate}
          events={filteredEvents}
          onEventClick={openInspectEventModal}
          onSlotClick={(h) => openCreateEventModal(currentDate, h)}
          onDragStart={setDraggedEvent}
          onDragEnd={() => setDraggedEvent(null)}
          onDrop={handleDropEvent}
        />
      )}

      {view === "list" && (
        <ListView events={filteredEvents} onEventClick={openInspectEventModal} />
      )}

      {/* CORBEL GLASS DIALOG 1: CREATE / EDIT EVENT OR MANAGE CLIENT BOOKING */}
      {eventDialogOpen && (
        <div
          className="fixed inset-0 z-[92] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[5px]"
          onClick={() => setEventDialogOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isCreating ? "Nuevo evento" : "Detalles del evento"}
            onClick={(e) => e.stopPropagation()}
            className="cb-float cb-scroll max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="m-0 text-lg font-bold">
                  {isCreating
                    ? "Nuevo evento en tu agenda"
                    : activeEvent?.kind === "booking"
                      ? "Cita de cliente"
                      : "Editar evento"}
                </h3>
                <p className="cb-muted m-0 mt-0.5 text-xs">
                  {activeEvent?.kind === "booking"
                    ? "Reprograma fecha/hora, cambia estado o abre su chat privado."
                    : "Se guarda en tu panel privado (nunca visible al público)."}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setEventDialogOpen(false)}
                className="cb-btn h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-4 space-y-3.5">
              {activeEvent?.kind === "booking" && activeEvent.booking ? (
                <>
                  <div className="cb-well space-y-1.5 rounded-2xl p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{activeEvent.booking.client_name}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--cb-primary-ink)]">
                        {activeEvent.booking.meeting_mode === "in_person" ? (
                          <>
                            <MapPin className="h-3 w-3" /> Presencial
                          </>
                        ) : (
                          <>
                            <Video className="h-3 w-3" /> Videollamada
                          </>
                        )}
                      </span>
                    </div>
                    <p className="cb-muted m-0">
                      {activeEvent.booking.plan_name || activeEvent.booking.service_interest}
                    </p>
                    <p className="cb-faint m-0 font-mono text-[11px]">
                      Contacto: {activeEvent.booking.client_contact}
                    </p>
                    {activeEvent.booking.notes && (
                      <p className="cb-muted m-0 border-t border-[var(--cb-line)] pt-2">
                        {activeEvent.booking.notes}
                      </p>
                    )}
                  </div>

                  <label className="grid gap-1">
                    <span className="cb-muted text-xs font-semibold">Fecha y hora de la cita</span>
                    <input
                      type="datetime-local"
                      value={evStart}
                      onChange={(e) => setEvStart(e.target.value)}
                      className="cb-input"
                    />
                  </label>

                  <label className="grid gap-1">
                    <span className="cb-muted text-xs font-semibold">Estado</span>
                    <select
                      value={bkStatusDraft}
                      onChange={(e) => setBkStatusDraft(e.target.value as BookingStatus)}
                      className="cb-input"
                    >
                      <option value="new">Nueva solicitud</option>
                      <option value="confirmed">Confirmada</option>
                      <option value="completed">Completada</option>
                      <option value="archived">Archivada</option>
                    </select>
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEventDialogOpen(false);
                        onOpenBookingChat(activeEvent.booking!.id);
                      }}
                      className="cb-btn cb-btn-accent cb-btn-sm"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Abrir chat privado
                    </button>
                    <button type="submit" disabled={savingEvent} className="cb-btn cb-btn-ink cb-btn-sm">
                      <Save className="h-3.5 w-3.5" />
                      {savingEvent ? "Guardando…" : "Guardar cita"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <label className="grid gap-1">
                    <span className="cb-muted text-xs font-semibold">Título *</span>
                    <input
                      required
                      value={evTitle}
                      onChange={(e) => setEvTitle(e.target.value)}
                      placeholder="Ej: Grabación Reel Kinedzu / Entrega web"
                      className="cb-input"
                    />
                  </label>

                  <label className="grid gap-1">
                    <span className="cb-muted text-xs font-semibold">Notas (opcional)</span>
                    <textarea
                      rows={2}
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      placeholder="Detalles, lugar o checklist rápido…"
                      className="cb-textarea"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="grid gap-1">
                      <span className="cb-muted text-xs font-semibold">Inicio</span>
                      <input
                        type="datetime-local"
                        required
                        value={evStart}
                        onChange={(e) => setEvStart(e.target.value)}
                        className="cb-input text-xs"
                      />
                    </label>
                    <label className="grid gap-1">
                      <span className="cb-muted text-xs font-semibold">Fin</span>
                      <input
                        type="datetime-local"
                        required
                        value={evEnd}
                        onChange={(e) => setEvEnd(e.target.value)}
                        className="cb-input text-xs"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="grid gap-1">
                      <span className="cb-muted text-xs font-semibold">Categoría</span>
                      <select
                        value={evCategory}
                        onChange={(e) => setEvCategory(e.target.value)}
                        className="cb-input"
                      >
                        {STUDIO_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="grid gap-1">
                      <span className="cb-muted text-xs font-semibold">Color</span>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {EVENT_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            title={c.name}
                            onClick={() => setEvColor(c.value)}
                            className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${c.dot} ${
                              evColor === c.value
                                ? "scale-110 border-[var(--cb-text)]"
                                : "border-transparent opacity-75 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-1.5">
                    <span className="cb-muted text-xs font-semibold">Etiquetas</span>
                    <div className="flex flex-wrap gap-1.5">
                      {AVAILABLE_TAGS.map((tag) => {
                        const active = evTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() =>
                              setEvTags((prev) =>
                                active ? prev.filter((t) => t !== tag) : [...prev, tag]
                              )
                            }
                            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                              active
                                ? "border-johelo-orange bg-[var(--cb-primary-soft)] text-[var(--cb-text)]"
                                : "border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)]"
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--cb-line)] pt-3">
                    {!isCreating ? (
                      <button
                        type="button"
                        disabled={savingEvent}
                        onClick={() => void handleDeleteCurrentEvent()}
                        className="cb-btn cb-btn-ghost cb-btn-sm text-[var(--cb-down)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEventDialogOpen(false)}
                        className="cb-btn cb-btn-ghost cb-btn-sm"
                      >
                        Cancelar
                      </button>
                      <button type="submit" disabled={savingEvent} className="cb-btn cb-btn-ink cb-btn-sm">
                        <Save className="h-3.5 w-3.5" />
                        {savingEvent ? "Guardando…" : isCreating ? "Crear evento" : "Guardar"}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* CORBEL GLASS DIALOG 2: PUBLIC DAY AVAILABILITY EDITOR */}
      {availDialogOpen && (
        <div
          className="fixed inset-0 z-[92] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[5px]"
          onClick={() => setAvailDialogOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Disponibilidad pública del día"
            onClick={(e) => e.stopPropagation()}
            className="cb-float w-full max-w-md rounded-2xl p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="m-0 text-lg font-bold">Disponibilidad pública</h3>
                <p className="cb-muted m-0 mt-0.5 text-xs">
                  El público solo ve punto verde o amarillo en <code>/agendar</code>. Tus eventos
                  privados jamás se muestran.
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setAvailDialogOpen(false)}
                className="cb-btn h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                await onSaveAvailability(e);
                setAvailDialogOpen(false);
              }}
              className="mt-4 space-y-4"
            >
              <label className="grid gap-1">
                <span className="cb-muted text-xs font-semibold">Fecha</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => onSelectDate(e.target.value)}
                  className="cb-input"
                />
              </label>

              <div className="grid gap-1.5">
                <span className="cb-muted text-xs font-semibold">Estado visible en la web</span>
                <div className="grid grid-cols-3 gap-2">
                  {statusOptions.map((opt) => {
                    const active = availDraft.status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeAvailDraft({ ...availDraft, status: opt.id })}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-bold transition-all ${
                          active
                            ? "border-johelo-orange bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]"
                            : "border-[var(--cb-line)] bg-transparent text-[var(--cb-muted)] hover:bg-[var(--cb-surface-2)]"
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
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
                    onChange={(e) => onChangeAvailDraft({ ...availDraft, modes: e.target.value })}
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
                    onChange={(e) => onChangeAvailDraft({ ...availDraft, slots: e.target.value })}
                    placeholder="09:30,11:30,15:00,17:00"
                    className="cb-input"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAvailDialogOpen(false);
                    const dm = selectedDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                    const d = dm
                      ? new Date(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]))
                      : new Date();
                    openCreateEventModal(d, 10);
                  }}
                  className="cb-btn cb-btn-sm"
                >
                  <Plus className="h-3.5 w-3.5" /> Crear evento aquí
                </button>
                <button type="submit" className="cb-btn cb-btn-ink cb-btn-sm">
                  <Save className="h-3.5 w-3.5" /> Guardar día
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Event Card Pill + Hover Preview Popover ----------

function EventPill({
  event,
  onEventClick,
  onDragStart,
  onDragEnd,
  variant = "compact",
  alignRight = false,
  alignTop = false,
}: {
  event: CalendarEvent;
  onEventClick: (ev: CalendarEvent) => void;
  onDragStart: (ev: CalendarEvent) => void;
  onDragEnd: () => void;
  variant?: "compact" | "default" | "detailed";
  alignRight?: boolean;
  alignTop?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const meta = getColorMeta(event.color);

  if (variant === "detailed") {
    return (
      <div
        draggable
        onDragStart={() => onDragStart(event)}
        onDragEnd={onDragEnd}
        onClick={(e) => {
          e.stopPropagation();
          onEventClick(event);
        }}
        className={`cursor-pointer rounded-xl p-3 transition-all hover:scale-[1.01] hover:shadow-md ${meta.bg} ${meta.text}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-sm">{event.title}</span>
          <span className="rounded-full bg-black/15 px-2 py-0.5 text-[10px] font-bold">
            {event.category}
          </span>
        </div>
        {event.description && (
          <p className="m-0 mt-1 line-clamp-2 text-xs opacity-90">{event.description}</p>
        )}
        <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold opacity-85">
          <Clock className="h-3 w-3" />
          <span>{formatTimeRange(event.startTime, event.endTime)}</span>
          <span>({getDurationLabel(event.startTime, event.endTime)})</span>
        </div>
      </div>
    );
  }

  return (
    <div
      draggable
      onDragStart={() => onDragStart(event)}
      onDragEnd={onDragEnd}
      onClick={(e) => {
        e.stopPropagation();
        onEventClick(event);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative"
    >
      <div
        className={`cursor-pointer truncate rounded-md px-1.5 py-0.5 text-[11px] font-bold transition-transform hover:scale-[1.03] ${meta.bg} ${meta.text}`}
      >
        <span className="font-mono text-[10px] opacity-80">{toHHMM(event.startTime)}</span>{" "}
        {event.title}
      </div>

      {hovered && (
        <div
          className={`cb-float pointer-events-none absolute z-50 hidden w-64 rounded-2xl p-3 shadow-xl sm:block ${
            alignRight ? "right-0" : "left-0"
          } ${alignTop ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}
        >
          <div className="flex items-start justify-between gap-2">
            <h4 className="m-0 text-xs leading-snug font-bold">{event.title}</h4>
            <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
          </div>
          {event.description && (
            <p className="cb-muted m-0 mt-1 line-clamp-2 text-[11px]">{event.description}</p>
          )}
          <div className="cb-faint mt-2 flex items-center gap-1.5 font-mono text-[10.5px]">
            <Clock className="h-3 w-3" />
            <span>{formatTimeRange(event.startTime, event.endTime)}</span>
            <span>({getDurationLabel(event.startTime, event.endTime)})</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="cb-well rounded-full px-2 py-0.5 text-[10px] font-semibold">
              {event.category}
            </span>
            {event.tags.map((t) => (
              <span
                key={t}
                className="rounded-full border border-[var(--cb-line)] px-2 py-0.5 text-[10px]"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- 1. MONTH VIEW (Monday-first 7x6 grid + availability dots) ----------

function MonthView({
  currentDate,
  events,
  availMap,
  onEventClick,
  onDayClick,
  onDragStart,
  onDragEnd,
  onDrop,
}: {
  currentDate: Date;
  events: CalendarEvent[];
  availMap: Map<string, AvailabilityDay>;
  onEventClick: (ev: CalendarEvent) => void;
  onDayClick: (day: Date) => void;
  onDragStart: (ev: CalendarEvent) => void;
  onDragEnd: () => void;
  onDrop: (date: Date) => void;
}) {
  const firstOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const startDate = new Date(firstOfMonth);
  startDate.setDate(startDate.getDate() - startOffset);

  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    return d;
  });

  const todayIso = toIsoDate(new Date());

  return (
    <div className="overflow-visible">
      <div className="grid grid-cols-7 border-b border-[var(--cb-line)] bg-[var(--cb-well)]/35">
        {WEEKDAYS_FULL.map((wd) => (
          <div
            key={wd}
            className="cb-faint border-r border-[var(--cb-line)] py-2.5 text-center font-mono text-[11px] font-bold uppercase last:border-r-0"
          >
            <span className="hidden sm:inline">{wd}</span>
            <span className="sm:hidden">{wd.charAt(0)}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day, i) => {
          const iso = toIsoDate(day);
          const isCurrentMonth = day.getMonth() === currentDate.getMonth();
          const isToday = iso === todayIso;
          const isLastCol = (i + 1) % 7 === 0;
          const isLastRow = i >= 35;
          const alignRight = i % 7 >= 5;
          const alignTop = i >= 28;
          const rec = availMap.get(iso);
          const status: AvailabilityStatus =
            rec?.status ?? (day.getDay() === 0 ? "booked" : "open");
          const dotClass =
            status === "open"
              ? "bg-johelo-green"
              : status === "limited"
                ? "bg-johelo-gold"
                : "bg-[var(--cb-line-2)]";

          const dayEvents = events
            .filter((ev) => toIsoDate(ev.startTime) === iso)
            .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

          return (
            <div
              key={`${iso}-${i}`}
              onClick={() => onDayClick(day)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(day)}
              className={`min-h-[86px] cursor-pointer border-[var(--cb-line)] p-1.5 transition-colors hover:bg-[var(--cb-surface-2)] sm:min-h-[112px] sm:p-2 ${
                isLastCol ? "border-r-0" : "border-r"
              } ${isLastRow ? "border-b-0" : "border-b"} ${
                !isCurrentMonth ? "opacity-45" : ""
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-1">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                    isToday ? "bg-johelo-orange text-johelo-ink" : ""
                  }`}
                >
                  {day.getDate()}
                </span>
                <span
                  title={
                    status === "open"
                      ? "Disponible en web"
                      : status === "limited"
                        ? "Pocos cupos en web"
                        : "Cerrado en web"
                  }
                  className={`h-2 w-2 rounded-full ${dotClass}`}
                />
              </div>

              <div className="space-y-1">
                {dayEvents.slice(0, 3).map((ev) => (
                  <EventPill
                    key={ev.id}
                    event={ev}
                    onEventClick={onEventClick}
                    onDragStart={onDragStart}
                    onDragEnd={onDragEnd}
                    variant="compact"
                    alignRight={alignRight}
                    alignTop={alignTop}
                  />
                ))}
                {dayEvents.length > 3 && (
                  <div className="cb-faint px-1 text-[10px] font-semibold">
                    +{dayEvents.length - 3} más
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- 2. WEEK VIEW (Monday-Sunday × working hours 07:00–21:00) ----------

function WeekView({
  currentDate,
  events,
  onEventClick,
  onSlotClick,
  onDragStart,
  onDragEnd,
  onDrop,
}: {
  currentDate: Date;
  events: CalendarEvent[];
  onEventClick: (ev: CalendarEvent) => void;
  onSlotClick: (day: Date, hour: number) => void;
  onDragStart: (ev: CalendarEvent) => void;
  onDragEnd: () => void;
  onDrop: (date: Date, hour: number) => void;
}) {
  const startOfWeek = new Date(currentDate);
  const diff = (startOfWeek.getDay() + 6) % 7;
  startOfWeek.setDate(startOfWeek.getDate() - diff);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const hours = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 .. 21:00
  const todayIso = toIsoDate(new Date());

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[680px]">
        <div className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-[var(--cb-line)]">
          <div className="cb-faint border-r border-[var(--cb-line)] p-2 text-center font-mono text-[11px] font-bold">
            Hora
          </div>
          {weekDays.map((day, idx) => {
            const isToday = toIsoDate(day) === todayIso;
            return (
              <div
                key={toIsoDate(day)}
                className={`border-r border-[var(--cb-line)] p-2 text-center last:border-r-0 ${
                  isToday ? "bg-[var(--cb-primary-soft)]" : ""
                }`}
              >
                <div className="font-mono text-[11px] font-bold uppercase">{WEEKDAYS_FULL[idx]}</div>
                <div className="cb-muted text-xs font-semibold">
                  {day.getDate()} {MONTHS_ES[day.getMonth()].slice(0, 3)}
                </div>
              </div>
            );
          })}
        </div>

        {hours.map((hour) => (
          <div
            key={hour}
            className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-[var(--cb-line)] last:border-b-0"
          >
            <div className="cb-faint border-r border-[var(--cb-line)] p-2 text-center font-mono text-[11px]">
              {String(hour).padStart(2, "0")}:00
            </div>
            {weekDays.map((day, dayIdx) => {
              const iso = toIsoDate(day);
              const slotEvents = events.filter(
                (ev) => toIsoDate(ev.startTime) === iso && ev.startTime.getHours() === hour
              );
              return (
                <div
                  key={`${iso}-${hour}`}
                  onClick={() => onSlotClick(day, hour)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(day, hour)}
                  className="min-h-[54px] cursor-pointer border-r border-[var(--cb-line)] p-1 transition-colors last:border-r-0 hover:bg-[var(--cb-surface-2)]"
                >
                  <div className="space-y-1">
                    {slotEvents.map((ev) => (
                      <EventPill
                        key={ev.id}
                        event={ev}
                        onEventClick={onEventClick}
                        onDragStart={onDragStart}
                        onDragEnd={onDragEnd}
                        alignRight={dayIdx >= 5}
                        alignTop={hour >= 18}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- 3. DAY VIEW (Hourly detailed agenda) ----------

function DayView({
  currentDate,
  events,
  onEventClick,
  onSlotClick,
  onDragStart,
  onDragEnd,
  onDrop,
}: {
  currentDate: Date;
  events: CalendarEvent[];
  onEventClick: (ev: CalendarEvent) => void;
  onSlotClick: (hour: number) => void;
  onDragStart: (ev: CalendarEvent) => void;
  onDragEnd: () => void;
  onDrop: (date: Date, hour: number) => void;
}) {
  const iso = toIsoDate(currentDate);
  const hours = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 .. 21:00

  return (
    <div>
      {hours.map((hour) => {
        const hourEvents = events.filter(
          (ev) => toIsoDate(ev.startTime) === iso && ev.startTime.getHours() === hour
        );
        return (
          <div
            key={hour}
            onClick={() => onSlotClick(hour)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(currentDate, hour)}
            className="flex cursor-pointer border-b border-[var(--cb-line)] transition-colors last:border-b-0 hover:bg-[var(--cb-surface-2)]"
          >
            <div className="cb-faint w-16 shrink-0 border-r border-[var(--cb-line)] p-3 text-center font-mono text-xs sm:w-20">
              {String(hour).padStart(2, "0")}:00
            </div>
            <div className="min-h-[64px] flex-1 space-y-2 p-2">
              {hourEvents.map((ev) => (
                <EventPill
                  key={ev.id}
                  event={ev}
                  onEventClick={onEventClick}
                  onDragStart={onDragStart}
                  onDragEnd={onDragEnd}
                  variant="detailed"
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- 4. LIST VIEW (Chronological mobile-first agenda) ----------

function ListView({
  events,
  onEventClick,
}: {
  events: CalendarEvent[];
  onEventClick: (ev: CalendarEvent) => void;
}) {
  const grouped = useMemo(() => {
    const sorted = [...events].sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
    const map = new Map<string, { label: string; items: CalendarEvent[] }>();
    for (const ev of sorted) {
      const key = toIsoDate(ev.startTime);
      const label = ev.startTime.toLocaleDateString("es-CO", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const existing = map.get(key);
      if (existing) existing.items.push(ev);
      else map.set(key, { label, items: [ev] });
    }
    return Array.from(map.values());
  }, [events]);

  return (
    <div className="space-y-5 p-4 sm:p-5">
      {grouped.length === 0 ? (
        <div className="cb-muted py-12 text-center text-sm">
          No hay citas ni eventos que coincidan con este filtro. Pulsa <strong>Nuevo evento</strong>{" "}
          para agendar uno.
        </div>
      ) : (
        grouped.map((group) => (
          <div key={group.label} className="space-y-2.5">
            <h3 className="cb-faint m-0 text-xs font-bold uppercase tracking-wide">
              {group.label}
            </h3>
            <div className="space-y-2">
              {group.items.map((ev) => {
                const meta = getColorMeta(ev.color);
                return (
                  <div
                    key={ev.id}
                    onClick={() => onEventClick(ev)}
                    className="cb-well flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--cb-line)] p-3.5 transition-all hover:border-johelo-orange/60 sm:p-4"
                  >
                    <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${meta.dot}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="m-0 truncate text-sm font-bold sm:text-base">{ev.title}</h4>
                        <span className="rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--cb-primary-ink)]">
                          {ev.category}
                        </span>
                      </div>
                      {ev.description && (
                        <p className="cb-muted m-0 mt-1 line-clamp-2 text-xs">{ev.description}</p>
                      )}
                      <div className="cb-faint mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTimeRange(ev.startTime, ev.endTime)}
                        </span>
                        {ev.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-[var(--cb-line)] px-2 py-0.5 text-[10px]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default JoheloEventManager;
