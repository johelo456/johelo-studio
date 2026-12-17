"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  Cloud,
  CloudUpload,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  FolderKanban,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  MessageSquareText,
  Moon,
  Palette,
  Pencil,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  Users,
  type LucideIcon,
} from "lucide-react";
import { JoheloLogo } from "@/components/ui/johelo-logo";
import { InlineLinkPreview } from "@/components/chat/InlineLinkPreview";
import { ProjectEditorSheet } from "./ProjectEditorSheet";
import { GoogleReviewsAdminCard } from "./GoogleReviewsAdminCard";
import { JoheloEventManager } from "@/components/ui/event-manager";
import {
  CORBEL_EXPO,
  CORBEL_STYLE,
  CorbelAuthGate,
  CorbelAvatar,
  CorbelKpiTile,
  CorbelLand,
  CorbelOdometer,
  CorbelPillTabs,
  CorbelRiseTitle,
  CorbelSegmented,
  hueOf,
  initialsOf,
  type CorbelPalette,
  type CorbelTheme,
} from "./corbel-primitives";
import { uploadToCloudinaryDirect } from "@/lib/external-video";
import { buildGoogleAppsScriptCode } from "@/lib/google-calendar";
import { formatISODate } from "@/lib/default-data";
import { parseVideoUrl } from "@/lib/i18n";
import type {
  AvailabilityDay,
  BookingItem,
  BookingStatus,
  ChatMessageItem,
  GoogleReviewItem,
  PlanBillingKind,
  PlanItem,
  ProjectCategory,
  ProjectItem,
  ServiceItem,
  SiteSettings,
  StudioEventItem,
} from "@/lib/types";

interface DashboardState {
  settings: SiteSettings;
  projects: ProjectItem[];
  services: ServiceItem[];
  plans: PlanItem[];
  availability: AvailabilityDay[];
  bookings: BookingItem[];
  googleReviews?: GoogleReviewItem[];
  studioEvents?: StudioEventItem[];
}

type AdminTab = "clients" | "projects" | "plans_calendar" | "settings";
type PlacementFilter = "all" | "hero" | "carousel" | "marquee";
type ClientFilter = "all" | "new" | "paid" | "archived";

const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  video: "Video & Reels",
  web: "Web",
  identity: "Identidad",
  packaging: "Empaques",
};

const NAV_PAGES: { id: AdminTab; label: string; icon: LucideIcon }[] = [
  { id: "clients", label: "Clientes & Chat", icon: Users },
  { id: "projects", label: "Portafolio & Reels", icon: FolderKanban },
  { id: "plans_calendar", label: "Planes & Agenda", icon: CreditCard },
  { id: "settings", label: "Ajustes", icon: Settings },
];

const VIEW_TITLES: Record<AdminTab, string> = {
  clients: "Clientes y solicitudes",
  projects: "Portafolio y Reels",
  plans_calendar: "Planes y agenda",
  settings: "Ajustes del estudio",
};

const PALETTE_SWATCHES: { id: CorbelPalette; label: string; colors: [string, string, string] }[] = [
  { id: "mono", label: "Naranja Johelo", colors: ["#f5efe4", "#0e0c0a", "#ff6a00"] },
  { id: "pastel", label: "Pastel Corbel", colors: ["#e6ecef", "#a9d2f1", "#a7e1ca"] },
  { id: "ocean", label: "Océano", colors: ["#e4ebf0", "#236796", "#9fdce0"] },
  { id: "sage", label: "Salvia", colors: ["#e9ebe4", "#2f6b4f", "#ece2a8"] },
];

/**
 * Johelo Studio Corbel Admin Console:
 * - Exact Corbel glassmorphic architecture adapted from E:\Josue\proyecto sp32:
 *   animated 3-orb mesh, floating vertical/bottom dock, clipPath PillTabs, RiseTitle,
 *   Odometer, circular View-Transition theme toggle, 4 palettes, and Corbel glass modals.
 * - Strictly ONLY essential studio metrics (3 clickable KPI tiles, zero filler analytics).
 * - Dedicated Showreel del Hero card with 1-click Cambiar / Quitar video + zero-storage Reels.
 */
