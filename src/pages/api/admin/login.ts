import type { APIRoute } from "astro";
import {
  clearSessionCookie,
  createSessionCookie,
  isAdminAuthenticated,
  verifyAdminPassword,
} from "@/lib/auth";

export const GET: APIRoute = async ({ request }) => {
  const authenticated = await isAdminAuthenticated(request);
  return new Response(JSON.stringify({ authenticated }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as { password?: string };
    const ok = await verifyAdminPassword(String(body.password || ""));
    if (!ok) {
      return new Response(JSON.stringify({ error: "Contraseña incorrecta." }), {
        status: 401,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }
    const isHttps = new URL(request.url).protocol === "https:";
    const cookie = await createSessionCookie(isHttps);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": cookie,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Solicitud inválida." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  const isHttps = new URL(request.url).protocol === "https:";
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearSessionCookie(isHttps),
      "Cache-Control": "no-store",
    },
  });
};
