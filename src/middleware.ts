import { defineMiddleware } from "astro:middleware";

/**
 * Global Security Headers, Search-Engine Privacy Shield & CSRF Origin Guard
 * - Enforces A+ transport/frame/content/referrer security headers on every response.
 * - Marks `/admin`, `/cita/*`, and `/api/*` with `X-Robots-Tag: noindex, nofollow, noarchive`.
 * - Verifies same-origin `Origin` on mutating `/api/admin/*` calls to block CSRF.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url } = context;
  const pathname = url.pathname;
  const method = request.method.toUpperCase();

  // Canonical SEO 301 redirect: www.johelostudio.com -> https://johelostudio.com
  if (url.hostname.toLowerCase() === "www.johelostudio.com") {
    const target = new URL(url.toString());
    target.protocol = "https:";
    target.hostname = "johelostudio.com";
    return Response.redirect(target.toString(), 301);
  }

  // CSRF same-origin guard on all state-changing Admin API mutations
  if (
    pathname.startsWith("/api/admin/") &&
    method !== "GET" &&
    method !== "HEAD" &&
    method !== "OPTIONS"
  ) {
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== url.host) {
          return new Response(
            JSON.stringify({ error: "Origen no permitido (protección CSRF)." }),
            {
              status: 403,
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
              },
            }
          );
        }
      } catch {
        return new Response(
          JSON.stringify({ error: "Cabecera Origin inválida." }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        );
      }
    }
  }

  const response = await next();
  const headers = new Headers(response.headers);

  if (url.protocol === "https:") {
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"
  );
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");

  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/cita/") ||
    pathname.startsWith("/api/")
  ) {
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
