import { createHmac, timingSafeEqual } from "node:crypto";

export type AdminOtpPurpose = "sign_in" | "password_reset";

export const ADMIN_OTP_TTL_MS = 10 * 60 * 1000;
export const ADMIN_OTP_SEND_COOLDOWN_MS = 60 * 1000;

export function hashAdminOtp(email: string, code: string, purpose: AdminOtpPurpose): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET not configured");
  const message = purpose === "sign_in" ? `${email}:${code}` : `${purpose}:${email}:${code}`;
  return createHmac("sha256", secret)
    .update(message)
    .digest("hex");
}

export function matchesAdminOtp(
  email: string,
  code: string,
  storedHash: string,
  purpose: AdminOtpPurpose
): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const suppliedHash = Buffer.from(hashAdminOtp(email, code, purpose), "hex");
  const expectedHash = Buffer.from(storedHash, "hex");
  return (
    expectedHash.length === suppliedHash.length &&
    timingSafeEqual(expectedHash, suppliedHash)
  );
}
