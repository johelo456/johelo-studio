import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { upsertAvailabilityDay } from "@/lib/db";
import type { AvailabilityDay, AvailabilityStatus } from "@/lib/types";

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const body = (await request.json()) as Partial<AvailabilityDay>;
    const date = String(body.date || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return new Response(JSON.stringify({ error: "Fecha inválida (YYYY-MM-DD)" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    const status: AvailabilityStatus =
      body.status === "limited" || body.status === "booked" ? body.status : "open";
    const day: AvailabilityDay = {
      date,
      status,
      modes: String(body.modes || "in_person,video").trim(),
      slots: String(body.slots || "09:30,11:30,15:00,17:00").trim(),
      note_es: String(body.note_es || "").trim(),
      note_en: String(body.note_en || body.note_es || "").trim(),
    };
    await upsertAvailabilityDay(day);
    return new Response(JSON.stringify({ ok: true, day }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const PUT = POST;
