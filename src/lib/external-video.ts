import type { VideoAspect } from "./types";

export interface ExternalUploadResult {
  url: string;
  posterUrl?: string;
  posterSmUrl?: string;
  aspect?: VideoAspect;
  bytes?: number;
  provider: "cloudinary" | "bunny" | "r2";
}

/**
 * Direct browser-to-Cloudinary upload (ZERO bytes stored on Johelo's server or Cloudflare!).
 * Uses a free Unsigned Upload Preset so no secret API key is exposed in the browser.
 * Automatically returns:
 *  - CDN adaptive video stream (`f_auto,q_auto:good,vc_auto`) for zero-lag playback on mobile & PC.
 *  - Auto-generated WebP thumbnail poster from the video's first second (`so_1,f_webp,q_auto`).
 *  - Auto-detected aspect ratio (`9:16` for vertical Reels vs `16:9` horizontal).
 */
export function uploadToCloudinaryDirect(opts: {
  file: File;
  cloudName: string;
  uploadPreset: string;
  resourceType: "video" | "image";
  onProgress?: (pct: number) => void;
}): Promise<ExternalUploadResult> {
  const { file, cloudName, uploadPreset, resourceType, onProgress } = opts;

  return new Promise((resolve, reject) => {
    const cleanCloud = cloudName.trim();
    const cleanPreset = uploadPreset.trim();
    if (!cleanCloud || !cleanPreset) {
      reject(new Error("Configura tu Cloud Name y Upload Preset en Ajustes primero."));
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cleanCloud)}/${resourceType}/upload`;
    const form = new FormData();
    form.append("file", file);
    form.append("upload_preset", cleanPreset);
    form.append("folder", resourceType === "video" ? "johelo/reels" : "johelo/covers");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint, true);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Error de red subiendo a Cloudinary. Verifica tu conexión y Cloud Name."));
    };

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        try {
          const errJson = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          reject(new Error(errJson.error?.message || `Cloudinary rechazó la subida (${xhr.status}).`));
        } catch {
          reject(new Error(`Cloudinary rechazó la subida (${xhr.status}).`));
        }
        return;
      }

      try {
        const res = JSON.parse(xhr.responseText) as {
          secure_url: string;
          public_id: string;
          width?: number;
          height?: number;
          bytes?: number;
        };

        onProgress?.(100);
        const aspect: VideoAspect =
          res.height && res.width && res.height > res.width ? "9:16" : "16:9";

        if (resourceType === "video") {
          const optimizedVideo = res.secure_url
            .replace("/video/upload/", "/video/upload/f_auto,q_auto:good,vc_auto/")
            .replace(/\.(mov|mkv|avi)$/i, ".mp4");
          const posterBase = res.secure_url.replace(/\.[a-z0-9]+(\?.*)?$/i, ".webp");
          const posterUrl = posterBase.replace(
            "/video/upload/",
            "/video/upload/so_2,w_1080,f_webp,q_auto:good/"
          );
          const posterSmUrl = posterBase.replace(
            "/video/upload/",
            "/video/upload/so_2,w_640,f_webp,q_auto:good/"
          );

          resolve({
            url: optimizedVideo,
            posterUrl,
            posterSmUrl,
            aspect,
            bytes: res.bytes,
            provider: "cloudinary",
          });
          return;
        }

        const optimizedImg = res.secure_url.replace(
          "/image/upload/",
          "/image/upload/f_auto,q_auto,w_1400/"
        );
        const smImg = res.secure_url.replace(
          "/image/upload/",
          "/image/upload/f_auto,q_auto,w_580/"
        );
        resolve({
          url: optimizedImg,
          posterUrl: optimizedImg,
          posterSmUrl: smImg,
          aspect,
          bytes: res.bytes,
          provider: "cloudinary",
        });
      } catch {
        reject(new Error("Respuesta inesperada de Cloudinary."));
      }
    };

    xhr.send(form);
  });
}

/**
 * Extracts instant free thumbnail + aspect ratio from pasted YouTube / Shorts / Vimeo / Cloudinary links
 * so Joel can paste unlimited unlisted Reels with 0 bytes stored anywhere.
 */
export function inferVideoMetadata(rawUrl: string): {
  posterUrl?: string;
  aspect?: VideoAspect;
  label?: string;
} {
  const url = rawUrl.trim();
  if (!url) return {};

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    const isShort = /youtube\.com\/shorts\//i.test(url);
    return {
      posterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      aspect: isShort ? "9:16" : "16:9",
      label: isShort ? "YouTube Short detectado" : "Video de YouTube detectado",
    };
  }

  const gdriveMatch =
    url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/) ||
    url.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{15,})/);
  if (gdriveMatch) {
    const id = gdriveMatch[1];
    return {
      posterUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w1200`,
      label:
        "Google Drive detectado (sin límite de 100 MB) · Compártelo como «Cualquier persona con el enlace puede ver».",
    };
  }

  if (/vimeo\.com\//i.test(url)) {
    return { label: "Video de Vimeo detectado" };
  }

  if (/mediadelivery\.net\/(?:embed|play)\//i.test(url)) {
    return { label: "Stream HLS de Bunny detectado" };
  }

  if (/res\.cloudinary\.com\/.+\/video\/upload\//i.test(url)) {
    const poster = buildCloudinaryPosterAtSecond(url, 2);
    return {
      posterUrl: poster?.posterUrl,
      label: "Video CDN de Cloudinary detectado",
    };
  }

  return {};
}

/**
 * Generates instant zero-upload WebP poster thumbnails at any exact second (`so_<sec>`)
 * from a Cloudinary video URL — powers the Reel cover frame picker inside `/admin`.
 */
export function buildCloudinaryPosterAtSecond(
  videoUrl: string,
  seconds: number
): { posterUrl: string; posterSmUrl: string; thumbUrl: string } | null {
  const m = videoUrl
    .trim()
    .match(
      /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(?:[^/]+\/)*?(v\d+\/.+?)(?:\.[a-z0-9]+)?(?:\?.*)?$/i
    );
  if (!m) return null;
  const base = m[1];
  const assetPath = m[2];
  const sec = Math.max(0, Math.round(seconds * 10) / 10);
  return {
    posterUrl: `${base}so_${sec},w_1080,f_webp,q_auto:good/${assetPath}.webp`,
    posterSmUrl: `${base}so_${sec},w_640,f_webp,q_auto:good/${assetPath}.webp`,
    thumbUrl: `${base}so_${sec},w_240,f_webp,q_auto/${assetPath}.webp`,
  };
}
