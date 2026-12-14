import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { updateBooking } from "@/lib/db";
import type { BookingStatus } from "@/lib/types";

export const PATCH: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: BookingStatus;
      payment_confirmed?: boolean | number;
    };
    const id = String(body.id || "").trim();
    if (!id) {
      return new Response(JSON.stringify({ error: "Falta id" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const patch: { status?: BookingStatus; payment_confirmed?: number } = {};
    if (body.status !== undefined) {
      patch.status =
        body.status === "confirmed" || body.status === "completed" || body.status === "archived"
          ? body.status
          : "new";
    }
    if (body.payment_confirmed !== undefined) {
      patch.payment_confirmed = body.payment_confirmed ? 1 : 0;
    }

    await updateBooking(id, patch);
    return new Response(JSON.stringify({ ok: true }), {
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
