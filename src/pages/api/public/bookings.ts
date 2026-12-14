import type { APIRoute } from "astro";
import { createBooking } from "@/lib/db";
import { checkRateLimit, getClientIp, recordRateLimitHit } from "@/lib/rate-limit";

export const POST: APIRoute = async ({ request }) => {
  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit({
      bucket: "public_booking",
      key: ip,
      limit: 8,
      windowSec: 60 * 60,
    });
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({
          error: "Demasiadas solicitudes recientes. Intenta de nuevo en unos minutos.",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(rl.retryAfterSec),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const client_name = String(body.client_name || "").trim();
    const client_contact = String(body.client_contact || "").trim();
    const service_interest = String(body.service_interest || "Página Web").trim();
    const plan_name = String(body.plan_name || "").trim();
    const meeting_mode = body.meeting_mode === "in_person" ? "in_person" : "video";
    const requested_date = String(body.requested_date || "").trim();
    const requested_slot = String(body.requested_slot || "").trim();
    const budget_range = String(body.budget_range || "").trim();
    const notes = String(body.notes || "").trim();
    const lang = body.lang === "en" ? "en" : "es";

    if (!client_name || !client_contact || !requested_date || !requested_slot) {
      return new Response(
        JSON.stringify({
          error:
            lang === "en"
              ? "Please enter your name, contact, date, and time slot."
              : "Por favor completa tu nombre, contacto, fecha y horario.",
        }),
        { status: 400, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
      );
    }

    await recordRateLimitHit({ bucket: "public_booking", key: ip, windowSec: 60 * 60 });

    const booking = await createBooking({
      client_name,
      client_contact,
      service_interest,
      plan_name,
      meeting_mode,
      requested_date,
      requested_slot,
      budget_range,
      notes,
      lang,
    });

    // Private room URL where client can continue chatting & dropping reference links
    const chatUrl = `/cita/${booking.id}?k=${booking.access_token}`;

    return new Response(
      JSON.stringify({
        ok: true,
        bookingId: booking.id,
        chatUrl,
      }),
      {
        status: 201,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    console.error(JSON.stringify({ event: "booking_create_error", error: String(err) }));
    return new Response(JSON.stringify({ error: "No se pudo registrar la cita." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};
