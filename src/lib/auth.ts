import { env } from "cloudflare:workers";

const COOKIE_NAME = "johelo_admin_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function getSecrets(): { adminPassword: string; sessionSecret: string } {
  const adminPassword = (env?.ADMIN_PASSWORD || "").trim();
  const sessionSecret = (env?.SESSION_SECRET || adminPassword || "").trim();
  return { adminPassword, sessionSecret };
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return new Uint8Array(digest);
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function signPayload(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const { adminPassword } = getSecrets();
  if (!adminPassword || !candidate) return false;
  const [a, b] = await Promise.all([sha256Bytes(candidate), sha256Bytes(adminPassword)]);
  return constantTimeEqual(a, b);
}

export async function createSessionCookie(isHttps: boolean): Promise<string> {
  const { sessionSecret } = getSecrets();
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonce = toBase64Url(crypto.getRandomValues(new Uint8Array(12)));
  const payload = `${exp}.${nonce}`;
  const sig = await signPayload(payload, sessionSecret);
  const token = `${payload}.${sig}`;
  const parts = [
    `${COOKIE_NAME}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SEC}`,
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(isHttps: boolean): string {
  const parts = [`${COOKIE_NAME}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

function extractCookie(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export async function isAdminAuthenticated(request: Request): Promise<boolean> {
  const { sessionSecret } = getSecrets();
  if (!sessionSecret) return false;
  const token = extractCookie(request, COOKIE_NAME);
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expectedSig = await signPayload(`${expStr}.${nonce}`, sessionSecret);
  const a = fromBase64Url(sig);
  const b = fromBase64Url(expectedSig);
  if (!a || !b) return false;
  return constantTimeEqual(a, b);
}

export function unauthorizedJson() {
  return new Response(JSON.stringify({ error: "No autorizado" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}
