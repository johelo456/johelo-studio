import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import {
  addBookingMessage,
  getBookingById,
  listBookingMessages,
  markBookingMessagesRead,
} from "@/lib/db";
import { resolveMessageLinks } from "@/lib/link-resolver";

export const GET: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  const bookingId = new URL(request.url).searchParams.get("bookingId") || "";
  if (!bookingId) {
    return new Response(JSON.stringify({ error: "Falta bookingId" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  await markBookingMessagesRead(bookingId);
  const messages = await listBookingMessages(bookingId);
  return new Response(JSON.stringify({ messages }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const body = (await request.json()) as { bookingId?: string; text?: string };
    const bookingId = String(body.bookingId || "").trim();
    const text = String(body.text || "").trim();
    if (!bookingId || !text) {
      return new Response(JSON.stringify({ error: "Faltan datos." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    const booking = await getBookingById(bookingId);
    if (!booking) {
      return new Response(JSON.stringify({ error: "Cita no encontrada." }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const links = await resolveMessageLinks(text);
    const message = await addBookingMessage({
      booking_id: booking.id,
      sender: "studio",
      body: text,
      links,
    });

    return new Response(JSON.stringify({ ok: true, message }), {
      status: 201,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
