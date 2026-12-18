"use client";

import type HlsType from "hls.js";
import { parseVideoUrl } from "./i18n";

let hlsModulePromise: Promise<typeof HlsType | null> | null = null;
const warmedUrls = new Set<string>();
const masterManifestCache = new Map<string, string>();

function isSaveDataEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

/**
 * True ONLY on Safari/iOS WebKit where native HLS is built into `<video>`.
 * Chrome/Edge/Android sometimes return "maybe" for canPlayType(mpegurl) without actually
 * decoding HLS natively — per hls.js best practices, always prefer MSE (`hls.js`) there.
 */
export function supportsNativeHls(): boolean {
  if (typeof document === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isSafari = /safari/i.test(ua) && !/chrome|chromium|crios|android|edg|opr|fxios/i.test(ua);
  const isIosWebKit = /iphone|ipad|ipod/i.test(ua);
  if (!isSafari && !isIosWebKit) return false;
  const v = document.createElement("video");
  return (
    v.canPlayType("application/vnd.apple.mpegurl") === "probably" ||
    v.canPlayType("application/vnd.apple.mpegurl") === "maybe"
  );
}

/**
 * Lazily imports and caches `hls.js` so initial page load pays 0 KB,
 * while subsequent video taps mount HLS playback in < 5ms.
 */
export function loadHlsLibrary(): Promise<typeof HlsType | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (supportsNativeHls()) return Promise.resolve(null);
  if (!hlsModulePromise) {
    hlsModulePromise = import("hls.js")
      .then((mod) => mod.default ?? (mod as unknown as typeof HlsType))
      .catch(() => null);
  }
  return hlsModulePromise;
}

/**
 * Schedules a non-blocking idle warmup of `hls.js` (plus optional top hero video manifest)
 * so the player engine is already parsed in RAM before the visitor taps their first video.
 */
export function scheduleIdleVideoEngineWarmup(firstVideoUrl?: string): void {
  if (typeof window === "undefined" || isSaveDataEnabled()) return;
  const run = () => {
    void loadHlsLibrary();
    if (firstVideoUrl) void prewarmVideo(firstVideoUrl, { includeFirstChunk: false });
  };
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === "function") {
    win.requestIdleCallback(run, { timeout: 2200 });
  } else {
    window.setTimeout(run, 1200);
  }
}

/**
 * TikTok/Reels-style intent prewarmer:
 * Triggered on `onPointerDown` / `onTouchStart` / `onMouseEnter` (~150-350ms BEFORE click!)
 * or for the next slide in `MobileReelsViewer`.
 *
 * Fetches the Cloudinary HLS master `.m3u8` + fast mid-tier sub-playlist + init/seg0 byte-range
 * straight into the browser HTTP cache so `<InstantVideo />` renders frame 0 nearly instantly.
 */
export async function prewarmVideo(
  videoUrl?: string,
  options?: { includeFirstChunk?: boolean }
): Promise<void> {
  if (typeof window === "undefined" || !videoUrl || isSaveDataEnabled()) return;
  const parsed = parseVideoUrl(videoUrl);
  if (!parsed || parsed.kind !== "direct") return;

  const target = parsed.hlsSrc || parsed.fastSrc || parsed.src;
  const includeChunk = options?.includeFirstChunk ?? true;
  const cacheKey = `${target}|${includeChunk ? "chunk" : "meta"}`;
  if (warmedUrls.has(cacheKey)) return;
  warmedUrls.add(cacheKey);

  // Ensure HLS engine is warm in parallel on non-Safari browsers
  if (parsed.hlsSrc && !supportsNativeHls()) {
    void loadHlsLibrary();
  }

  try {
    if (parsed.hlsSrc) {
      let masterText = masterManifestCache.get(parsed.hlsSrc);
      if (!masterText) {
        const masterRes = await fetch(parsed.hlsSrc, {
          mode: "cors",
          credentials: "omit",
        });
        if (!masterRes.ok) return;
        masterText = await masterRes.text();
        masterManifestCache.set(parsed.hlsSrc, masterText);
      }
      if (!includeChunk) return;

      // Pick the ~540p fast-start tier (sorted ascending by BANDWIDTH so index matches hls.js level index!)
      const parsedVariants: { bandwidth: number; uri: string }[] = [];
      const lines = masterText.split(/\r?\n/).map((l) => l.trim());
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith("#EXT-X-STREAM-INF")) {
          const bwMatch = lines[i].match(/BANDWIDTH=(\d+)/i);
          const nextUri = lines[i + 1];
          if (nextUri && !nextUri.startsWith("#")) {
            parsedVariants.push({
              bandwidth: bwMatch ? Number(bwMatch[1]) : 0,
              uri: nextUri,
            });
          }
        }
      }
      parsedVariants.sort((a, b) => a.bandwidth - b.bandwidth);
      if (parsedVariants.length === 0) return;

      // Index 1 (~360p-540p) on 3-tier ladders or index 2 (~540p) on 5-tier ladders — matches InstantVideo startLevel!
      const targetIdx = parsedVariants.length >= 4 ? 2 : Math.min(1, parsedVariants.length - 1);
      const fastVariant = parsedVariants[targetIdx]?.uri || parsedVariants[0].uri;
      const subUrl = new URL(fastVariant, parsed.hlsSrc).toString();
      const subRes = await fetch(subUrl, { mode: "cors", credentials: "omit" });
      if (!subRes.ok) return;
      const subText = await subRes.text();

      // Warm the CMAF init map + first segment byte-range into the browser HTTP cache
      const mapMatch = subText.match(/#EXT-X-MAP:URI="([^"]+)"(?:,BYTERANGE="(\d+)@(\d+)")?/i);
      const segRangeMatch = subText.match(/#EXT-X-BYTERANGE:(\d+)(?:@(\d+))?/i);
      const segLine = subText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l && !l.startsWith("#"));

      if (mapMatch?.[1] && mapMatch[2] && mapMatch[3]) {
        const initUrl = new URL(mapMatch[1], subUrl).toString();
        const start = Number(mapMatch[3]);
        const end = start + Number(mapMatch[2]) - 1;
        void fetch(initUrl, {
          mode: "cors",
          credentials: "omit",
          headers: { Range: `bytes=${start}-${end}` },
        }).catch(() => undefined);
      }

      if (segLine && segRangeMatch?.[1]) {
        const segUrl = new URL(segLine, subUrl).toString();
        const len = Number(segRangeMatch[1]);
        const offset = segRangeMatch[2] ? Number(segRangeMatch[2]) : 0;
        // Cap prewarm fetch to <= 1.2 MB so mobile data stays super light
        if (len > 0 && len <= 1_250_000) {
          void fetch(segUrl, {
            mode: "cors",
            credentials: "omit",
            headers: { Range: `bytes=${offset}-${offset + len - 1}` },
          }).catch(() => undefined);
        }
      }
      return;
    }

    // Non-Cloudinary direct MP4: warm first 256 KB (moov atom + first keyframe)
    if (includeChunk) {
      await fetch(target, {
        mode: "cors",
        credentials: "omit",
        headers: { Range: "bytes=0-262143" },
      });
    }
  } catch {
    // Silent best-effort prewarm; never interrupts UI
  }
}
