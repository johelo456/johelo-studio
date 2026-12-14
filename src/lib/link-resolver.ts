import type { LinkAttachment } from "./types";

const URL_REGEX = /https?:\/\/[^\s<>"')]+/gi;

function isPrivateOrLocalHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !h ||
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".localhost") ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "::" ||
    h.startsWith("127.") ||
    h.startsWith("10.") ||
    h.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./.test(h) ||
    /^(fc|fd|fe80)/i.test(h) ||
    /^::ffff:(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(h)
  ) {
    return true;
  }
  return false;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function extractMeta(html: string, propertyOrName: string): string | undefined {
  const escaped = propertyOrName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i"
    ),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return decodeHtmlEntities(m[1]).slice(0, 220);
  }
  return undefined;
}

/**
 * Extracts up to 3 reference URLs from a chat message and enriches them so
 * they render INLINE inside the chat (YouTube/Vimeo players, direct images,
 * MP4 videos, or rich OpenGraph cards + embed preview) without redirecting away.
 */
export async function resolveMessageLinks(text: string): Promise<LinkAttachment[]> {
  const rawMatches = text.match(URL_REGEX) ?? [];
  const uniqueUrls = Array.from(
    new Set(rawMatches.map((u) => u.replace(/[.,;!?]+$/, "")))
  ).slice(0, 3);

  const results: LinkAttachment[] = [];

  for (const rawUrl of uniqueUrls) {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
    } catch {
      continue;
    }

    const domain = parsed.hostname.replace(/^www\./, "");

    // 1. YouTube (watch, shorts, youtu.be)
    const ytMatch = rawUrl.match(
      /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    if (ytMatch) {
      const id = ytMatch[1];
      results.push({
        url: rawUrl,
        kind: "youtube",
        domain: "youtube.com",
        title: "Video de referencia · YouTube",
        image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
      });
      continue;
    }

    // 2. Vimeo
    const vmMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vmMatch) {
      results.push({
        url: rawUrl,
        kind: "vimeo",
        domain: "vimeo.com",
        title: "Video de referencia · Vimeo",
        embedUrl: `https://player.vimeo.com/video/${vmMatch[1]}?dnt=1`,
      });
      continue;
    }

    // 3. Direct image URL
    if (/\.(png|jpe?g|webp|avif|gif)(\?.*)?$/i.test(parsed.pathname)) {
      results.push({
        url: rawUrl,
        kind: "image",
        domain,
        title: parsed.pathname.split("/").pop() || "Imagen de referencia",
        image: rawUrl,
      });
      continue;
    }

    // 4. Direct video URL
    if (/\.(mp4|webm|mov)(\?.*)?$/i.test(parsed.pathname)) {
      results.push({
        url: rawUrl,
        kind: "video",
        domain,
        title: parsed.pathname.split("/").pop() || "Video de referencia",
        embedUrl: rawUrl,
      });
      continue;
    }

    // 5. Public website / Behance / Instagram / Dribbble OpenGraph metadata fetch (SSRF-safe, capped bytes)
    const attachment: LinkAttachment = {
      url: rawUrl,
      kind: "website",
      domain,
      title: domain,
    };

    const safePort = !parsed.port || parsed.port === "80" || parsed.port === "443";
    if (safePort && !isPrivateOrLocalHost(parsed.hostname)) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2800);
        const res = await fetch(rawUrl, {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "User-Agent": "JoheloStudioPreviewBot/1.0 (+https://johelostudio.com)",
            Accept: "text/html,application/xhtml+xml",
          },
        });
        clearTimeout(timer);

        const ctype = res.headers.get("content-type") || "";
        if (res.ok && ctype.includes("text/html") && res.body) {
          // Read only the first ~48 KB (head metadata) to respect Worker memory limits
          const reader = res.body.getReader();
          const chunks: Uint8Array[] = [];
          let total = 0;
          while (total < 48 * 1024) {
            const { done, value } = await reader.read();
            if (done || !value) break;
            chunks.push(value);
            total += value.byteLength;
          }
          reader.cancel().catch(() => undefined);

          const merged = new Uint8Array(total);
          let offset = 0;
          for (const ch of chunks) {
            merged.set(ch, offset);
            offset += ch.byteLength;
          }
          const html = new TextDecoder("utf-8", { fatal: false }).decode(merged);

          const ogTitle =
            extractMeta(html, "og:title") ||
            extractMeta(html, "twitter:title") ||
            decodeHtmlEntities(html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || "");
          const ogDesc =
            extractMeta(html, "og:description") ||
            extractMeta(html, "description");
          let ogImg =
            extractMeta(html, "og:image") || extractMeta(html, "twitter:image");

          if (ogImg && ogImg.startsWith("/")) {
            ogImg = `${parsed.origin}${ogImg}`;
          }

          if (ogTitle) attachment.title = ogTitle;
          if (ogDesc) attachment.description = ogDesc;
          if (ogImg && /^https?:\/\//i.test(ogImg)) attachment.image = ogImg;
        }
      } catch {
        // Fallback gracefully to clean domain card
      }
    }

    results.push(attachment);
  }

  return results;
}