export function AdminPanel({ initiallyAuthenticated }: { initiallyAuthenticated: boolean }) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const [authed, setAuthed] = useState(initiallyAuthenticated);
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [theme, setTheme] = useState<CorbelTheme>("light");
  const [palette, setPalette] = useState<CorbelPalette>("mono");
  const [tab, setTab] = useState<AdminTab>("clients");
  const [subTab, setSubTab] = useState<"plans" | "services" | "calendar">("plans");

  const [data, setData] = useState<DashboardState | null>(null);
  const [loading, setLoading] = useState(initiallyAuthenticated);
  const [refreshing, setRefreshing] = useState(false);
  const [bell, setBell] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);

  // Clients & Chat state
  const [clientQuery, setClientQuery] = useState("");
  const [clientFilter, setClientFilter] = useState<ClientFilter>("all");
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Portfolio & Showreel state
  const [projCatFilter, setProjCatFilter] = useState<"all" | ProjectCategory>("all");
  const [projPlaceFilter, setProjPlaceFilter] = useState<PlacementFilter>("all");
  const [projQuery, setProjQuery] = useState("");
  const [editingProject, setEditingProject] = useState<{
    data: Partial<ProjectItem>;
    isNew: boolean;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: "project" | "plan" | "service" | "booking";
    id: string;
    title: string;
  } | null>(null);

  // Admin password rotation state (PBKDF2-SHA256 in D1 + session version revocation)
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNext, setPwNext] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwShow, setPwShow] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState("");

  // Google Calendar webhook sync state
  const [gcalTesting, setGcalTesting] = useState(false);
  const [gcalTestResult, setGcalTestResult] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [showGcalGuide, setShowGcalGuide] = useState(false);
  const [gcalSyncingId, setGcalSyncingId] = useState<string | null>(null);

  // Dedicated Showreel Manager state (Cambiar / Subir / Quitar en 1 clic!)
  const [heroUrlDraft, setHeroUrlDraft] = useState("");
  const [savingHeroReel, setSavingHeroReel] = useState(false);
  const [uploadingHeroReel, setUploadingHeroReel] = useState(false);
  const [heroReelPct, setHeroReelPct] = useState(0);
  const [heroVideoStatus, setHeroVideoStatus] = useState<{
    kind: "ok" | "warn";
    msg: string;
  } | null>(null);

  // Plans editor state
  const [editingPlan, setEditingPlan] = useState<{
    id?: string;
    sort_order: number;
    billing_kind: PlanBillingKind;
    is_popular: number;
    published: number;
    name_es: string;
    name_en: string;
    desc_es: string;
    desc_en: string;
    price_cop: number;
    price_usd: number;
    period_es: string;
    period_en: string;
    features_es_text: string;
    features_en_text: string;
  } | null>(null);

  // Individual services editor state
  const [editingService, setEditingService] = useState<{
    id?: string;
    sort_order: number;
    is_primary: number;
    category: ProjectCategory;
    title_es: string;
    title_en: string;
    note_es: string;
    note_en: string;
    price_hint_es: string;
    price_hint_en: string;
  } | null>(null);

  // Availability editor state
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatISODate(d);
  });
  const [availDraft, setAvailDraft] = useState<AvailabilityDay>({
    date: selectedDate,
    status: "open",
    modes: "in_person,video",
    slots: "09:30,11:30,15:00,17:00",
    note_es: "Horarios disponibles para reunirnos.",
    note_en: "Open slots available to meet.",
  });

  // Persist Corbel appearance preferences
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("johelo_corbel_theme");
      const savedPalette = localStorage.getItem("johelo_corbel_palette");
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
      if (
        savedPalette === "mono" ||
        savedPalette === "pastel" ||
        savedPalette === "ocean" ||
        savedPalette === "sage"
      ) {
        setPalette(savedPalette);
      }
    } catch {
      // ignore
    }
  }, []);

  const notify = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const copyText = (key: string, value: string, label: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedKey(key);
    notify(`${label} copiado.`);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const go = useCallback((next: AdminTab) => {
    setTab(next);
    setBell(false);
    mainRef.current?.scrollTo({ top: 0 });
  }, []);

  const setThemeTo = (next: CorbelTheme, btn?: HTMLElement | null) => {
    if (next === theme) return;
    const flip = () => {
      if (rootRef.current) rootRef.current.dataset.theme = next;
      setTheme(next);
      try {
        localStorage.setItem("johelo_corbel_theme", next);
      } catch {
        // ignore
      }
    };
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (!doc.startViewTransition || reduce || !btn) {
      flip();
      return;
    }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    doc
      .startViewTransition(flip)
      .ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          {
            duration: 540,
            easing: "cubic-bezier(.65,0,.35,1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => undefined);
  };

  const handlePaletteChange = (p: CorbelPalette) => {
    setPalette(p);
    try {
      localStorage.setItem("johelo_corbel_palette", p);
    } catch {
      // ignore
    }
  };

  const fetchDashboard = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard");
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as DashboardState;
      setData(json);
      setHeroUrlDraft(json.settings.hero_video_url || "");
      if (!activeBookingId && json.bookings.length > 0) {
        setActiveBookingId(json.bookings[0].id);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchMessages = async (bookingId: string, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const res = await fetch(`/api/admin/messages?bookingId=${encodeURIComponent(bookingId)}`);
      if (!res.ok) return;
      const json = (await res.json()) as { messages?: ChatMessageItem[] };
      if (json.messages) {
        setMessages(json.messages);
        setData((prev) =>
          prev
            ? {
                ...prev,
                bookings: prev.bookings.map((b) =>
                  b.id === bookingId ? { ...b, unread_count: 0 } : b
                ),
              }
            : prev
        );
      }
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    if (authed) fetchDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);

  useEffect(() => {
    if (authed && activeBookingId) {
      fetchMessages(activeBookingId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, activeBookingId]);

  useEffect(() => {
    if (!authed) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (tab === "clients" && activeBookingId) {
        fetchMessages(activeBookingId, true);
      }
    }, 10000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, tab, activeBookingId]);

  useEffect(() => {
    if (!data) return;
    const found = data.availability.find((d) => d.date === selectedDate);
    if (found) {
      setAvailDraft(found);
    } else {
      setAvailDraft({
        date: selectedDate,
        status: "open",
        modes: "in_person,video",
        slots: "09:30,11:30,15:00,17:00",
        note_es: "Horarios disponibles para reunirnos.",
        note_en: "Open slots available to meet.",
      });
    }
  }, [selectedDate, data]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Live YouTube / Vimeo check for Hero Showreel input
  useEffect(() => {
    const url = heroUrlDraft.trim();
    if (!authed || !url || !/(youtube\.com|youtu\.be|vimeo\.com)/i.test(url)) {
      setHeroVideoStatus(null);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/check-video?url=${encodeURIComponent(url)}`);
        if (!res.ok || cancelled) return;
        const info = (await res.json()) as { embeddable?: boolean; message?: string };
        if (cancelled) return;
        if (info.embeddable === false) {
          setHeroVideoStatus({
            kind: "warn",
            msg:
              info.message ||
              "YouTube bloqueó este video (Privado). Cámbialo a No listado / Oculto en YouTube Studio.",
          });
        } else if (info.message) {
          setHeroVideoStatus({ kind: "ok", msg: info.message });
        }
      } catch {
        // ignore
      }
    }, 360);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [authed, heroUrlDraft]);

  const handleLogin = async (password: string) => {
    setLoggingIn(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setAuthError(j.error || "Contraseña incorrecta.");
        return;
      }
      setAuthed(true);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthed(false);
    setData(null);
  };

  const openNewProjectDrawer = () => {
    setTab("projects");
    setEditingProject({
      isNew: true,
      data: {
        category: "video",
        featured: 1,
        published: 1,
        sort_order: 0,
        show_in_hero: 1,
        show_in_carousel: 1,
        show_in_marquee: 1,
        video_aspect: "9:16",
        year: String(new Date().getFullYear()),
        cover_image: "/media/projects/web-showcase-1.webp",
        cover_image_sm: "/media/projects/web-showcase-1-sm.webp",
        title_es: "",
        client_name: "",
        video_url: "",
      },
    });
  };

  const handleSaveHeroReelUrl = async (nextUrl: string) => {
    if (!data) return;
    setSavingHeroReel(true);
    try {
      const updatedSettings: SiteSettings = { ...data.settings, hero_video_url: nextUrl.trim() };
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedSettings),
      });
      if (res.ok) {
        setData({ ...data, settings: updatedSettings });
        setHeroUrlDraft(nextUrl.trim());
        notify(
          nextUrl.trim()
            ? "Video del Showreel actualizado en la portada."
            : "Video del Showreel quitado · Volviendo a secuencia de portadas."
        );
      }
    } finally {
      setSavingHeroReel(false);
    }
  };

  const handleUploadHeroReel = async (file: File | undefined) => {
    if (!file || !data) return;
    setUploadingHeroReel(true);
    setHeroReelPct(5);
    try {
      const cloud = data.settings.cloudinary_cloud?.trim();
      const preset = data.settings.cloudinary_preset?.trim();
      let uploadedUrl = "";
      if (cloud && preset) {
        const res = await uploadToCloudinaryDirect({
          file,
          cloudName: cloud,
          uploadPreset: preset,
          resourceType: "video",
          onProgress: setHeroReelPct,
        });
        uploadedUrl = res.url;
      } else {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: form });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          notify(json.error || "Error subiendo el showreel.");
          return;
        }
        uploadedUrl = json.url;
      }
      await handleSaveHeroReelUrl(uploadedUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Error subiendo showreel.");
    } finally {
      setUploadingHeroReel(false);
      setHeroReelPct(0);
    }
  };

  const handleBookingPatch = async (
    id: string,
    patch: { status?: BookingStatus; payment_confirmed?: boolean }
  ) => {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      notify(
        patch.payment_confirmed !== undefined
          ? patch.payment_confirmed
            ? "Adelanto confirmado · WhatsApp desbloqueado para el cliente."
            : "WhatsApp bloqueado nuevamente."
          : "Estado actualizado."
      );
      await fetchDashboard(true);
    }
  };

  const handleSendReply = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeBookingId || !replyDraft.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: activeBookingId, text: replyDraft.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: ChatMessageItem };
      if (res.ok && json.message) {
        setMessages((prev) => [...prev, json.message!]);
        setReplyDraft("");
      }
    } finally {
      setSendingReply(false);
    }
  };

  const handleToggleProjectPublished = async (proj: ProjectItem) => {
    const nextPublished = proj.published === 0 ? 1 : 0;
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...proj, published: nextPublished }),
    });
    if (res.ok) {
      notify(nextPublished ? "Proyecto visible en la web." : "Proyecto ocultado.");
      await fetchDashboard(true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const kind = confirmDelete.kind;
    const id = confirmDelete.id;
    const endpoint =
      kind === "project"
        ? `/api/admin/projects?id=${encodeURIComponent(id)}`
        : kind === "booking"
        ? `/api/admin/bookings?id=${encodeURIComponent(id)}`
        : kind === "service"
        ? `/api/admin/services?id=${encodeURIComponent(id)}`
        : `/api/admin/plans?id=${encodeURIComponent(id)}`;
    const res = await fetch(endpoint, { method: "DELETE" });
    setConfirmDelete(null);
    if (res.ok) {
      if (kind === "booking" && activeBookingId === id) {
        setActiveBookingId(null);
        setMessages([]);
      }
      notify(
        kind === "project"
          ? "Proyecto eliminado."
          : kind === "booking"
          ? "Datos e historial del cliente eliminados (Habeas Data)."
          : kind === "service"
          ? "Servicio individual eliminado."
          : "Plan eliminado."
      );
      await fetchDashboard(true);
    }
  };

  const handleChangePassword = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPwError("");
    if (pwNext.trim().length < 10) {
      setPwError("La nueva contraseña debe tener al menos 10 caracteres.");
      return;
    }
    if (pwNext !== pwConfirm) {
      setPwError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwCurrent,
          newPassword: pwNext,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setPwError(json.error || "No se pudo cambiar la contraseña.");
        return;
      }
      setPwCurrent("");
      setPwNext("");
      setPwConfirm("");
      notify(json.message || "Contraseña actualizada correctamente.");
    } catch {
      setPwError("Error de conexión al actualizar la contraseña.");
    } finally {
      setPwSaving(false);
    }
  };

  const handleGenerateGcalSecret = () => {
    if (!data) return;
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const token = "jh_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    setData({
      ...data,
      settings: { ...data.settings, gcal_webhook_secret: token },
    });
    setShowGcalGuide(true);
    notify("Token secreto generado. Copia el código y pégalo en script.google.com.");
  };

  const handleTestAndSaveGcal = async () => {
    if (!data) return;
    const url = (data.settings.gcal_webhook_url || "").trim();
    const secret = (data.settings.gcal_webhook_secret || "").trim();
    setGcalTesting(true);
    setGcalTestResult(null);
    try {
      const saveRes = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data.settings,
          gcal_webhook_url: url,
          gcal_webhook_secret: secret,
          hero_video_url: heroUrlDraft.trim(),
        }),
      });
      if (!saveRes.ok) {
        setGcalTestResult({ ok: false, msg: "No se pudieron guardar los ajustes." });
        return;
      }

      const res = await fetch("/api/admin/gcal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", webhookUrl: url, webhookSecret: secret }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        calendarName?: string;
        timeZone?: string;
        error?: string;
      };
      if (res.ok && json.ok) {
        const msg = `Conectado a «${json.calendarName || "Google Calendar"}» (${json.timeZone || "America/Bogota"}).`;
        setGcalTestResult({ ok: true, msg });
        notify("Google Calendar conectado y verificado.");
      } else {
        setGcalTestResult({
          ok: false,
          msg: json.error || "No se pudo verificar el enlace de Apps Script.",
        });
      }
    } catch {
      setGcalTestResult({ ok: false, msg: "Error de conexión probando Google Calendar." });
    } finally {
      setGcalTesting(false);
    }
  };

  const handleSyncBookingToGcal = async (bookingId: string) => {
    setGcalSyncingId(bookingId);
    try {
      const res = await fetch("/api/admin/gcal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync", bookingId }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && json.ok) {
        notify("Cita registrada en tu Google Calendar.");
        await fetchDashboard(true);
      } else {
        notify(json.error || "No se pudo enviar a Google Calendar.");
      }
    } finally {
      setGcalSyncingId(null);
    }
  };

  const handleSavePlan = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingPlan) return;
    const payload = {
      ...editingPlan,
      features_es: editingPlan.features_es_text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      features_en: editingPlan.features_en_text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res = await fetch("/api/admin/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      notify("Plan actualizado en /planes.");
      setEditingPlan(null);
      await fetchDashboard(true);
    }
  };

  const handleSaveService = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingService) return;
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingService),
    });
    if (res.ok) {
      notify("Servicio individual actualizado en /planes e inicio.");
      setEditingService(null);
      await fetchDashboard(true);
    }
  };

  const handleSaveAvailability = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await fetch("/api/admin/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...availDraft, date: selectedDate }),
    });
    if (res.ok) {
      notify(`Disponibilidad del ${selectedDate} guardada.`);
      await fetchDashboard(true);
    }
  };

  const handleBookingReschedule = async (
    bookingId: string,
    requestedDate: string,
    requestedSlot: string
  ) => {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: bookingId,
        requested_date: requestedDate,
        requested_slot: requestedSlot,
      }),
    });
    if (res.ok) {
      notify(`Cita reprogramada al ${requestedDate} · ${requestedSlot}.`);
      await fetchDashboard(true);
    }
  };

  const handleStudioEventSave = async (payload: {
    id?: string;
    title: string;
    description: string;
    start_iso: string;
    end_iso: string;
    color: string;
    category: string;
    tags: string[];
  }) => {
    const res = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      studioEvents?: StudioEventItem[];
      error?: string;
    };
    if (res.ok && json.ok) {
      if (json.studioEvents) {
        setData((prev) => (prev ? { ...prev, studioEvents: json.studioEvents } : prev));
      } else {
        await fetchDashboard(true);
      }
      notify(payload.id ? "Evento actualizado." : "Evento creado en tu agenda.");
    } else {
      notify(json.error || "No se pudo guardar el evento.");
    }
  };

  const handleStudioEventDelete = async (id: string) => {
    const res = await fetch(`/api/admin/events?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      studioEvents?: StudioEventItem[];
    };
    if (res.ok && json.ok) {
      if (json.studioEvents) {
        setData((prev) => (prev ? { ...prev, studioEvents: json.studioEvents } : prev));
      } else {
        await fetchDashboard(true);
      }
      notify("Evento eliminado.");
    }
  };

  const handleSaveSettings = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!data) return;
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data.settings, hero_video_url: heroUrlDraft.trim() }),
    });
    if (res.ok) {
      setData({
        ...data,
        settings: { ...data.settings, hero_video_url: heroUrlDraft.trim() },
      });
      notify("Ajustes guardados.");
    }
  };

  const filteredBookings = useMemo(() => {
    if (!data) return [];
    const q = clientQuery.trim().toLowerCase();
    return data.bookings.filter((b) => {
      if (clientFilter === "new" && b.status !== "new") return false;
      if (clientFilter === "paid" && b.payment_confirmed !== 1) return false;
      if (clientFilter === "archived" && b.status !== "archived") return false;
      if (!q) return true;
      return (
        b.client_name.toLowerCase().includes(q) ||
        b.client_contact.toLowerCase().includes(q) ||
        b.service_interest.toLowerCase().includes(q) ||
        (b.plan_name || "").toLowerCase().includes(q)
      );
    });
  }, [data, clientQuery, clientFilter]);

  const filteredProjects = useMemo(() => {
    if (!data) return [];
    const q = projQuery.trim().toLowerCase();
    return data.projects.filter((p) => {
      if (projCatFilter !== "all" && p.category !== projCatFilter) return false;
      if (projPlaceFilter === "hero" && p.show_in_hero === 0) return false;
      if (projPlaceFilter === "carousel" && p.show_in_carousel === 0) return false;
      if (projPlaceFilter === "marquee" && p.show_in_marquee === 0) return false;
      if (!q) return true;
      return (
        p.title_es.toLowerCase().includes(q) ||
        p.client_name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [data, projCatFilter, projPlaceFilter, projQuery]);

  const activeBooking = useMemo(
    () => data?.bookings.find((b) => b.id === activeBookingId) ?? null,
    [data, activeBookingId]
  );

  const pendingClients = useMemo(
    () => (data?.bookings ?? []).filter((b) => b.status === "new" || (b.unread_count ?? 0) > 0),
    [data]
  );

  const totalUnread = useMemo(
    () => (data?.bookings ?? []).reduce((acc, b) => acc + (b.unread_count || 0), 0),
    [data]
  );

  const paidCount = useMemo(
    () => (data?.bookings ?? []).filter((b) => b.payment_confirmed === 1).length,
    [data]
  );

  const publishedCount = useMemo(
    () => (data?.projects ?? []).filter((p) => p.published !== 0).length,
    [data]
  );

  const cloudinaryConnected = Boolean(
    data?.settings.cloudinary_cloud?.trim() && data?.settings.cloudinary_preset?.trim()
  );

  const activeHeroVideo = Boolean(data?.settings.hero_video_url?.trim());
  const parsedActiveHero = parseVideoUrl(data?.settings.hero_video_url);

  if (!authed) {
    return <CorbelAuthGate onSubmit={handleLogin} loading={loggingIn} error={authError} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        data-theme={theme}
        data-palette={palette}
        className="cb relative isolate min-h-screen w-full min-w-0 overflow-x-clip lg:h-[100dvh] lg:overflow-hidden"
      >
        <style>{CORBEL_STYLE}</style>

        {/* Corbel Animated 3-Orb Ambient Mesh Backdrop */}
        <div
          className="cb-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden lg:absolute"
          aria-hidden="true"
        >
          <i />
          <i />
          <i />
        </div>

        <div className="relative mx-auto flex w-full max-w-[100rem] flex-col lg:h-full">
          {/* Floating Left Vertical Dock (Desktop) / Floating Bottom Bar (Mobile) */}
          <div className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center lg:absolute lg:inset-x-auto lg:top-0 lg:bottom-0 lg:left-5 lg:items-center">
            <motion.nav
              aria-label="Navegación principal"
              className="relative flex max-w-[calc(100vw-16px)] items-center gap-0.5 rounded-full bg-[var(--cb-dock)] px-2 py-1.5 text-[var(--cb-on-dock)] shadow-[0_20px_40px_-14px_rgba(10,20,30,.55),inset_0_0_0_1px_rgba(255,255,255,.12)] backdrop-blur-xl sm:gap-1 lg:flex-col lg:p-2"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: CORBEL_EXPO }}
            >
              {NAV_PAGES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(p.id)}
                  aria-current={tab === p.id ? "page" : undefined}
                  aria-label={p.label}
                  className="cb-dock-btn"
                >
                  <p.icon size={18} aria-hidden="true" />
                  {p.id === "clients" && pendingClients.length > 0 && (
                    <span className="absolute top-0.5 right-px h-[18px] min-w-[18px] rounded-full bg-[var(--cb-coral)] px-[5px] text-center text-[11px] leading-[18px] font-bold text-[#14202a]">
                      {pendingClients.length}
                    </span>
                  )}
                  <span className="cb-tipr">{p.label}</span>
                </button>
              ))}

              <span
                className="mx-0.5 my-2 h-5 w-px bg-white/15 sm:mx-1 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto"
                aria-hidden="true"
              />

              <button
                type="button"
                aria-label="Subir proyecto o reel"
                onClick={openNewProjectDrawer}
                className="cb-dock-btn"
              >
                <Plus size={18} aria-hidden="true" />
                <span className="cb-tipr">Subir proyecto o reel</span>
              </button>

              <button
                type="button"
                aria-label="Solicitudes pendientes"
                aria-expanded={bell}
                onClick={() => setBell((b) => !b)}
                className="cb-dock-btn"
              >
                <Bell size={18} aria-hidden="true" />
                {(pendingClients.length > 0 || totalUnread > 0) && (
                  <span className="absolute top-[10px] right-[11px] h-2 w-2 rounded-full bg-[var(--cb-primary)]" />
                )}
                <span className="cb-tipr">Pendientes</span>
              </button>

              <button
                type="button"
                aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
                onClick={(e) => setThemeTo(theme === "dark" ? "light" : "dark", e.currentTarget)}
                className="cb-dock-btn"
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                <span className="cb-tipr">Tema</span>
              </button>

              <button
                type="button"
                aria-label="Cerrar sesión"
                onClick={handleLogout}
                className="cb-dock-btn"
              >
                <LogOut size={17} />
                <span className="cb-tipr">Cerrar sesión</span>
              </button>

              {/* Pending Clients Popover */}
              <AnimatePresence>
                {bell && (
                  <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(340px,calc(100vw-24px))] -translate-x-1/2 lg:top-1/2 lg:bottom-auto lg:left-[calc(100%+14px)] lg:translate-x-0 lg:-translate-y-1/2">
                    <motion.div
                      role="dialog"
                      aria-label="Clientes pendientes por responder"
                      className="cb-float overflow-hidden rounded-[22px]"
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97, y: 4 }}
                    >
                      <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-4 py-3">
                        <b className="text-sm font-bold">
                          Por atender ({pendingClients.length})
                        </b>
                        <button
                          type="button"
                          className="border-0 bg-transparent text-xs font-bold text-[var(--cb-primary-ink)]"
                          onClick={() => setBell(false)}
                        >
                          Cerrar
                        </button>
                      </div>
                      {pendingClients.length === 0 ? (
                        <p className="cb-muted m-0 px-4 py-5 text-center text-xs">
                          Todo al día. Sin solicitudes pendientes.
                        </p>
                      ) : (
                        <ul className="m-0 list-none p-0">
                          {pendingClients.slice(0, 5).map((b) => (
                            <li
                              key={b.id}
                              className="border-b border-[var(--cb-line)] last:border-b-0"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setBell(false);
                                  setTab("clients");
                                  setActiveBookingId(b.id);
                                }}
                                className="flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3 text-left text-[var(--cb-text)] hover:bg-[var(--cb-well)]"
                              >
                                <CorbelAvatar
                                  initials={initialsOf(b.client_name)}
                                  hue={hueOf(b.client_name)}
                                  size={30}
                                />
                                <span className="min-w-0 flex-1">
                                  <b className="block truncate text-[13px]">{b.client_name}</b>
                                  <small className="cb-faint text-xs">
                                    {b.plan_name || b.service_interest} · {b.requested_date}
                                  </small>
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.nav>
          </div>

          {/* Corbel Top Header Bar */}
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 px-4 pt-4 pb-3 sm:px-6 lg:grid-cols-[auto_1fr_auto] lg:gap-5 lg:pt-[22px] lg:pr-7 lg:pb-4 lg:pl-[104px]">
            <button
              type="button"
              onClick={() => go("clients")}
              className="inline-flex min-w-0 items-center gap-2.5 border-0 bg-transparent p-0 text-left text-[var(--cb-text)]"
            >
              <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px] bg-[#0e0c0a] p-1.5 text-[#ff6a00] shadow-sm">
                <JoheloLogo className="h-6 w-auto" />
              </span>
              <span className="grid min-w-0 leading-[1.2]">
                <b className="truncate text-[16px] font-bold tracking-[-0.02em]">
                  Johelo Studio
                </b>
                <small className="cb-muted whitespace-nowrap text-xs max-xl:hidden">
                  Consola del estudio
                </small>
              </span>
            </button>

            <div className="hidden min-w-0 justify-self-center lg:block">
              <CorbelPillTabs<AdminTab>
                label="Secciones del panel"
                value={tab}
                onSelect={go}
                items={[
                  { id: "clients", label: "Clientes & Chat", count: data?.bookings.length },
                  { id: "projects", label: "Portafolio & Reels", count: data?.projects.length },
                  { id: "plans_calendar", label: "Planes & Agenda" },
                  { id: "settings", label: "Ajustes" },
                ]}
              />
            </div>

            <div className="flex items-center gap-2 justify-self-end">
              <button
                type="button"
                onClick={() => fetchDashboard(true)}
                aria-label="Sincronizar datos"
                className="cb-btn cb-btn-sm h-9 w-9 p-0"
              >
                <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              </button>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="cb-btn cb-btn-sm no-underline"
              >
                <ExternalLink size={14} />
                <span className="max-sm:hidden">Ver web</span>
              </a>
              <span
                className="grid h-9 w-9 place-items-center rounded-full bg-[var(--cb-glass-2)] p-0.5 shadow-[inset_0_0_0_1px_var(--cb-rim)]"
                title="Joel Molina · Johelo Studio"
              >
                <CorbelAvatar initials="JM" hue={18} size={32} />
              </span>
            </div>
          </header>

          {/* Main Scrollable Corbel Workspace */}
          <main
            ref={mainRef}
            className="cb-scroll min-w-0 flex-1 px-4 pb-[118px] sm:px-6 lg:overflow-y-auto lg:pr-7 lg:pb-10 lg:pl-[104px]"
          >
            {/* Dynamic Masked RiseTitle + Live Pulsing Odometer Pill */}
            <div className="mb-5 flex min-h-11 flex-wrap items-center gap-x-5 gap-y-3 max-md:mb-4">
              <CorbelRiseTitle key={tab} text={VIEW_TITLES[tab]} />

              <div
                className="ml-auto inline-flex h-[34px] items-center gap-[7px] rounded-full bg-[var(--cb-mint)] pr-[13px] pl-3 text-[13px] font-semibold text-[#14202a] shadow-[inset_0_0_0_1px_var(--cb-line)]"
                title="Clientes nuevos o con mensajes sin leer"
              >
                <span
                  className="cb-ping relative h-[7px] w-[7px] rounded-full bg-current"
                  aria-hidden="true"
                />
                <CorbelOdometer value={pendingClients.length} />
                <span className="font-medium max-sm:hidden">pendientes</span>
              </div>
            </div>

            {loading || !data ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="cb-pane h-[120px] animate-pulse" />
                <div className="cb-pane h-[120px] animate-pulse" />
                <div className="cb-pane h-[120px] animate-pulse" />
              </div>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={tab}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                >
                  {/* VIEW 1 (DEFAULT): CLIENTES & CHAT + ONLY THE 3 ESSENTIAL METRICS */}
                  {tab === "clients" && (
                    <div className="space-y-4">
                      {/* Strictly ONLY 3 necessary KPI tiles (zero filler analytics) */}
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                        <CorbelKpiTile
                          i={0}
                          tone="coral"
                          label="Por responder"
                          value={pendingClients.length}
                          subText={
                            totalUnread > 0 ? `${totalUnread} msg sin leer` : "Solicitudes nuevas"
                          }
                          actionLabel="Filtrar nuevos"
                          onClick={() => setClientFilter("new")}
                        />
                        <CorbelKpiTile
                          i={1}
                          tone="mint"
                          label="Adelanto confirmado"
                          value={paidCount}
                          subText="WhatsApp desbloqueado"
                          actionLabel="Ver activos"
                          onClick={() => setClientFilter("paid")}
                        />
                        <CorbelKpiTile
                          i={2}
                          tone="sky"
                          label="Piezas publicadas"
                          value={publishedCount}
                          subText={activeHeroVideo ? "Showreel activo" : "En tu portafolio"}
                          actionLabel="Gestionar portafolio"
                          onClick={() => go("projects")}
                        />
                      </div>

                      {/* Filter Bar */}
                      <CorbelLand i={1} className="flex flex-wrap items-center justify-between gap-3">
                        <CorbelSegmented<ClientFilter>
                          label="Filtrar solicitudes"
                          value={clientFilter}
                          onChange={setClientFilter}
                          counts={{
                            all: data.bookings.length,
                            paid: paidCount,
                          }}
                          items={[
                            { id: "all", label: "Todos" },
                            { id: "new", label: "Nuevos" },
                            { id: "paid", label: "Adelanto OK" },
                            { id: "archived", label: "Archivados" },
                          ]}
                        />

                        <div className="relative w-full sm:w-72">
                          <Search
                            className="cb-faint pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2"
                            aria-hidden="true"
                          />
                          <input
                            value={clientQuery}
                            onChange={(e) => setClientQuery(e.target.value)}
                            placeholder="Buscar nombre, WhatsApp o plan…"
                            className="cb-input h-9 rounded-full pr-3 pl-9 text-xs"
                          />
                        </div>
                      </CorbelLand>

                      {/* Split-Pane Client Dossier + Live Chat */}
                      <CorbelLand
                        i={2}
                        className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]"
                      >
                        {/* Left List */}
                        <div className="cb-pane overflow-hidden">
                          <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-4 py-3.5">
                            <span className="text-xs font-bold">
                              Solicitudes ({filteredBookings.length})
                            </span>
                            {totalUnread > 0 && (
                              <span className="rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--cb-primary-ink)]">
                                {totalUnread} sin leer
                              </span>
                            )}
                          </div>

                          <div className="cb-scroll max-h-[560px] divide-y divide-[var(--cb-line)] overflow-y-auto">
                            {filteredBookings.length === 0 ? (
                              <div className="p-8 text-center">
                                <MessageSquareText
                                  className="cb-faint mx-auto mb-2.5 h-7 w-7 opacity-50"
                                  aria-hidden="true"
                                />
                                <p className="m-0 text-sm font-bold">
                                  Sin solicitudes en esta vista
                                </p>
                                <p className="cb-muted mt-1 mb-0 text-xs leading-relaxed">
                                  Cuando alguien agende reunión o pida cotización rápida, sus datos y chat privado llegarán aquí al instante.
                                </p>
                              </div>
                            ) : (
                              filteredBookings.map((b) => {
                                const active = b.id === activeBookingId;
                                return (
                                  <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => setActiveBookingId(b.id)}
                                    className={`flex w-full cursor-pointer items-start gap-3 border-0 px-4 py-3.5 text-left text-[var(--cb-text)] transition-colors ${
                                      active
                                        ? "bg-[var(--cb-glass-3)]"
                                        : "bg-transparent hover:bg-[var(--cb-surface-2)]"
                                    }`}
                                  >
                                    <CorbelAvatar
                                      initials={initialsOf(b.client_name)}
                                      hue={hueOf(b.client_name)}
                                      size={36}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-[13.5px] font-bold">
                                          {b.client_name}
                                        </span>
                                        <span
                                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                            b.payment_confirmed
                                              ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                                              : "cb-well cb-muted"
                                          }`}
                                        >
                                          {b.payment_confirmed ? "WhatsApp ON" : "Chat"}
                                        </span>
                                      </div>
                                      <span className="cb-muted block truncate text-xs">
                                        {b.client_contact}
                                      </span>
                                      <div className="cb-faint mt-1 flex items-center justify-between gap-2 text-[11px]">
                                        <span className="truncate font-semibold text-[var(--cb-primary-ink)]">
                                          {b.plan_name || b.service_interest}
                                        </span>
                                        <span className="shrink-0">
                                          {b.requested_date}
                                        </span>
                                      </div>
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {/* Right Full Client Dossier + Live Chat */}
                        {activeBooking ? (
                          <div className="cb-pane flex min-h-[540px] flex-col overflow-hidden">
                            <div className="space-y-3.5 border-b border-[var(--cb-line)] p-4 sm:p-5">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <CorbelAvatar
                                    initials={initialsOf(activeBooking.client_name)}
                                    hue={hueOf(activeBooking.client_name)}
                                    size={42}
                                  />
                                  <div className="min-w-0">
                                    <h2 className="m-0 text-base font-bold">
                                      {activeBooking.client_name}
                                    </h2>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                                      <span className="cb-muted inline-flex items-center gap-1.5 font-medium">
                                        <Phone
                                          className="h-3.5 w-3.5 text-[var(--cb-primary)]"
                                          aria-hidden="true"
                                        />
                                        {activeBooking.client_contact}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          copyText(
                                            `contact-${activeBooking.id}`,
                                            activeBooking.client_contact,
                                            "Contacto"
                                          )
                                        }
                                        className="cb-btn h-6 px-2.5 text-[11px]"
                                      >
                                        {copiedKey === `contact-${activeBooking.id}` ? (
                                          <Check className="h-3 w-3 text-[var(--cb-up)]" />
                                        ) : (
                                          <Copy className="h-3 w-3" />
                                        )}
                                        Copiar
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    aria-label="Estado de la solicitud"
                                    value={activeBooking.status}
                                    onChange={(e) =>
                                      handleBookingPatch(activeBooking.id, {
                                        status: e.target.value as BookingStatus,
                                      })
                                    }
                                    className="cb-input h-9 w-auto rounded-full px-3 text-xs font-semibold"
                                  >
                                    <option value="new">Nueva</option>
                                    <option value="confirmed">Confirmada</option>
                                    <option value="completed">Completada</option>
                                    <option value="archived">Archivada</option>
                                  </select>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleBookingPatch(activeBooking.id, {
                                        payment_confirmed: !activeBooking.payment_confirmed,
                                      })
                                    }
                                    className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-0 px-3.5 text-xs font-bold transition-colors ${
                                      activeBooking.payment_confirmed
                                        ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                                        : "bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]"
                                    }`}
                                  >
                                    {activeBooking.payment_confirmed ? (
                                      <>
                                        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                                        Adelanto OK
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                        Confirmar adelanto
                                      </>
                                    )}
                                  </button>

                                  {activeBooking.gcal_sync_status === "synced" ? (
                                    <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--cb-up-soft)] px-3 text-xs font-bold text-[var(--cb-up)]">
                                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                      En Google Calendar
                                    </span>
                                  ) : /^\d{4}-\d{2}-\d{2}$/.test(activeBooking.requested_date) ? (
                                    <button
                                      type="button"
                                      disabled={gcalSyncingId === activeBooking.id}
                                      onClick={() => handleSyncBookingToGcal(activeBooking.id)}
                                      className="cb-btn cb-btn-sm"
                                      title="Enviar esta cita a tu Google Calendar"
                                    >
                                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                      {gcalSyncingId === activeBooking.id
                                        ? "Sincronizando…"
                                        : "Enviar a Google Calendar"}
                                    </button>
                                  ) : null}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const url = `${window.location.origin}/cita/${activeBooking.id}?k=${activeBooking.access_token}`;
                                      copyText(`link-${activeBooking.id}`, url, "Enlace de sala");
                                    }}
                                    className="cb-btn cb-btn-sm"
                                  >
                                    <Copy className="h-3 w-3" />
                                    Enlace sala
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDelete({
                                        kind: "booking",
                                        id: activeBooking.id,
                                        title: activeBooking.client_name,
                                      })
                                    }
                                    title="Eliminar datos del cliente (Habeas Data)"
                                    aria-label="Eliminar datos del cliente (Habeas Data)"
                                    className="cb-btn cb-btn-ghost cb-btn-sm text-[var(--cb-down)]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>

                              <dl className="cb-well m-0 grid grid-cols-2 gap-3 rounded-2xl p-3.5 text-xs sm:grid-cols-4">
                                <div>
                                  <dt className="cb-faint text-[11px]">Fecha / Hora</dt>
                                  <dd className="m-0 mt-0.5 font-bold">
                                    {activeBooking.requested_date} ({activeBooking.requested_slot})
                                  </dd>
                                </div>
                                <div>
                                  <dt className="cb-faint text-[11px]">Modalidad</dt>
                                  <dd className="m-0 mt-0.5 font-bold">
                                    {activeBooking.meeting_mode === "in_person"
                                      ? "Presencial"
                                      : "Videollamada"}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="cb-faint text-[11px]">Interés / Plan</dt>
                                  <dd className="m-0 mt-0.5 font-bold text-[var(--cb-primary-ink)]">
                                    {activeBooking.plan_name || activeBooking.service_interest}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="cb-faint text-[11px]">Presupuesto</dt>
                                  <dd className="m-0 mt-0.5 font-bold">
                                    {activeBooking.budget_range || "Por definir"}
                                  </dd>
                                </div>
                              </dl>
                            </div>

                            {/* Chat Messages */}
                            <div className="cb-scroll flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                              {loadingMsgs ? (
                                <p className="cb-muted text-center text-xs">
                                  Cargando conversación…
                                </p>
                              ) : (
                                messages.map((m) => {
                                  const mine = m.sender === "studio";
                                  return (
                                    <div
                                      key={m.id}
                                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                                    >
                                      <div
                                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                                          mine
                                            ? "rounded-tr-sm bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                                            : "cb-well rounded-tl-sm"
                                        }`}
                                      >
                                        <div className="mb-1 text-[10px] font-bold opacity-70">
                                          {mine ? "Tú (Johelo Studio)" : activeBooking.client_name}
                                        </div>
                                        <p className="m-0 whitespace-pre-wrap break-words">
                                          {m.body}
                                        </p>
                                        {m.links.length > 0 && (
                                          <div className="mt-2 space-y-2">
                                            {m.links.map((lk, idx) => (
                                              <InlineLinkPreview
                                                key={`${m.id}-${idx}`}
                                                link={lk}
                                              />
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                              <div ref={chatEndRef} />
                            </div>

                            <form
                              onSubmit={handleSendReply}
                              className="flex items-end gap-2 border-t border-[var(--cb-line)] p-3.5"
                            >
                              <textarea
                                rows={2}
                                value={replyDraft}
                                onChange={(e) => setReplyDraft(e.target.value)}
                                placeholder="Responde al cliente o pega enlaces de referencia…"
                                className="cb-textarea flex-1 resize-none text-xs"
                              />
                              <button
                                type="submit"
                                disabled={sendingReply || !replyDraft.trim()}
                                aria-label="Enviar respuesta"
                                className="cb-btn cb-btn-accent h-10 w-10 shrink-0 p-0"
                              >
                                <Send className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </form>
                          </div>
                        ) : (
                          <div className="cb-pane flex min-h-[380px] flex-col items-center justify-center gap-2 p-8 text-center">
                            <Users className="cb-faint h-8 w-8 opacity-45" aria-hidden="true" />
                            <p className="m-0 text-sm font-bold">
                              Selecciona un cliente a la izquierda
                            </p>
                            <p className="cb-muted m-0 max-w-xs text-xs">
                              Aquí verás su contacto directo, horario, presupuesto, enlace de sala y chat en vivo.
                            </p>
                          </div>
                        )}
                      </CorbelLand>
                    </div>
                  )}

                  {/* VIEW 2: PORTAFOLIO & REELS + DEDICATED SHOWREEL MANAGER */}
                  {tab === "projects" && (
                    <div className="space-y-4">
                      {/* DEDICATED SHOWREEL DEL HERO CARD (1-click Cambiar / Subir / Quitar video!) */}
                      <CorbelLand i={0} className="cb-pane p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-[var(--cb-primary-soft)] text-[var(--cb-primary)]">
                              <Play size={18} fill="currentColor" aria-hidden="true" />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="m-0 text-sm font-bold">Showreel del Hero (Portada)</h2>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                    activeHeroVideo
                                      ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                                      : "cb-well cb-muted"
                                  }`}
                                >
                                  {activeHeroVideo ? "Video activo" : "Usando portadas"}
                                </span>
                              </div>
                              <p className="cb-muted m-0 mt-0.5 text-xs">
                                {activeHeroVideo
                                  ? `Reproduciendo: ${
                                      parsedActiveHero?.kind === "youtube"
                                        ? "YouTube No listado"
                                        : "Video directo"
                                    } · Puedes cambiar el enlace o quitarlo cuando quieras.`
                                  : "Pega un enlace de YouTube No listado, Cloudinary o sube un MP4 corto (6 a 8s)."}
                              </p>
                            </div>
                          </div>

                          {activeHeroVideo && (
                            <button
                              type="button"
                              disabled={savingHeroReel}
                              onClick={() => handleSaveHeroReelUrl("")}
                              className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-[var(--cb-down-soft)] px-3.5 text-xs font-bold text-[var(--cb-down)] transition-opacity hover:opacity-90"
                            >
                              <Trash2 size={13} aria-hidden="true" />
                              Quitar video del Showreel
                            </button>
                          )}
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center gap-2">
                          <input
                            value={heroUrlDraft}
                            onChange={(e) => setHeroUrlDraft(e.target.value)}
                            placeholder="Pega enlace YouTube No listado, Cloudinary o MP4…"
                            className="cb-input min-w-[220px] flex-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={savingHeroReel || heroUrlDraft.trim() === (data.settings.hero_video_url || "").trim()}
                            onClick={() => handleSaveHeroReelUrl(heroUrlDraft)}
                            className="cb-btn cb-btn-ink cb-btn-sm"
                          >
                            <Save size={13} aria-hidden="true" />
                            {savingHeroReel ? "Guardando…" : "Aplicar al Hero"}
                          </button>
                          <label className="cb-btn cb-btn-accent cb-btn-sm cursor-pointer">
                            <CloudUpload size={14} aria-hidden="true" />
                            <span>
                              {uploadingHeroReel ? `Subiendo ${heroReelPct}%` : "Subir MP4"}
                            </span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm"
                              className="hidden"
                              onChange={(e) => handleUploadHeroReel(e.target.files?.[0])}
                            />
                          </label>
                        </div>

                        {heroVideoStatus && (
                          <p
                            className={`mt-2.5 mb-0 rounded-xl px-3 py-2 text-[11.5px] font-semibold ${
                              heroVideoStatus.kind === "warn"
                                ? "bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]"
                                : "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                            }`}
                          >
                            {heroVideoStatus.msg}
                          </p>
                        )}
                      </CorbelLand>

                      {/* External Video Cloud Strip + Primary Add Action */}
                      <CorbelLand
                        i={1}
                        className="cb-pane flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              cloudinaryConnected
                                ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                                : "bg-[var(--cb-primary-soft)] text-[var(--cb-primary)]"
                            }`}
                          >
                            <Cloud className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="text-xs">
                            <span className="block font-bold">
                              {cloudinaryConnected
                                ? `Cloudinary activo (${data.settings.cloudinary_cloud}) · 0 KB en tu web`
                                : "Almacenamiento externo de videos (0 KB en tu web)"}
                            </span>
                            <span className="cb-muted">
                              {cloudinaryConnected
                                ? "Sube tus Reels directo al CDN externo o pega enlaces de YouTube No listados."
                                : "Conecta Cloudinary gratis en Ajustes para subir directo, o pega YouTube No listado."}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!cloudinaryConnected && (
                            <button
                              type="button"
                              onClick={() => go("settings")}
                              className="cb-btn cb-btn-sm"
                            >
                              Conectar nube gratis
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={openNewProjectDrawer}
                            className="cb-btn cb-btn-accent cb-btn-sm"
                          >
                            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Subir proyecto o reel
                          </button>
                        </div>
                      </CorbelLand>

                      {/* Filters Toolbar */}
                      <CorbelLand
                        i={2}
                        className="flex flex-wrap items-center justify-between gap-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              ["all", `Todos (${data.projects.length})`],
                              ["video", "Video & Reels"],
                              ["web", "Web"],
                              ["identity", "Identidad"],
                              ["packaging", "Empaques"],
                            ] as const
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setProjCatFilter(id)}
                              className={`cb-btn cb-btn-sm ${
                                projCatFilter === id ? "cb-btn-ink" : ""
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Filtrar por ubicación en la web"
                            value={projPlaceFilter}
                            onChange={(e) => setProjPlaceFilter(e.target.value as PlacementFilter)}
                            className="cb-input h-9 w-auto rounded-full px-3.5 text-xs font-semibold"
                          >
                            <option value="all">Todas las secciones</option>
                            <option value="hero">En Showreel Hero</option>
                            <option value="carousel">En Capítulos</option>
                            <option value="marquee">En Túnel Líquido</option>
                          </select>

                          <div className="relative w-52">
                            <Search
                              className="cb-faint pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                              aria-hidden="true"
                            />
                            <input
                              value={projQuery}
                              onChange={(e) => setProjQuery(e.target.value)}
                              placeholder="Buscar proyecto…"
                              className="cb-input h-9 rounded-full pr-3 pl-8 text-xs"
                            />
                          </div>
                        </div>
                      </CorbelLand>

                      {/* Corbel Glass Projects Grid */}
                      <CorbelLand
                        i={3}
                        className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3"
                      >
                        {filteredProjects.map((p) => {
                          const hidden = p.published === 0;
                          return (
                            <article
                              key={p.id}
                              className={`cb-pane flex flex-col gap-3 p-4 transition-opacity ${
                                hidden ? "opacity-55" : ""
                              }`}
                            >
                              <div className="flex gap-3.5">
                                <div className="cb-well relative h-20 w-24 flex-none overflow-hidden rounded-2xl">
                                  <img
                                    src={p.cover_image_sm || p.cover_image}
                                    alt={p.title_es}
                                    onError={(e) => {
                                      const el = e.currentTarget;
                                      if (!el.dataset.fb) {
                                        el.dataset.fb = "1";
                                        el.src = "/media/projects/ciclico-video.webp";
                                      }
                                    }}
                                    className="h-full w-full object-cover"
                                  />
                                  {p.video_url && (
                                    <span className="absolute right-1 bottom-1 rounded bg-[#ff6a00] px-1.5 py-0.5 text-[10px] font-bold text-[#0e0c0a]">
                                      {p.video_aspect === "9:16" ? "9:16" : "Video"}
                                    </span>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <span className="text-[11px] font-bold text-[var(--cb-primary-ink)]">
                                    {CATEGORY_LABELS[p.category]}
                                  </span>
                                  <h3 className="m-0 mt-0.5 line-clamp-2 text-sm leading-snug font-bold">
                                    {p.title_es}
                                  </h3>
                                  <p className="cb-muted m-0 mt-0.5 truncate text-xs">
                                    {p.client_name}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                                {p.show_in_hero !== 0 && (
                                  <span className="cb-well inline-flex items-center gap-1 rounded-full px-2.5 py-0.5">
                                    <Film className="h-3 w-3 text-[var(--cb-primary)]" />
                                    Hero
                                  </span>
                                )}
                                {p.show_in_carousel !== 0 && (
                                  <span className="cb-well inline-flex items-center gap-1 rounded-full px-2.5 py-0.5">
                                    <Layers className="h-3 w-3 text-[var(--cb-primary)]" />
                                    Portafolio
                                  </span>
                                )}
                                {p.show_in_marquee !== 0 && (
                                  <span className="cb-well inline-flex items-center gap-1 rounded-full px-2.5 py-0.5">
                                    <Sparkles className="h-3 w-3 text-[var(--cb-primary)]" />
                                    Túnel
                                  </span>
                                )}
                              </div>

                              <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--cb-line)] pt-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleProjectPublished(p)}
                                  className="cb-btn cb-btn-ghost cb-btn-sm px-2 text-xs"
                                >
                                  {hidden ? (
                                    <>
                                      <EyeOff className="h-3.5 w-3.5" />
                                      Oculto
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="h-3.5 w-3.5 text-[var(--cb-up)]" />
                                      Visible
                                    </>
                                  )}
                                </button>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingProject({ isNew: false, data: p })}
                                    className="cb-btn cb-btn-sm"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Eliminar ${p.title_es}`}
                                    onClick={() =>
                                      setConfirmDelete({
                                        kind: "project",
                                        id: p.id,
                                        title: p.title_es,
                                      })
                                    }
                                    className="cb-btn cb-btn-ghost h-8 w-8 p-0 hover:!text-[var(--cb-down)]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </CorbelLand>
                    </div>
                  )}

                  {/* VIEW 3: PLANES & AGENDA */}
                  {tab === "plans_calendar" && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <CorbelSegmented<"plans" | "services" | "calendar">
                          label="Sección de planes, servicios individuales o agenda"
                          value={subTab}
                          onChange={setSubTab}
                          items={[
                            { id: "plans", label: "Planes (COP / USD)" },
                            { id: "services", label: "Servicios individuales" },
                            { id: "calendar", label: "Disponibilidad calendario" },
                          ]}
                        />

                        {subTab === "plans" && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPlan({
                                sort_order: data.plans.length + 1,
                                billing_kind: "one_time",
                                is_popular: 0,
                                published: 1,
                                name_es: "",
                                name_en: "",
                                desc_es: "",
                                desc_en: "",
                                price_cop: 950000,
                                price_usd: 270,
                                period_es: "pago único aprox.",
                                period_en: "approx. one-time",
                                features_es_text: "",
                                features_en_text: "",
                              })
                            }
                            className="cb-btn cb-btn-accent cb-btn-sm"
                          >
                            <Plus className="h-4 w-4" />
                            Nuevo plan
                          </button>
                        )}

                        {subTab === "services" && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingService({
                                sort_order: data.services.length + 1,
                                is_primary: 0,
                                category: "video",
                                title_es: "",
                                title_en: "",
                                note_es: "",
                                note_en: "",
                                price_hint_es: "Desde $220.000 COP",
                                price_hint_en: "From $60 USD",
                              })
                            }
                            className="cb-btn cb-btn-accent cb-btn-sm"
                          >
                            <Plus className="h-4 w-4" />
                            Nuevo servicio
                          </button>
                        )}
                      </div>

                      {subTab === "plans" ? (
                        <div className="space-y-4">
                          {editingPlan && (
                            <form
                              onSubmit={handleSavePlan}
                              className="cb-pane space-y-3 p-5"
                            >
                              <div className="flex items-center justify-between">
                                <h3 className="m-0 text-sm font-bold">
                                  {editingPlan.id ? "Editar plan" : "Crear plan"}
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => setEditingPlan(null)}
                                  className="cb-btn cb-btn-ghost cb-btn-sm"
                                >
                                  Cancelar
                                </button>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <input
                                  required
                                  placeholder="Nombre del plan (ES)"
                                  value={editingPlan.name_es}
                                  onChange={(e) =>
                                    setEditingPlan({ ...editingPlan, name_es: e.target.value })
                                  }
                                  className="cb-input"
                                />
                                <input
                                  placeholder="Name (EN)"
                                  value={editingPlan.name_en}
                                  onChange={(e) =>
                                    setEditingPlan({ ...editingPlan, name_en: e.target.value })
                                  }
                                  className="cb-input"
                                />
                                <select
                                  value={editingPlan.billing_kind}
                                  onChange={(e) =>
                                    setEditingPlan({
                                      ...editingPlan,
                                      billing_kind: e.target.value as PlanBillingKind,
                                    })
                                  }
                                  className="cb-input"
                                >
                                  <option value="one_time">Pago único (Web / Marca)</option>
                                  <option value="monthly">Mensual (Videos)</option>
                                </select>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <input
                                  type="number"
                                  required
                                  placeholder="Precio COP"
                                  value={editingPlan.price_cop}
                                  onChange={(e) =>
                                    setEditingPlan({
                                      ...editingPlan,
                                      price_cop: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="cb-input"
                                />
                                <input
                                  type="number"
                                  required
                                  placeholder="Precio USD"
                                  value={editingPlan.price_usd}
                                  onChange={(e) =>
                                    setEditingPlan({
                                      ...editingPlan,
                                      price_usd: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="cb-input"
                                />
                                <label className="cb-well flex h-10 cursor-pointer items-center gap-2 rounded-[14px] px-3 text-xs font-semibold">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(editingPlan.is_popular)}
                                    onChange={(e) =>
                                      setEditingPlan({
                                        ...editingPlan,
                                        is_popular: e.target.checked ? 1 : 0,
                                      })
                                    }
                                    className="h-4 w-4 accent-[var(--cb-primary)]"
                                  />
                                  Destacar «Más elegido»
                                </label>
                              </div>

                              <textarea
                                rows={2}
                                placeholder="Descripción corta (ES)"
                                value={editingPlan.desc_es}
                                onChange={(e) =>
                                  setEditingPlan({ ...editingPlan, desc_es: e.target.value })
                                }
                                className="cb-textarea"
                              />

                              <textarea
                                rows={4}
                                placeholder="Beneficios incluidos (uno por línea)"
                                value={editingPlan.features_es_text}
                                onChange={(e) =>
                                  setEditingPlan({
                                    ...editingPlan,
                                    features_es_text: e.target.value,
                                  })
                                }
                                className="cb-textarea"
                              />

                              <button type="submit" className="cb-btn cb-btn-ink">
                                <Save className="h-3.5 w-3.5" />
                                Guardar plan
                              </button>
                            </form>
                          )}

                          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                            {data.plans.map((pl) => (
                              <div
                                key={pl.id}
                                className="cb-pane flex flex-col justify-between p-5"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="cb-muted text-[11px] font-bold uppercase">
                                      {pl.billing_kind === "monthly" ? "Mensual" : "Pago único"}
                                    </span>
                                    {pl.is_popular === 1 && (
                                      <span className="rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--cb-primary-ink)]">
                                        Más elegido
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="m-0 mt-1 text-base font-bold">{pl.name_es}</h3>
                                  <p className="mt-1 mb-0 text-sm font-bold">
                                    ${pl.price_cop.toLocaleString("es-CO")} COP · ${pl.price_usd} USD
                                  </p>
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-[var(--cb-line)] pt-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingPlan({
                                        ...pl,
                                        features_es_text: pl.features_es.join("\n"),
                                        features_en_text: pl.features_en.join("\n"),
                                      })
                                    }
                                    className="cb-btn cb-btn-sm"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Eliminar ${pl.name_es}`}
                                    onClick={() =>
                                      setConfirmDelete({
                                        kind: "plan",
                                        id: pl.id,
                                        title: pl.name_es,
                                      })
                                    }
                                    className="cb-btn cb-btn-ghost h-8 w-8 p-0 hover:!text-[var(--cb-down)]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : subTab === "services" ? (
                        <div className="space-y-4">
                          {editingService && (
                            <form
                              onSubmit={handleSaveService}
                              className="cb-pane space-y-3 p-5"
                            >
                              <div className="flex items-center justify-between">
                                <h3 className="m-0 text-sm font-bold">
                                  {editingService.id
                                    ? "Editar servicio individual"
                                    : "Crear servicio individual"}
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => setEditingService(null)}
                                  className="cb-btn cb-btn-ghost cb-btn-sm"
                                >
                                  Cancelar
                                </button>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <input
                                  required
                                  placeholder="Nombre del servicio (ES)"
                                  value={editingService.title_es}
                                  onChange={(e) =>
                                    setEditingService({
                                      ...editingService,
                                      title_es: e.target.value,
                                    })
                                  }
                                  className="cb-input"
                                />
                                <input
                                  placeholder="Service title (EN)"
                                  value={editingService.title_en}
                                  onChange={(e) =>
                                    setEditingService({
                                      ...editingService,
                                      title_en: e.target.value,
                                    })
                                  }
                                  className="cb-input"
                                />
                                <select
                                  value={editingService.category}
                                  onChange={(e) =>
                                    setEditingService({
                                      ...editingService,
                                      category: e.target.value as ProjectCategory,
                                    })
                                  }
                                  className="cb-input"
                                >
                                  <option value="web">Web</option>
                                  <option value="video">Video &amp; Reels</option>
                                  <option value="identity">Identidad</option>
                                  <option value="packaging">Empaques / Impresos</option>
                                </select>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <input
                                  required
                                  placeholder="Precio guía ES (ej. Desde $220.000 COP)"
                                  value={editingService.price_hint_es}
                                  onChange={(e) =>
                                    setEditingService({
                                      ...editingService,
                                      price_hint_es: e.target.value,
                                    })
                                  }
                                  className="cb-input"
                                />
                                <input
                                  placeholder="Price hint EN (e.g. From $60 USD)"
                                  value={editingService.price_hint_en}
                                  onChange={(e) =>
                                    setEditingService({
                                      ...editingService,
                                      price_hint_en: e.target.value,
                                    })
                                  }
                                  className="cb-input"
                                />
                                <div className="flex items-center gap-2">
                                  <input
                                    type="number"
                                    min={1}
                                    placeholder="Orden"
                                    title="Orden de aparición"
                                    value={editingService.sort_order}
                                    onChange={(e) =>
                                      setEditingService({
                                        ...editingService,
                                        sort_order: Number(e.target.value) || 1,
                                      })
                                    }
                                    className="cb-input w-20"
                                  />
                                  <label className="cb-well flex h-10 flex-1 cursor-pointer items-center gap-2 rounded-[14px] px-3 text-xs font-semibold">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(editingService.is_primary)}
                                      onChange={(e) =>
                                        setEditingService({
                                          ...editingService,
                                          is_primary: e.target.checked ? 1 : 0,
                                        })
                                      }
                                      className="h-4 w-4 accent-[var(--cb-primary)]"
                                    />
                                    Servicio estrella
                                  </label>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <textarea
                                  rows={2}
                                  placeholder="Qué incluye / descripción corta (ES)"
                                  value={editingService.note_es}
                                  onChange={(e) =>
                                    setEditingService({
                                      ...editingService,
                                      note_es: e.target.value,
                                    })
                                  }
                                  className="cb-textarea"
                                />
                                <textarea
                                  rows={2}
                                  placeholder="Short description (EN — opcional)"
                                  value={editingService.note_en}
                                  onChange={(e) =>
                                    setEditingService({
                                      ...editingService,
                                      note_en: e.target.value,
                                    })
                                  }
                                  className="cb-textarea"
                                />
                              </div>

                              <button type="submit" className="cb-btn cb-btn-ink">
                                <Save className="h-3.5 w-3.5" />
                                Guardar servicio individual
                              </button>
                            </form>
                          )}

                          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                            {data.services.map((srv) => (
                              <div
                                key={srv.id}
                                className="cb-pane flex flex-col justify-between p-5"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="cb-muted text-[11px] font-bold uppercase">
                                      {CATEGORY_LABELS[srv.category] || srv.category}
                                    </span>
                                    {srv.is_primary === 1 && (
                                      <span className="rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--cb-primary-ink)]">
                                        Estrella
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="m-0 mt-1 text-base font-bold">{srv.title_es}</h3>
                                  <p className="mt-1 mb-0 text-sm font-bold text-[var(--cb-primary-ink)]">
                                    {srv.price_hint_es || "A cotizar"}
                                  </p>
                                  {srv.note_es && (
                                    <p className="cb-muted mt-2 mb-0 line-clamp-2 text-xs leading-relaxed">
                                      {srv.note_es}
                                    </p>
                                  )}
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-[var(--cb-line)] pt-3">
                                  <button
                                    type="button"
                                    onClick={() => setEditingService({ ...srv })}
                                    className="cb-btn cb-btn-sm"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Eliminar ${srv.title_es}`}
                                    onClick={() =>
                                      setConfirmDelete({
                                        kind: "service",
                                        id: srv.id,
                                        title: srv.title_es,
                                      })
                                    }
                                    className="cb-btn cb-btn-ghost h-8 w-8 p-0 hover:!text-[var(--cb-down)]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <JoheloEventManager
                          availability={data.availability}
                          bookings={data.bookings}
                          studioEvents={data.studioEvents || []}
                          selectedDate={selectedDate}
                          onSelectDate={setSelectedDate}
                          availDraft={availDraft}
                          onChangeAvailDraft={setAvailDraft}
                          onSaveAvailability={handleSaveAvailability}
                          onOpenBookingChat={(bookingId) => {
                            setActiveBookingId(bookingId);
                            go("clients");
                          }}
                          onBookingReschedule={handleBookingReschedule}
                          onBookingStatusChange={async (bookingId, status) => {
                            await handleBookingPatch(bookingId, { status });
                          }}
                          onStudioEventSave={handleStudioEventSave}
                          onStudioEventDelete={handleStudioEventDelete}
                        />
                      )}
                    </div>
                  )}

                  {/* VIEW 4: AJUSTES (Apariencia Corbel + Nube Externa + Contacto y Hero + Seguridad) */}
                  {tab === "settings" && (
                    <>
                    <form onSubmit={handleSaveSettings} className="grid max-w-4xl gap-5">
                      {/* Card 1: Corbel Appearance (Theme + 4 Palettes — just like brother's panel!) */}
                      <CorbelLand i={0} className="cb-pane space-y-4 p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <Palette className="h-4 w-4 text-[var(--cb-primary)]" />
                            <h2 className="m-0 text-base font-bold">Apariencia del panel Corbel</h2>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => setThemeTo("light", e.currentTarget)}
                              className={`cb-btn cb-btn-sm ${theme === "light" ? "cb-btn-ink" : ""}`}
                            >
                              <Sun size={14} /> Claro
                            </button>
                            <button
                              type="button"
                              onClick={(e) => setThemeTo("dark", e.currentTarget)}
                              className={`cb-btn cb-btn-sm ${theme === "dark" ? "cb-btn-ink" : ""}`}
                            >
                              <Moon size={14} /> Oscuro
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          {PALETTE_SWATCHES.map((sw) => {
                            const active = palette === sw.id;
                            return (
                              <button
                                key={sw.id}
                                type="button"
                                onClick={() => handlePaletteChange(sw.id)}
                                className={`flex cursor-pointer flex-col gap-2 rounded-2xl border p-3 text-left transition-all ${
                                  active
                                    ? "border-[var(--cb-text)] bg-[var(--cb-glass-3)] shadow-sm"
                                    : "border-[var(--cb-line-2)] bg-transparent hover:bg-[var(--cb-surface-2)]"
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  {sw.colors.map((c, idx) => (
                                    <span
                                      key={idx}
                                      className="h-4 w-4 rounded-full border border-black/15"
                                      style={{ backgroundColor: c }}
                                    />
                                  ))}
                                </div>
                                <span className="text-xs font-bold">{sw.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </CorbelLand>

                      {/* Card 2: External Video Cloud (Cloudinary 0 KB) */}
                      <CorbelLand i={1} className="cb-pane space-y-4 p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="m-0 text-base font-bold">
                              Nube externa de videos (0 KB en tu web)
                            </h2>
                            <p className="cb-muted mt-1 mb-0 max-w-2xl text-xs leading-relaxed">
                              Conecta Cloudinary gratis (sin tarjeta) para subir Reels directo al CDN con portada automática y cero peso en tu web o Cloudflare.
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              cloudinaryConnected
                                ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                                : "bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]"
                            }`}
                          >
                            {cloudinaryConnected ? "Conectado" : "Sin conectar aún"}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Cloudinary Cloud Name
                            </span>
                            <input
                              value={data.settings.cloudinary_cloud || ""}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: {
                                    ...data.settings,
                                    cloudinary_cloud: e.target.value,
                                  },
                                })
                              }
                              placeholder="Ej: dxy8johelo"
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Unsigned Upload Preset
                            </span>
                            <input
                              value={data.settings.cloudinary_preset || ""}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: {
                                    ...data.settings,
                                    cloudinary_preset: e.target.value,
                                  },
                                })
                              }
                              placeholder="Ej: johelo_reels"
                              className="cb-input"
                            />
                          </label>
                        </div>

                        <div className="cb-well space-y-2.5 rounded-2xl p-4 text-xs leading-relaxed">
                          <p className="m-0 font-bold">
                            Multi-nube incluido (0 KB en tu servidor · listo para vender a clientes):
                          </p>
                          <ul className="cb-muted m-0 list-disc space-y-1.5 pl-5">
                            <li>
                              <strong>Cloudinary (subida directa aquí arriba):</strong> ideal para
                              portadas rápidas y Reels <code>&lt; 100 MB</code> con autoplay fluido
                              y miniatura automática (<em>Settings → Upload → Unsigned preset</em>).
                            </li>
                            <li>
                              <strong>Google Drive (2 TB / 5 TB sin límite de peso):</strong> sube
                              cualquier video 4K a tu Drive, dale{" "}
                              <em>Compartir → Cualquier persona con el enlace</em> y pega la URL en{" "}
                              <strong>Portafolio &amp; Reels</strong> (detecta el reproductor y la
                              miniatura automáticamente).
                            </li>
                            <li>
                              <strong>YouTube No listado / Vimeo / Bunny Stream:</strong> pega el
                              enlace en cualquier proyecto para streaming 4K ilimitado gratis.
                            </li>
                          </ul>
                        </div>
                      </CorbelLand>

                      {/* Card 3: Google Calendar Automatic Sync (Apps Script Bridge — $0, never expires!) */}
                      <CorbelLand i={2} className="cb-pane space-y-4 p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]">
                              <Calendar className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                              <h2 className="m-0 text-base font-bold">
                                Google Calendar automático ($0 · Nunca vence)
                              </h2>
                              <p className="cb-muted m-0 mt-0.5 text-xs leading-relaxed">
                                Cada cita que agenden en <code>johelostudio.com/agendar</code> se
                                guarda sola en tu Google Calendar personal con recordatorios (30 y
                                10 min antes) y se borra si la eliminas aquí.
                              </p>
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              Boolean(
                                data.settings.gcal_webhook_url?.trim() &&
                                  data.settings.gcal_webhook_secret?.trim()
                              )
                                ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                                : "bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]"
                            }`}
                          >
                            {Boolean(
                              data.settings.gcal_webhook_url?.trim() &&
                                data.settings.gcal_webhook_secret?.trim()
                            )
                              ? "Configurado"
                              : "Sin conectar aún"}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              URL de tu Web App (Google Apps Script)
                            </span>
                            <input
                              value={data.settings.gcal_webhook_url || ""}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: {
                                    ...data.settings,
                                    gcal_webhook_url: e.target.value,
                                  },
                                })
                              }
                              placeholder="https://script.google.com/macros/s/.../exec"
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Token secreto compartido
                            </span>
                            <div className="flex gap-2">
                              <input
                                value={data.settings.gcal_webhook_secret || ""}
                                onChange={(e) =>
                                  setData({
                                    ...data,
                                    settings: {
                                      ...data.settings,
                                      gcal_webhook_secret: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Pulsa Generar token →"
                                className="cb-input flex-1"
                              />
                              <button
                                type="button"
                                onClick={handleGenerateGcalSecret}
                                className="cb-btn cb-btn-sm shrink-0"
                              >
                                Generar
                              </button>
                            </div>
                          </label>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={gcalTesting}
                            onClick={handleTestAndSaveGcal}
                            className="cb-btn cb-btn-accent cb-btn-sm"
                          >
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {gcalTesting ? "Probando conexión…" : "Guardar y probar conexión"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowGcalGuide((v) => !v)}
                            className="cb-btn cb-btn-sm"
                          >
                            {showGcalGuide
                              ? "Ocultar guía y código"
                              : "Ver código y pasos (2 min)"}
                          </button>
                        </div>

                        {gcalTestResult && (
                          <p
                            className={`m-0 rounded-xl px-3 py-2 text-xs font-bold ${
                              gcalTestResult.ok
                                ? "bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                                : "bg-[var(--cb-down-soft)] text-[var(--cb-down)]"
                            }`}
                          >
                            {gcalTestResult.msg}
                          </p>
                        )}

                        {showGcalGuide && (
                          <div className="cb-well space-y-3 rounded-2xl p-4 text-xs">
                            <ol className="cb-muted m-0 list-decimal space-y-1.5 pl-5 leading-relaxed">
                              <li>
                                Pulsa <strong>Generar</strong> arriba (si aún no tienes token) y
                                luego <strong>Copiar código</strong> abajo.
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
                                con tu cuenta <strong>johelo156@gmail.com</strong> →{" "}
                                <strong>Nuevo proyecto</strong> → borra lo que aparece y pega este
                                código.
                              </li>
                              <li>
                                Pulsa <strong>Implementar → Nueva implementación</strong> → tipo{" "}
                                <strong>Aplicación web</strong> → Ejecutar como:{" "}
                                <strong>Yo</strong> → Quién tiene acceso:{" "}
                                <strong>Cualquier persona</strong> → <strong>Implementar</strong> y
                                autoriza tu calendario.
                              </li>
                              <li>
                                Copia la URL que termina en <code>/exec</code>, pégala arriba y
                                pulsa <strong>Guardar y probar conexión</strong>.
                              </li>
                            </ol>

                            <div className="flex items-center justify-between gap-2">
                              <span className="cb-faint font-mono text-[11px]">
                                Código listo con tu token secreto:
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(
                                    "gcal-script",
                                    buildGoogleAppsScriptCode(
                                      data.settings.gcal_webhook_secret || ""
                                    ),
                                    "Código de Apps Script"
                                  )
                                }
                                className="cb-btn cb-btn-ink cb-btn-sm"
                              >
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                {copiedKey === "gcal-script" ? "¡Copiado!" : "Copiar código"}
                              </button>
                            </div>

                            <pre className="cb-scroll m-0 max-h-56 overflow-auto rounded-xl bg-black/80 p-3 font-mono text-[11px] leading-relaxed text-[#f5efe4]">
                              {buildGoogleAppsScriptCode(data.settings.gcal_webhook_secret || "")}
                            </pre>
                          </div>
                        )}
                      </CorbelLand>

                      {/* Card 3.5: Google Business Profile Reviews Auto-Sync (Activates at >= 10 real reviews) */}
                      <GoogleReviewsAdminCard
                        settings={data.settings}
                        reviews={data.googleReviews || []}
                        onChangeSettings={(patch) =>
                          setData({
                            ...data,
                            settings: { ...data.settings, ...patch },
                          })
                        }
                        onReviewsUpdated={(nextReviews) =>
                          setData((prev) =>
                            prev ? { ...prev, googleReviews: nextReviews } : prev
                          )
                        }
                        onNotify={notify}
                        copiedKey={copiedKey}
                        onCopy={copyText}
                      />

                      {/* Card 4: Contact, Socials & Hero Copy */}
                      <CorbelLand i={3} className="cb-pane space-y-4 p-6">
                        <h2 className="m-0 text-base font-bold">Contacto, WhatsApp y Portada</h2>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              WhatsApp (solo números con 57)
                            </span>
                            <input
                              value={data.settings.whatsapp}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: { ...data.settings, whatsapp: e.target.value },
                                })
                              }
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">Correo</span>
                            <input
                              value={data.settings.email}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: { ...data.settings, email: e.target.value },
                                })
                              }
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Titular Hero línea 1 (ES)
                            </span>
                            <input
                              value={data.settings.hero_greeting_es}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: {
                                    ...data.settings,
                                    hero_greeting_es: e.target.value,
                                  },
                                })
                              }
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Titular Hero línea 2 (Marco naranja)
                            </span>
                            <input
                              value={data.settings.hero_name}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: { ...data.settings, hero_name: e.target.value },
                                })
                              }
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">Instagram</span>
                            <input
                              value={data.settings.instagram_url}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: {
                                    ...data.settings,
                                    instagram_url: e.target.value,
                                  },
                                })
                              }
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">Behance</span>
                            <input
                              value={data.settings.behance_url}
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  settings: { ...data.settings, behance_url: e.target.value },
                                })
                              }
                              className="cb-input"
                            />
                          </label>
                        </div>

                        <button type="submit" className="cb-btn cb-btn-ink">
                          <Save className="h-4 w-4" aria-hidden="true" />
                          Guardar cambios
                        </button>
                      </CorbelLand>
                    </form>

                    {/* Seguridad y cambio de contraseña del estudio (PBKDF2-SHA256 + cierre de sesiones viejas) */}
                    <form onSubmit={handleChangePassword} className="mt-5 max-w-4xl">
                      <CorbelLand
                        i={3}
                        className="cb-pane space-y-4 p-5 sm:p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-[var(--cb-up-soft)] text-[var(--cb-up)]">
                              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                              <h2 className="m-0 text-base font-bold">
                                Seguridad y contraseña de acceso
                              </h2>
                              <p className="cb-muted m-0 mt-0.5 text-xs leading-relaxed">
                                Cambia tu contraseña de <code>/admin</code> cuando quieras. Se guarda cifrada con{" "}
                                <strong>PBKDF2-SHA256</strong> (100 000 iteraciones) y cierra sesiones abiertas en otros dispositivos.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPwShow((v) => !v)}
                            className="cb-btn cb-btn-ghost cb-btn-sm"
                          >
                            {pwShow ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Ocultar
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Mostrar
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Contraseña actual
                            </span>
                            <input
                              type={pwShow ? "text" : "password"}
                              required
                              autoComplete="current-password"
                              value={pwCurrent}
                              onChange={(e) => setPwCurrent(e.target.value)}
                              placeholder="Tu clave actual"
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Nueva contraseña (mín. 10)
                            </span>
                            <input
                              type={pwShow ? "text" : "password"}
                              required
                              minLength={10}
                              autoComplete="new-password"
                              value={pwNext}
                              onChange={(e) => setPwNext(e.target.value)}
                              placeholder="Mínimo 10 caracteres"
                              className="cb-input"
                            />
                          </label>
                          <label className="grid gap-1">
                            <span className="cb-muted text-xs font-semibold">
                              Confirmar nueva clave
                            </span>
                            <input
                              type={pwShow ? "text" : "password"}
                              required
                              minLength={10}
                              autoComplete="new-password"
                              value={pwConfirm}
                              onChange={(e) => setPwConfirm(e.target.value)}
                              placeholder="Repite la nueva clave"
                              className="cb-input"
                            />
                          </label>
                        </div>

                        {pwError && (
                          <p className="m-0 text-xs font-bold text-[var(--cb-down)]">
                            {pwError}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="cb-faint text-[11px]">
                            Protección activa: HSTS · CSRF · Rate limit (5 intentos / 15 min) · Cookie HttpOnly
                          </span>
                          <button
                            type="submit"
                            disabled={pwSaving || !pwCurrent || !pwNext || !pwConfirm}
                            className="cb-btn cb-btn-accent"
                          >
                            <KeyRound className="h-4 w-4" aria-hidden="true" />
                            {pwSaving ? "Actualizando…" : "Actualizar contraseña"}
                          </button>
                        </div>
                      </CorbelLand>
                    </form>
                  </>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>

        {/* Sliding Corbel Project & Reel Drawer */}
        {data && editingProject && (
          <ProjectEditorSheet
            key={editingProject.isNew ? "new-project" : editingProject.data.id || "edit-project"}
            isNew={editingProject.isNew}
            initial={editingProject.data}
            settings={data.settings}
            onClose={() => setEditingProject(null)}
            onOpenCloudSetup={() => {
              setEditingProject(null);
              go("settings");
            }}
            onSaved={async () => {
              setEditingProject(null);
              notify("Pieza guardada y publicada en tu web.");
              await fetchDashboard(true);
            }}
            onNotify={notify}
          />
        )}

        {/* Corbel Glass Delete Confirmation Popup */}
        <AnimatePresence>
          {confirmDelete && (
            <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
              <motion.div
                className="absolute inset-0 bg-black/45 backdrop-blur-[5px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setConfirmDelete(null)}
              />
              <motion.div
                role="alertdialog"
                aria-modal="true"
                aria-label={`Confirmar eliminación de ${confirmDelete.title}`}
                initial={{ opacity: 0, scale: 0.94, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.24, ease: CORBEL_EXPO }}
                className="cb-float relative z-10 grid w-full max-w-[390px] gap-4 rounded-[26px] p-6"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-[var(--cb-down-soft)] text-[var(--cb-down)]">
                    <AlertTriangle size={20} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="m-0 text-[17px] leading-snug font-bold">
                      ¿Eliminar «{confirmDelete.title}»?
                    </h2>
                    <p className="cb-muted mt-1 mb-0 text-xs leading-relaxed">
                      {confirmDelete.kind === "booking"
                        ? "Esta acción eliminará definitivamente los datos personales y el historial de chat de este cliente (Derecho de supresión · Habeas Data)."
                        : confirmDelete.kind === "service"
                        ? "Esta acción quitará este servicio individual de /planes y del inicio inmediatamente."
                        : "Esta acción lo quitará de tu portafolio inmediatamente."}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    className="cb-btn cb-btn-ghost cb-btn-sm"
                    onClick={() => setConfirmDelete(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[#dc2626] px-4 text-xs font-bold text-white transition hover:bg-[#b91c1c]"
                    onClick={handleConfirmDelete}
                  >
                    <Trash2 size={14} /> Sí, eliminar
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Corbel Floating Pill Toasts */}
        <div
          className="pointer-events-none fixed inset-x-3 bottom-[88px] z-[96] grid justify-items-center gap-2 lg:bottom-[18px]"
          role="status"
          aria-live="polite"
        >
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                className="pointer-events-auto flex max-w-[min(420px,calc(100vw-32px))] items-center gap-2.5 rounded-full bg-[var(--cb-pill)] py-2 pr-4 pl-2.5 text-[13px] font-semibold text-[var(--cb-on-pill)] shadow-[var(--cb-shadow-pop)]"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
              >
                <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-[var(--cb-mint)] text-[#14202a]">
                  <Check size={13} strokeWidth={2.5} />
                </span>
                <span>{t.text}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

export default AdminPanel;
