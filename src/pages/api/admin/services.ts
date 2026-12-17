import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { deleteService, upsertService } from "@/lib/db";
import type { ServiceItem } from "@/lib/types";

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const body = (await request.json()) as Partial<ServiceItem>;
    const service = await upsertService(body);
    return new Response(JSON.stringify({ ok: true, service }), {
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

export const DELETE: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return new Response(JSON.stringify({ error: "Falta id." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    await deleteService(id);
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
