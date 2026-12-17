import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { deleteBooking, getBookingById, getPortfolioData, updateBooking } from "@/lib/db";
import { deleteGoogleCalendarEvent } from "@/lib/google-calendar";
import type { BookingStatus } from "@/lib/types";

export const PATCH: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: BookingStatus;
      payment_confirmed?: boolean | number;
      requested_date?: string;
      requested_slot?: string;
    };
    const id = String(body.id || "").trim();
    if (!id) {
      return new Response(JSON.stringify({ error: "Falta id" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const patch: {
      status?: BookingStatus;
      payment_confirmed?: number;
      requested_date?: string;
      requested_slot?: string;
    } = {};
    if (body.status !== undefined) {
      patch.status =
        body.status === "confirmed" || body.status === "completed" || body.status === "archived"
          ? body.status
          : "new";
    }
    if (body.payment_confirmed !== undefined) {
      patch.payment_confirmed = body.payment_confirmed ? 1 : 0;
    }
    if (typeof body.requested_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.requested_date)) {
      patch.requested_date = body.requested_date;
    }
    if (typeof body.requested_slot === "string" && /^\d{2}:\d{2}$/.test(body.requested_slot)) {
      patch.requested_slot = body.requested_slot;
    }

    await updateBooking(id, patch);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "No se pudo actualizar la solicitud." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const url = new URL(request.url);
    const id = String(url.searchParams.get("id") || "").trim();
    if (!id) {
      return new Response(JSON.stringify({ error: "Falta id" }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }
    const existing = await getBookingById(id);
    if (existing?.gcal_event_id) {
      try {
        const portfolio = await getPortfolioData(true);
        await deleteGoogleCalendarEvent(existing.gcal_event_id, portfolio.settings);
      } catch {
        // Never block Habeas Data deletion if Google Calendar webhook fails
      }
    }
    await deleteBooking(id);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "booking_delete_error", error: String(err) }));
    return new Response(JSON.stringify({ error: "No se pudo eliminar la solicitud." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};
