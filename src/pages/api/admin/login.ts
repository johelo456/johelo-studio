import type { APIRoute } from "astro";
import {
  clearSessionCookie,
  createSessionCookie,
  isAdminAuthenticated,
  verifyAdminPassword,
} from "@/lib/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitHit,
} from "@/lib/rate-limit";

const LOGIN_WINDOW_SEC = 15 * 60; // 15 minutes
const LOGIN_MAX_FAILS = 5;

export const GET: APIRoute = async ({ request }) => {
  const authenticated = await isAdminAuthenticated(request);
  return new Response(JSON.stringify({ authenticated }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit({
      bucket: "admin_login",
      key: ip,
      limit: LOGIN_MAX_FAILS,
      windowSec: LOGIN_WINDOW_SEC,
    });
    if (!rl.allowed) {
      const mins = Math.max(1, Math.ceil(rl.retryAfterSec / 60));
      return new Response(
        JSON.stringify({
          error: `Demasiados intentos fallidos. Espera ${mins} min por seguridad.`,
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

    const body = (await request.json()) as { password?: string };
    const ok = await verifyAdminPassword(String(body.password || ""));
    if (!ok) {
      await recordRateLimitHit({
        bucket: "admin_login",
        key: ip,
        windowSec: LOGIN_WINDOW_SEC,
      });
      return new Response(JSON.stringify({ error: "Contraseña incorrecta." }), {
        status: 401,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    await clearRateLimit({
      bucket: "admin_login",
      key: ip,
      windowSec: LOGIN_WINDOW_SEC,
    });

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
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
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
