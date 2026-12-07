import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { normalizePakistaniPhone, phoneVariants } from "@/lib/auth/phone";
import { findOrCreateCustomer } from "@/lib/auth/customer";
import { verifyOtp } from "@/lib/auth/otp";
import { createSession } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ phone: z.string().min(7).max(24), code: z.string().regex(/^\d{6}$/) });

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!rateLimit(`otp-verify:${ip}`, 20, 10 * 60_000).allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  try {
    const { phone, code } = schema.parse(await request.json());
    const normalized = normalizePakistaniPhone(phone);
    if (!normalized) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });

    const result = await verifyOtp(normalized, code);
    if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 401 });

    const user = await findOrCreateCustomer(normalized);
    if (!user) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });

    const variants = phoneVariants(normalized);
    const leads = await prisma.lead.findMany({ where: { phone: { in: variants } }, select: { id: true } });
    const leadIds = leads.map((lead) => lead.id);
    if (leadIds.length) {
      await prisma.lead.updateMany({ where: { id: { in: leadIds }, userId: null }, data: { userId: user.id } });
      await prisma.booking.updateMany({ where: { leadId: { in: leadIds }, userId: null }, data: { userId: user.id } });
    }

    await createSession({
      id: user.id,
      email: user.email ?? `${normalized.replace(/\D/g, "")}@customer.decorhaus.pk`,
      name: user.name ?? normalized,
      role: "CUSTOMER",
    });

    return NextResponse.json({ ok: true, linkedLeads: leadIds.length });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "invalid" }, { status: 400 });
    return NextResponse.json({ error: "verify_failed" }, { status: 500 });
  }
}
