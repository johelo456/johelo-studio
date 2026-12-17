import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { deleteStudioEvent, listStudioEvents, upsertStudioEvent } from "@/lib/db";

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const body = (await request.json()) as {
      id?: string;
      title?: string;
      description?: string;
      start_iso?: string;
      end_iso?: string;
      color?: string;
      category?: string;
      tags?: string[];
    };
    const saved = await upsertStudioEvent({
      id: body.id,
      title: body.title || "",
      description: body.description || "",
      start_iso: body.start_iso || "",
      end_iso: body.end_iso || "",
      color: body.color || "orange",
      category: body.category || "Producción",
      tags: Array.isArray(body.tags) ? body.tags : [],
    });
    const studioEvents = await listStudioEvents();
    return new Response(JSON.stringify({ ok: true, event: saved, studioEvents }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : "No se pudo guardar el evento.",
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      }
    );
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  const id = new URL(request.url).searchParams.get("id")?.trim() || "";
  if (!id) {
    return new Response(JSON.stringify({ ok: false, error: "Falta id" }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  try {
    await deleteStudioEvent(id);
    const studioEvents = await listStudioEvents();
    return new Response(JSON.stringify({ ok: true, studioEvents }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "No se pudo eliminar el evento." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};
