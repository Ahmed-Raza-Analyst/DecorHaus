import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { normalizePakistaniPhone } from "@/lib/auth/phone";
import { findOrCreateCustomer } from "@/lib/auth/customer";
import { issueOtp } from "@/lib/auth/otp";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ phone: z.string().min(7).max(24) });

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!rateLimit(`otp-ip:${ip}`, 10, 10 * 60_000).allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  try {
    const { phone } = schema.parse(await request.json());
    const normalized = normalizePakistaniPhone(phone);
    if (!normalized) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
    if (!rateLimit(`otp-phone:${normalized}`, 3, 10 * 60_000).allowed) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }

    const user = await findOrCreateCustomer(normalized);
    if (!user) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });

    const code = await issueOtp(normalized);
    const body = `Your DécorHaus login code is ${code}. It expires in 10 minutes.`;
    await prisma.notification.create({
      data: { channel: "WHATSAPP", recipient: normalized, subject: "DécorHaus login code", body, provider: "log", status: "SENT", sentAt: new Date() },
    });
    await prisma.job.create({ data: { type: "OTP_DELIVERY", payload: { userId: user.id, phone: normalized }, status: "SENT" } });

    return NextResponse.json({
      ok: true,
      phone: normalized,
      ...(process.env.NODE_ENV !== "production" ? { devCode: code } : {}),
    });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "invalid" }, { status: 400 });
    return NextResponse.json({ error: "otp_failed" }, { status: 500 });
  }
}
