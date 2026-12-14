import type { APIRoute } from "astro";
import {
  addBookingMessage,
  getBookingByIdAndToken,
  getPortfolioData,
  listBookingMessages,
} from "@/lib/db";
import { resolveMessageLinks } from "@/lib/link-resolver";
import { buildWhatsappUrl } from "@/lib/i18n";
import { checkRateLimit, getClientIp, recordRateLimitHit } from "@/lib/rate-limit";

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  const bookingId = url.searchParams.get("bookingId") || "";
  const token = url.searchParams.get("k") || "";

  const booking = await getBookingByIdAndToken(bookingId, token);
  if (!booking) {
    return new Response(JSON.stringify({ error: "Sala no encontrada o enlace inválido." }), {
      status: 404,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  const [messages, portfolio] = await Promise.all([
    listBookingMessages(booking.id),
    getPortfolioData(false),
  ]);

  // WhatsApp direct link is ONLY exposed once Joel confirms deposit/payment in /admin
  const whatsappUrl = booking.payment_confirmed
    ? buildWhatsappUrl(portfolio.settings, {
        lang: booking.lang,
        clientName: booking.client_name,
        service: booking.plan_name || booking.service_interest,
        date: booking.requested_date,
        slot: booking.requested_slot,
        mode: booking.meeting_mode,
      })
    : null;

  return new Response(
    JSON.stringify({
      booking: {
        id: booking.id,
        client_name: booking.client_name,
        service_interest: booking.service_interest,
        plan_name: booking.plan_name,
        meeting_mode: booking.meeting_mode,
        requested_date: booking.requested_date,
        requested_slot: booking.requested_slot,
        budget_range: booking.budget_range,
        status: booking.status,
        payment_confirmed: booking.payment_confirmed,
        lang: booking.lang,
      },
      messages,
      whatsappUrl,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    }
  );
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit({
      bucket: "public_chat",
      key: ip,
      limit: 30,
      windowSec: 10 * 60,
    });
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({ error: "Espera unos minutos antes de enviar más mensajes." }),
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

    const body = (await request.json()) as {
      bookingId?: string;
      token?: string;
      text?: string;
    };
    const bookingId = String(body.bookingId || "").trim();
    const token = String(body.token || "").trim();
    const text = String(body.text || "").trim();

    if (!text) {
      return new Response(JSON.stringify({ error: "Escribe un mensaje o pega un enlace." }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    const booking = await getBookingByIdAndToken(bookingId, token);
    if (!booking) {
      return new Response(JSON.stringify({ error: "Acceso denegado." }), {
        status: 403,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    await recordRateLimitHit({ bucket: "public_chat", key: ip, windowSec: 10 * 60 });

    const links = await resolveMessageLinks(text);
    const message = await addBookingMessage({
      booking_id: booking.id,
      sender: "client",
      body: text,
      links,
    });

    return new Response(JSON.stringify({ ok: true, message }), {
      status: 201,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "public_chat_error", error: String(err) }));
    return new Response(JSON.stringify({ error: "No se pudo enviar el mensaje." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};
