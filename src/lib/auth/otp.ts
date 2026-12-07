import { createHash, randomInt } from "node:crypto";
import { prisma } from "@/lib/db";

const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function hashCode(code: string): string {
  const secret = process.env.AUTH_SECRET ?? "decorhaus-dev";
  return createHash("sha256").update(`${code}:${secret}`).digest("hex");
}

export async function issueOtp(identifier: string, purpose = "PORTAL_LOGIN") {
  const code = String(randomInt(100000, 1000000));
  await prisma.otpCode.create({
    data: {
      identifier,
      codeHash: hashCode(code),
      purpose,
      expiresAt: new Date(Date.now() + TTL_MS),
    },
  });
  return code;
}

export async function verifyOtp(identifier: string, code: string, purpose = "PORTAL_LOGIN") {
  const record = await prisma.otpCode.findFirst({
    where: { identifier, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record) return { ok: false as const, reason: "expired" };
  if (record.attempts >= MAX_ATTEMPTS) return { ok: false as const, reason: "too_many_attempts" };

  const match = record.codeHash === hashCode(code);
  await prisma.otpCode.update({
    where: { id: record.id },
    data: match ? { consumedAt: new Date() } : { attempts: { increment: 1 } },
  });
  if (!match) return { ok: false as const, reason: "invalid" };
  return { ok: true as const };
}

export async function consumeOtp(identifier: string, code: string, purpose = "PORTAL_LOGIN") {
  return verifyOtp(identifier, code, purpose);
}
