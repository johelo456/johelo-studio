import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";

export const GET: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();

  const rawUrl = new URL(request.url).searchParams.get("url")?.trim() || "";
  if (!rawUrl) {
    return new Response(JSON.stringify({ ok: false, reason: "URL vacía." }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  // Validate YouTube URL via official oEmbed endpoint (detects Private vs Unlisted/Public + embed permission + real aspect ratio)
  const ytMatch = rawUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    const isShortPath = /youtube\.com\/shorts\//i.test(rawUrl);
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`,
        { headers: { "User-Agent": "JoheloStudio/1.0" } }
      );

      if (oembedRes.status === 401 || oembedRes.status === 403) {
        return new Response(
          JSON.stringify({
            ok: true,
            provider: "youtube",
            embeddable: false,
            code: "PRIVATE_OR_BLOCKED",
            message:
              "YouTube bloqueó este video: está en modo «Privado» o tiene la inserción desactivada. En YouTube Studio cámbialo a «No listado / Oculto» (Unlisted) y verifica que «Permitir inserción» esté activado.",
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          }
        );
      }

      if (!oembedRes.ok) {
        return new Response(
          JSON.stringify({
            ok: true,
            provider: "youtube",
            embeddable: false,
            code: "NOT_FOUND",
            message:
              "No encontramos este video en YouTube. Revisa que el enlace esté completo y en visibilidad «No listado / Oculto» o «Público».",
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          }
        );
      }

      const data = (await oembedRes.json()) as {
        title?: string;
        thumbnail_url?: string;
        width?: number;
        height?: number;
      };

      const isVertical =
        isShortPath || Boolean(data.height && data.width && data.height > data.width);

      return new Response(
        JSON.stringify({
          ok: true,
          provider: "youtube",
          embeddable: true,
          title: data.title || "",
          thumbnailUrl: data.thumbnail_url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          aspect: isVertical ? "9:16" : "16:9",
          message: isVertical
            ? "YouTube verificado (Vertical 9:16) · Listo para reproducirse en tu web."
            : "YouTube verificado (Horizontal 16:9) · Listo para reproducirse en tu web.",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }
      );
    } catch {
      return new Response(
        JSON.stringify({
          ok: true,
          provider: "youtube",
          embeddable: true,
          aspect: isShortPath ? "9:16" : "16:9",
          thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          message: "Enlace de YouTube detectado (asegúrate de que esté en No listado / Oculto).",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }
      );
    }
  }

  // Validate Vimeo URL via oEmbed
  const vmMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vmMatch) {
    try {
      const vmRes = await fetch(
        `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(rawUrl)}`
      );
      if (!vmRes.ok) {
        return new Response(
          JSON.stringify({
            ok: true,
            provider: "vimeo",
            embeddable: false,
            code: "PRIVATE_OR_BLOCKED",
            message:
              "Vimeo bloqueó la inserción de este video. En privacidad de Vimeo cámbialo a «No listado» y permite inserción en cualquier sitio.",
          }),
          { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
        );
      }
      const data = (await vmRes.json()) as {
        title?: string;
        thumbnail_url?: string;
        width?: number;
        height?: number;
      };
      const isVertical = Boolean(data.height && data.width && data.height > data.width);
      return new Response(
        JSON.stringify({
          ok: true,
          provider: "vimeo",
          embeddable: true,
          title: data.title || "",
          thumbnailUrl: data.thumbnail_url || "",
          aspect: isVertical ? "9:16" : "16:9",
          message: "Vimeo verificado · Listo para reproducirse en tu web.",
        }),
        { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
      );
    } catch {
      return new Response(
        JSON.stringify({ ok: true, provider: "vimeo", embeddable: true, message: "Video de Vimeo detectado." }),
        { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
      );
    }
  }

  return new Response(JSON.stringify({ ok: true, provider: "other", embeddable: true }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};
