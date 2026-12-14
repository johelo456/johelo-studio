import { env } from "cloudflare:workers";
import { getAdminCredentials, saveAdminCredentials } from "./db";

const COOKIE_NAME = "johelo_admin_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days
const PBKDF2_ITERATIONS = 100_000;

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

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function derivePbkdf2Bytes(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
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
    const padded =
      input.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (input.length % 4)) % 4);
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

async function getCurrentSessionVersion(): Promise<number> {
  try {
    const creds = await getAdminCredentials();
    return creds?.session_version ?? 1;
  } catch {
    return 1;
  }
}

/**
 * Verifies admin password against D1 PBKDF2-SHA256 hash when configured from `/admin`,
 * falling back cleanly to the Cloudflare `ADMIN_PASSWORD` secret before first rotation.
 */
export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  if (!candidate) return false;
  try {
    const creds = await getAdminCredentials();
    if (creds && creds.password_hash && creds.salt) {
      const saltBytes = hexToBytes(creds.salt);
      const expectedBytes = hexToBytes(creds.password_hash);
      if (!saltBytes || !expectedBytes) return false;
      const derived = await derivePbkdf2Bytes(
        candidate,
        saltBytes,
        creds.iterations || PBKDF2_ITERATIONS
      );
      return constantTimeEqual(derived, expectedBytes);
    }
  } catch {
    // Fall back to secret env if D1 is unavailable
  }

  const { adminPassword } = getSecrets();
  if (!adminPassword) return false;
  const [a, b] = await Promise.all([sha256Bytes(candidate), sha256Bytes(adminPassword)]);
  return constantTimeEqual(a, b);
}

/**
 * Rotates admin password from inside `/admin` using PBKDF2-SHA256 (100,000 iterations + 16-byte salt)
 * and bumps `session_version` so every prior session on other devices is immediately revoked.
 */
export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true; sessionVersion: number } | { ok: false; error: string }> {
  const valid = await verifyAdminPassword(currentPassword);
  if (!valid) {
    return { ok: false, error: "La contraseña actual no es correcta." };
  }

  const trimmedNew = newPassword.trim();
  if (trimmedNew.length < 10) {
    return {
      ok: false,
      error: "La nueva contraseña debe tener al menos 10 caracteres.",
    };
  }
  if (trimmedNew.length > 128) {
    return { ok: false, error: "La contraseña es demasiado larga (máx. 128 caracteres)." };
  }
  if (trimmedNew === currentPassword.trim()) {
    return {
      ok: false,
      error: "Elige una contraseña distinta a la actual.",
    };
  }

  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const hashBytes = await derivePbkdf2Bytes(trimmedNew, saltBytes, PBKDF2_ITERATIONS);

  const sessionVersion = await saveAdminCredentials({
    password_hash: bytesToHex(hashBytes),
    salt: bytesToHex(saltBytes),
    iterations: PBKDF2_ITERATIONS,
  });

  return { ok: true, sessionVersion };
}

export async function createSessionCookie(
  isHttps: boolean,
  explicitVersion?: number
): Promise<string> {
  const { sessionSecret } = getSecrets();
  const version = explicitVersion ?? (await getCurrentSessionVersion());
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonce = toBase64Url(crypto.getRandomValues(new Uint8Array(12)));
  const payload = `v${version}.${exp}.${nonce}`;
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

  const currentVersion = await getCurrentSessionVersion();
  const parts = token.split(".");
  let payload = "";
  let expStr = "";
  let sig = "";
  let cookieVersion = 1;

  if (parts.length === 4 && parts[0].startsWith("v")) {
    cookieVersion = Number(parts[0].slice(1));
    expStr = parts[1];
    payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
    sig = parts[3];
  } else if (parts.length === 3) {
    // Legacy v1 cookie issued before password rotation
    cookieVersion = 1;
    expStr = parts[0];
    payload = `${parts[0]}.${parts[1]}`;
    sig = parts[2];
  } else {
    return false;
  }

  if (!Number.isFinite(cookieVersion) || cookieVersion !== currentVersion) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expectedSig = await signPayload(payload, sessionSecret);
  const a = fromBase64Url(sig);
  const b = fromBase64Url(expectedSig);
  if (!a || !b) return false;
  return constantTimeEqual(a, b);
}

export function unauthorizedJson() {
  return new Response(JSON.stringify({ error: "No autorizado" }), {
    status: 401,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
