import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { deleteProject, upsertProject } from "@/lib/db";
import type { ProjectItem } from "@/lib/types";

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  try {
    const body = (await request.json()) as Partial<ProjectItem>;
    const project = await upsertProject(body);
    return new Response(JSON.stringify({ ok: true, project }), {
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
  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return new Response(JSON.stringify({ error: "Falta id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  try {
    await deleteProject(id);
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
