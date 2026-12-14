import type { APIRoute } from "astro";
import { getMediaBucket } from "@/lib/db";

export const GET: APIRoute = async ({ params, request }) => {
  const key = params.key;
  if (!key || key.includes("..")) {
    return new Response("Not Found", { status: 404 });
  }

  const bucket = getMediaBucket();
  if (!bucket) return new Response("Storage unavailable", { status: 503 });

  const rangeHeader = request.headers.get("range");
  let obj: R2ObjectBody | null = null;
  let status = 200;
  let rangeStart = 0;
  let rangeEnd = 0;

  if (rangeHeader) {
    const head = await bucket.head(key);
    if (!head) return new Response("Not Found", { status: 404 });
    const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
    if (match) {
      rangeStart = Number(match[1]);
      rangeEnd = match[2] ? Math.min(Number(match[2]), head.size - 1) : Math.min(rangeStart + 2 * 1024 * 1024 - 1, head.size - 1);
      if (rangeStart >= head.size || rangeStart > rangeEnd) {
        return new Response("Range Not Satisfiable", {
          status: 416,
          headers: { "Content-Range": `bytes */${head.size}` },
        });
      }
      obj = await bucket.get(key, {
        range: { offset: rangeStart, length: rangeEnd - rangeStart + 1 },
      });
      status = 206;
    }
  }

  if (!obj) {
    obj = await bucket.get(key);
  }
  if (!obj) return new Response("Not Found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Access-Control-Allow-Origin", "*");

  if (status === 206) {
    headers.set("Content-Range", `bytes ${rangeStart}-${rangeEnd}/${obj.size}`);
    headers.set("Content-Length", String(rangeEnd - rangeStart + 1));
  } else {
    headers.set("Content-Length", String(obj.size));
  }

  return new Response(obj.body, { status, headers });
};
