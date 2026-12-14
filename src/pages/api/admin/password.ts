import type { APIRoute } from "astro";
import {
  changeAdminPassword,
  createSessionCookie,
  isAdminAuthenticated,
  unauthorizedJson,
} from "@/lib/auth";
import { checkRateLimit, getClientIp, recordRateLimitHit } from "@/lib/rate-limit";

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();

  const ip = getClientIp(request);
  const rl = await checkRateLimit({
    bucket: "admin_pw_change",
    key: ip,
    limit: 6,
    windowSec: 15 * 60,
  });
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        error: "Demasiados intentos de cambio de clave. Espera unos minutos.",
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

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    const result = await changeAdminPassword(currentPassword, newPassword);
    if (!result.ok) {
      await recordRateLimitHit({
        bucket: "admin_pw_change",
        key: ip,
        windowSec: 15 * 60,
      });
      return new Response(JSON.stringify({ error: result.error }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    const isHttps = new URL(request.url).protocol === "https:";
    const cookie = await createSessionCookie(isHttps, result.sessionVersion);
    return new Response(
      JSON.stringify({
        ok: true,
        message: "Contraseña actualizada con cifrado PBKDF2 y sesiones anteriores cerradas.",
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Set-Cookie": cookie,
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (err) {
    console.error(JSON.stringify({ event: "password_change_error", error: String(err) }));
    return new Response(JSON.stringify({ error: "No se pudo actualizar la contraseña." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
};
