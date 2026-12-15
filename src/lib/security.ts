export const safeUserSelect = {
  id: true,
  nameAr: true,
  nameEn: true,
  email: true,
  role: true,
  isApproved: true,
  createdAt: true,
} as const;

export function isSafeUrl(raw: string | null | undefined, allowRelativeUpload = false): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();

  if (allowRelativeUpload && trimmed.startsWith("/uploads/")) {
    return !trimmed.includes("..") && !trimmed.includes("\\");
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSafeRedirectPath(nextPath: string | null | undefined, fallback: string): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);

  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetLoginRateLimit(key: string) {
  loginAttempts.delete(key);
}