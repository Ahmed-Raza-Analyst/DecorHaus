import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { findFreeStaff, isDateString, karachiDateString, parseKarachiDate, slotToMinutes } from "@/lib/booking/availability";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendBookingConfirmation } from "@/lib/notifications";

const schema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().regex(/^[0-9+\-\s]{10,16}$/),
  email: z.string().email().max(120).optional().or(z.literal("")),
  area: z.string().min(1).max(80),
  service: z.string().min(1).max(120),
  propertyType: z.string().max(40).optional(),
  budgetBand: z.string().max(40).optional(),
  packageSlug: z.string().max(40).optional(),
  visitType: z.enum(["HOME", "VIDEO", "STUDIO"]).default("HOME"),
  date: z.string().refine(isDateString, "invalid_date"),
  slot: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(1200).optional(),
  designToken: z.string().max(40).optional(),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
});

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!rateLimit(`booking:${ip}`, 6, 10 * 60_000).allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  try {
    const data = schema.parse(await request.json());
    if (data.website) return NextResponse.json({ ok: true });

    const today = karachiDateString();
    const day = new Date(`${data.date}T12:00:00+05:00`).getTime();
    const start = new Date(`${today}T12:00:00+05:00`).getTime();
    if (day < start || day > start + 90 * 86400000) {
      return NextResponse.json({ error: "invalid_date" }, { status: 400 });
    }
    if (slotToMinutes(data.slot) === null) {
      return NextResponse.json({ error: "invalid_slot" }, { status: 400 });
    }

    const staffId = await findFreeStaff(data.date, data.slot);
    if (!staffId) return NextResponse.json({ error: "slot_taken" }, { status: 409 });

    const design = data.designToken
      ? await prisma.design.findUnique({ where: { token: data.designToken }, select: { id: true } })
      : null;
    if (data.designToken && !design) {
      return NextResponse.json({ error: "invalid_design" }, { status: 400 });
    }

    const preferredDate = parseKarachiDate(data.date);
    const existing = await prisma.lead.findFirst({ where: { phone: data.phone } });

    const duplicate = existing
      ? await prisma.booking.findFirst({
          where: { leadId: existing.id, date: preferredDate, slot: data.slot, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] } },
        })
      : null;
    if (duplicate) return NextResponse.json({ error: "slot_taken", reference: duplicate.ref }, { status: 409 });

    const booking = await prisma.$transaction(async (tx) => {
      const lead = existing
        ? await tx.lead.update({
            where: { id: existing.id },
            data: {
              name: data.name,
              email: data.email || existing.email,
              area: data.area,
              propertyType: data.propertyType || existing.propertyType,
              service: data.service,
              packageSlug: data.packageSlug || existing.packageSlug,
              budgetBand: data.budgetBand || existing.budgetBand,
              preferredDate,
              timeSlot: data.slot,
              visitType: data.visitType,
              notes: data.notes || existing.notes,
              designId: design?.id ?? existing.designId,
              status: "VISIT_BOOKED",
              source: existing.source || "WEBSITE",
            },
          })
        : await tx.lead.create({
            data: {
              ref: `DH-L-${Date.now().toString(36).toUpperCase()}`,
              name: data.name,
              phone: data.phone,
              email: data.email || null,
              area: data.area,
              propertyType: data.propertyType || null,
              service: data.service,
              packageSlug: data.packageSlug || null,
              budgetBand: data.budgetBand || null,
              preferredDate,
              timeSlot: data.slot,
              visitType: data.visitType,
              notes: data.notes || null,
              designId: design?.id ?? null,
              status: "VISIT_BOOKED",
              source: "WEBSITE",
            },
          });

      const year = new Date().getFullYear();
      const existingRefs = await tx.booking.findMany({
        where: { ref: { startsWith: `DH-${year}-` } },
        select: { ref: true },
      });
      const nextNumber = existingRefs.reduce((max, item) => {
        const value = Number(item.ref.slice(`DH-${year}-`.length));
        return Number.isFinite(value) ? Math.max(max, value) : max;
      }, 0) + 1;
      return tx.booking.create({
        data: {
          ref: `DH-${year}-${String(nextNumber).padStart(4, "0")}`,
          leadId: lead.id,
          staffId,
          area: data.area,
          date: preferredDate,
          slot: data.slot,
          visitType: data.visitType,
          status: "CONFIRMED",
          notes: data.notes || null,
        },
      });
    });

    await sendBookingConfirmation(booking, { phone: data.phone, email: data.email || null });

    return NextResponse.json({
      ok: true,
      reference: booking.ref,
      date: data.date,
      slot: data.slot,
      area: data.area,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "invalid", issues: error.issues }, { status: 400 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "slot_taken" }, { status: 409 });
    }
    return NextResponse.json({ error: "booking_failed" }, { status: 500 });
  }
}
