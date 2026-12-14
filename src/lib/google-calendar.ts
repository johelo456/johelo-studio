import type { BookingItem, SiteSettings } from "./types";

const APPS_SCRIPT_REGEX = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const SLOT_TIME_REGEX = /^(\d{1,2}):(\d{2})$/;

export function isValidAppsScriptUrl(url: string): boolean {
  return APPS_SCRIPT_REGEX.test(url.trim());
}

/**
 * Parses a booking's requested Colombia (America/Bogota, UTC-5) date + slot
 * into concrete UTC Date instances for a 45-minute meeting.
 * Returns null for non-dated entries (like Quick Quotes without a fixed slot).
 */
export function parseColombiaMeetingWindow(
  dateStr: string,
  slotStr: string,
  durationMinutes = 45
): { start: Date; end: Date; startIso: string; endIso: string } | null {
  const dm = dateStr.trim().match(ISO_DATE_REGEX);
  const tm = slotStr.trim().match(SLOT_TIME_REGEX);
  if (!dm || !tm) return null;

  const year = Number(dm[1]);
  const month = Number(dm[2]);
  const day = Number(dm[3]);
  const hour = Number(tm[1]);
  const minute = Number(tm[2]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  // Colombia is permanently UTC-05:00 (no daylight saving)
  const startMs = Date.UTC(year, month - 1, day, hour + 5, minute, 0);
  const endMs = startMs + durationMinutes * 60 * 1000;
  const start = new Date(startMs);
  const end = new Date(endMs);

  const pad = (n: number) => String(n).padStart(2, "0");
  const startIso = `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00-05:00`;

  const endBogota = new Date(endMs - 5 * 60 * 60 * 1000);
  const endIso = `${endBogota.getUTCFullYear()}-${pad(endBogota.getUTCMonth() + 1)}-${pad(
    endBogota.getUTCDate()
  )}T${pad(endBogota.getUTCHours())}:${pad(endBogota.getUTCMinutes())}:00-05:00`;

  return { start, end, startIso, endIso };
}

function toGCalUtcStamp(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

/**
 * Generates a 1-click "Add to Google Calendar" URL for clients inside `/cita/[id]`
 * and the `/agendar` confirmation dialog — zero OAuth required.
 */
export function buildClientGoogleCalendarUrl(
  booking: Pick<
    BookingItem,
    "id" | "requested_date" | "requested_slot" | "meeting_mode" | "plan_name" | "service_interest" | "lang"
  >,
  roomUrl: string
): string | null {
  const win = parseColombiaMeetingWindow(booking.requested_date, booking.requested_slot, 45);
  if (!win) return null;

  const isEn = booking.lang === "en";
  const scope = booking.plan_name || booking.service_interest;
  const title = isEn
    ? `Meeting · Johelo Studio (${scope})`
    : `Reunión · Johelo Studio (${scope})`;
  const location =
    booking.meeting_mode === "in_person"
      ? "Bucaramanga, Colombia (Presencial)"
      : isEn
      ? "Video call · Johelo Studio"
      : "Videollamada · Johelo Studio";
  const details = isEn
    ? `Project meeting with Joel Molina (Johelo Studio).\nTopic: ${scope}\nPrivate project chat & reference room: ${roomUrl}`
    : `Reunión de proyecto con Joel Molina (Johelo Studio).\nTema: ${scope}\nTu sala privada de chat y referencias: ${roomUrl}`;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${toGCalUtcStamp(win.start)}/${toGCalUtcStamp(win.end)}`,
    ctz: "America/Bogota",
    location,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

async function postAppsScript(
  webhookUrl: string,
  payload: Record<string, unknown>,
  timeoutMs = 7500
): Promise<{ ok: boolean; eventId?: string; calendarName?: string; timeZone?: string; error?: string }> {
  const cleanUrl = webhookUrl.trim();
  if (!isValidAppsScriptUrl(cleanUrl)) {
    return {
      ok: false,
      error: "La URL debe ser una Web App válida de Google Apps Script (https://script.google.com/macros/s/.../exec).",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(cleanUrl, {
      method: "POST",
      redirect: "follow",
      signal: controller.signal,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    clearTimeout(timer);

    const text = await res.text();
    try {
      const json = JSON.parse(text) as {
        ok?: boolean;
        eventId?: string;
        calendarName?: string;
        timeZone?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        return { ok: false, error: json.error || `Google Apps Script respondió HTTP ${res.status}.` };
      }
      return {
        ok: true,
        eventId: json.eventId,
        calendarName: json.calendarName,
        timeZone: json.timeZone,
      };
    } catch {
      return {
        ok: false,
        error:
          "Google devolvió HTML en lugar de JSON. Verifica que la App Web tenga acceso configurado en «Cualquier persona».",
      };
    }
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, error: String(err) };
  }
}

export async function syncBookingToGoogleCalendar(
  booking: BookingItem,
  settings: SiteSettings,
  origin: string
): Promise<{ status: "synced" | "skipped" | "error"; eventId?: string; error?: string }> {
  const url = (settings.gcal_webhook_url || "").trim();
  const secret = (settings.gcal_webhook_secret || "").trim();
  if (!url || !secret) {
    return { status: "skipped" };
  }

  const win = parseColombiaMeetingWindow(booking.requested_date, booking.requested_slot, 45);
  if (!win) {
    return { status: "skipped" };
  }

  const scope = booking.plan_name || booking.service_interest;
  const roomUrl = `${origin.replace(/\/$/, "")}/cita/${booking.id}?k=${booking.access_token}`;
  const modeLabel =
    booking.meeting_mode === "in_person" ? "Presencial (Bucaramanga)" : "Videollamada";

  const descriptionLines = [
    `Cliente: ${booking.client_name}`,
    `Contacto: ${booking.client_contact}`,
    `Servicio / Plan: ${scope}`,
    `Modalidad: ${modeLabel}`,
    booking.budget_range ? `Presupuesto aprox.: ${booking.budget_range}` : "",
    booking.notes ? `Notas: ${booking.notes}` : "",
    "",
    `Sala privada de chat: ${roomUrl}`,
    `Panel admin: ${origin.replace(/\/$/, "")}/admin`,
  ].filter(Boolean);

  const res = await postAppsScript(url, {
    action: "create",
    secret,
    title: `[Johelo] ${booking.client_name} · ${scope}`,
    startIso: win.startIso,
    endIso: win.endIso,
    location: modeLabel,
    description: descriptionLines.join("\n"),
  });

  if (res.ok) {
    return { status: "synced", eventId: res.eventId || "" };
  }
  return { status: "error", error: res.error };
}

export async function deleteGoogleCalendarEvent(
  eventId: string,
  settings: SiteSettings
): Promise<boolean> {
  const url = (settings.gcal_webhook_url || "").trim();
  const secret = (settings.gcal_webhook_secret || "").trim();
  if (!eventId || !url || !secret) return false;
  const res = await postAppsScript(url, {
    action: "delete",
    secret,
    eventId,
  });
  return res.ok;
}

export async function testGoogleCalendarConnection(
  settings: Pick<SiteSettings, "gcal_webhook_url" | "gcal_webhook_secret">
): Promise<{ ok: boolean; calendarName?: string; timeZone?: string; error?: string }> {
  const url = (settings.gcal_webhook_url || "").trim();
  const secret = (settings.gcal_webhook_secret || "").trim();
  if (!url || !secret) {
    return { ok: false, error: "Completa la URL de tu Web App y el token secreto primero." };
  }
  return postAppsScript(url, { action: "ping", secret });
}

/**
 * Generates the exact 45-line Google Apps Script code Joel pastes once into
 * script.google.com under johelo156@gmail.com (zero expiry, $0, Orange Johelo color!).
 */
export function buildGoogleAppsScriptCode(secret: string): string {
  const safeSecret = (secret || "GENERA_UN_TOKEN_SECRETO").replace(/"/g, '\\"');
  return `// Johelo Studio -> Google Calendar Bridge (johelostudio.com)
// Pega este código en https://script.google.com (sesión johelo156@gmail.com)
// Luego: Implementar -> Nueva implementación -> Aplicación web ->
// Ejecutar como: "Yo" | Quién tiene acceso: "Cualquier persona"
const SECRET = "${safeSecret}";

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!data.secret || data.secret !== SECRET) {
      return jsonOut({ ok: false, error: "Token inválido" });
    }

    var cal = CalendarApp.getDefaultCalendar();

    if (data.action === "ping") {
      return jsonOut({
        ok: true,
        calendarName: cal.getName(),
        timeZone: cal.getTimeZone()
      });
    }

    if (data.action === "create") {
      var start = new Date(data.startIso);
      var end = new Date(data.endIso);
      var ev = cal.createEvent(data.title || "Reunión Johelo Studio", start, end, {
        location: data.location || "",
        description: data.description || ""
      });
      ev.setColor(CalendarApp.EventColor.ORANGE);
      ev.addPopupReminder(30);
      ev.addPopupReminder(10);
      return jsonOut({ ok: true, eventId: ev.getId() });
    }

    if (data.action === "delete" && data.eventId) {
      var target = cal.getEventById(data.eventId);
      if (target) target.deleteEvent();
      return jsonOut({ ok: true, deleted: true });
    }

    return jsonOut({ ok: false, error: "Acción no soportada" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}`;
}
