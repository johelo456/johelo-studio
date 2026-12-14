import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { getBookingById, getPortfolioData, updateBookingCalendarSync } from "@/lib/db";
import {
  syncBookingToGoogleCalendar,
  testGoogleCalendarConnection,
} from "@/lib/google-calendar";

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();

  try {
    const body = (await request.json()) as {
      action?: "test" | "sync";
      bookingId?: string;
      webhookUrl?: string;
      webhookSecret?: string;
    };

    const portfolio = await getPortfolioData(true);

    if (body.action === "test") {
      const result = await testGoogleCalendarConnection({
        gcal_webhook_url: body.webhookUrl ?? portfolio.settings.gcal_webhook_url,
        gcal_webhook_secret: body.webhookSecret ?? portfolio.settings.gcal_webhook_secret,
      });
      return new Response(JSON.stringify(result), {
        status: result.ok ? 200 : 400,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    if (body.action === "sync" && body.bookingId) {
      const booking = await getBookingById(body.bookingId);
      if (!booking) {
        return new Response(JSON.stringify({ ok: false, error: "Cita no encontrada." }), {
          status: 404,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
      const origin = new URL(request.url).origin;
      const res = await syncBookingToGoogleCalendar(booking, portfolio.settings, origin);
      if (res.status === "synced") {
        await updateBookingCalendarSync(booking.id, {
          gcal_event_id: res.eventId || "",
          gcal_sync_status: "synced",
        });
        return new Response(JSON.stringify({ ok: true, eventId: res.eventId }), {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
      if (res.status === "skipped") {
        return new Response(
          JSON.stringify({
            ok: false,
            error:
              "Conecta primero Google Calendar en Ajustes o verifica que esta solicitud tenga fecha y hora exacta.",
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          }
        );
      }
      await updateBookingCalendarSync(booking.id, {
        gcal_event_id: booking.gcal_event_id || "",
        gcal_sync_status: "error",
      });
      return new Response(JSON.stringify({ ok: false, error: res.error || "Error al sincronizar." }), {
        status: 502,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    return new Response(JSON.stringify({ ok: false, error: "Acción inválida." }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "admin_gcal_error", error: String(err) }));
    return new Response(JSON.stringify({ ok: false, error: "Error conectando Google Calendar." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};
