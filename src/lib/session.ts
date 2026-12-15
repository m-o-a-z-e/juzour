export const SESSION_COOKIE_NAME = "juzour_session";

export type UserRole = "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";

export interface SessionPayload {
  userId: string;
  role: UserRole;
  email: string;
  nameAr: string;
  nameEn: string;
  exp: number;
}

export const ROLE_HOME: Record<UserRole, string> = {
  ADMIN: "/admin",
  TEACHER: "/teacher",
  STUDENT: "/student",
  PARENT: "/parent",
};

function getSessionSecret(): string {
  const envSecret = process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set and at least 32 characters in production");
  }
  return "juzour-local-dev-secret-only-not-for-prod-32chars";
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getCryptoKey() {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSession(payload: Omit<SessionPayload, "exp">): Promise<string> {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
  };

  const encoder = new TextEncoder();
  const dataPart = bytesToBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const key = await getCryptoKey();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(dataPart));
  const sigPart = bytesToBase64Url(new Uint8Array(signature));

  return `${dataPart}.${sigPart}`;
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;

  try {
    const [dataPart, sigPart] = token.split(".");
    if (!dataPart || !sigPart) return null;

    const encoder = new TextEncoder();
    const key = await getCryptoKey();
    const sigBytes = base64UrlToBytes(sigPart);

    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(dataPart)
    );

    if (!isValid) return null;

    const decoded = new TextDecoder().decode(base64UrlToBytes(dataPart));
    const payload = JSON.parse(decoded) as SessionPayload;

    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}