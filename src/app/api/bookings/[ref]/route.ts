import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { findFreeStaff, isDateString, karachiDateString, parseKarachiDate, slotToMinutes } from "@/lib/booking/availability";
import { phoneVariants } from "@/lib/auth/phone";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  phone: z.string().min(7).max(24),
  action: z.enum(["reschedule", "cancel"]),
  date: z.string().optional(),
  slot: z.string().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ ref: string }> }) {
  const ip = clientIp(request);
  if (!rateLimit(`booking-manage:${ip}`, 20, 10 * 60_000).allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  try {
    const { ref } = await params;
    const data = schema.parse(await request.json());
    const booking = await prisma.booking.findUnique({ where: { ref }, include: { lead: true } });
    if (!booking || !phoneVariants(data.phone).includes(booking.lead.phone)) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
      return NextResponse.json({ error: "closed" }, { status: 409 });
    }

    if (data.action === "cancel") {
      await prisma.booking.update({ where: { id: booking.id }, data: { status: "CANCELLED" } });
      await prisma.notification.create({
        data: {
          channel: "WHATSAPP",
          recipient: booking.lead.phone,
          subject: `Booking ${ref} cancelled`,
          body: "Your DécorHaus site visit was cancelled.",
          provider: "log",
          status: "SENT",
          sentAt: new Date(),
        },
      });
      return NextResponse.json({ ok: true, status: "CANCELLED" });
    }

    if (!data.date || !data.slot || !isDateString(data.date) || slotToMinutes(data.slot) === null) {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }
    const today = karachiDateString();
    const day = new Date(`${data.date}T12:00:00+05:00`).getTime();
    const start = new Date(`${today}T12:00:00+05:00`).getTime();
    if (day < start || day > start + 90 * 86400000) {
      return NextResponse.json({ error: "invalid_date" }, { status: 400 });
    }
    const staffId = await findFreeStaff(data.date, data.slot, booking.id);
    if (!staffId) return NextResponse.json({ error: "slot_taken" }, { status: 409 });
    const date = parseKarachiDate(data.date);
    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { date, slot: data.slot, staffId, status: "RESCHEDULED" },
    });
    await prisma.lead.update({ where: { id: booking.leadId }, data: { preferredDate: date, timeSlot: data.slot } });
    await prisma.notification.create({
      data: {
        channel: "WHATSAPP",
        recipient: booking.lead.phone,
        subject: `Booking ${ref} rescheduled`,
        body: `Your DécorHaus visit is now ${data.date} at ${data.slot}.`,
        provider: "log",
        status: "SENT",
        sentAt: new Date(),
      },
    });
    return NextResponse.json({ ok: true, status: updated.status, date: data.date, slot: data.slot });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "invalid" }, { status: 400 });
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
