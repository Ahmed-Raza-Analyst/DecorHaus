"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireOwner, requireStaff } from "@/lib/auth/session";
import { parseKarachiDate, slotToMinutes } from "@/lib/booking/availability";

async function audit(actorId: string, actorName: string, action: string, entity: string, entityId: string, meta?: object) {
  await prisma.auditLog.create({ data: { actorId, actorName, action, entity, entityId, meta: meta ?? undefined } });
}

const LEAD_STATUSES = ["NEW", "CONTACTED", "VISIT_BOOKED", "VISIT_DONE", "QUOTE_SENT", "WON", "LOST"] as const;
const BOOKING_STATUSES = ["PENDING", "CONFIRMED", "RESCHEDULED", "COMPLETED", "CANCELLED"] as const;

export async function updateLeadStatus(formData: FormData) {
  const session = await requireStaff();
  const leadId = String(formData.get("leadId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!leadId || !LEAD_STATUSES.includes(status as (typeof LEAD_STATUSES)[number])) return;
  const lostReason = String(formData.get("lostReason") ?? "").trim() || null;
  await prisma.lead.update({
    where: { id: leadId },
    data: { status: status as (typeof LEAD_STATUSES)[number], lostReason: status === "LOST" ? lostReason : null },
  });
  await audit(session.id, session.name, "lead.status", "Lead", leadId, { status });
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${leadId}`);
  revalidatePath("/admin");
}

export async function addLeadNote(formData: FormData) {
  const session = await requireStaff();
  const leadId = String(formData.get("leadId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!leadId || body.length < 1) return;
  await prisma.leadNote.create({ data: { leadId, body: body.slice(0, 2000), authorId: session.id } });
  revalidatePath(`/admin/leads/${leadId}`);
}

export async function assignLead(formData: FormData) {
  const session = await requireStaff();
  const leadId = String(formData.get("leadId") ?? "");
  const ownerId = String(formData.get("ownerId") ?? "") || null;
  if (!leadId) return;
  await prisma.lead.update({ where: { id: leadId }, data: { ownerId } });
  await audit(session.id, session.name, "lead.assign", "Lead", leadId, { ownerId });
  revalidatePath(`/admin/leads/${leadId}`);
  revalidatePath("/admin/leads");
}

export async function updateBookingStatus(formData: FormData) {
  const session = await requireStaff();
  const bookingId = String(formData.get("bookingId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!bookingId || !BOOKING_STATUSES.includes(status as (typeof BOOKING_STATUSES)[number])) return;
  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: status as (typeof BOOKING_STATUSES)[number] },
    include: { lead: true },
  });
  await audit(session.id, session.name, "booking.status", "Booking", bookingId, { status });
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  if (booking.leadId) revalidatePath(`/admin/leads/${booking.leadId}`);
}

export async function rescheduleBooking(formData: FormData) {
  const session = await requireStaff();
  const bookingId = String(formData.get("bookingId") ?? "");
  const dateValue = String(formData.get("date") ?? "");
  const slot = String(formData.get("slot") ?? "");
  const staffId = String(formData.get("staffId") ?? "");
  if (!bookingId || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || slotToMinutes(slot) === null || !staffId) {
    redirect("/admin/bookings?error=invalid");
  }
  const date = parseKarachiDate(dateValue);
  const weekday = new Date(`${dateValue}T12:00:00+05:00`).getUTCDay();
  const [window, timeOff, clash] = await Promise.all([
    prisma.staffAvailability.findFirst({ where: { staffId, weekday, active: true } }),
    prisma.timeOff.findFirst({ where: { staffId, date } }),
    prisma.booking.findFirst({
      where: { staffId, date, slot, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] }, id: { not: bookingId } },
    }),
  ]);
  const minutes = slotToMinutes(slot) ?? -1;
  if (!window || timeOff || clash || minutes < window.startMinute || minutes + window.slotMinutes > window.endMinute) {
    redirect(`/admin/bookings?error=conflict&date=${dateValue}`);
  }
  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: { date, slot, staffId, status: "RESCHEDULED" },
  });
  if (booking.leadId) {
    await prisma.lead.update({ where: { id: booking.leadId }, data: { preferredDate: date, timeSlot: slot } });
  }
  await audit(session.id, session.name, "booking.reschedule", "Booking", bookingId, { date: dateValue, slot, staffId });
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  redirect(`/admin/bookings?date=${dateValue}&ok=rescheduled`);
}

export async function saveAvailability(formData: FormData) {
  const session = await requireStaff();
  const staffId = String(formData.get("staffId") ?? "");
  const weekday = Number(formData.get("weekday"));
  const start = String(formData.get("start") ?? "");
  const end = String(formData.get("end") ?? "");
  const slotMinutes = Number(formData.get("slotMinutes") ?? 60);
  const active = formData.get("active") === "on";
  const startMinutes = slotToMinutes(start);
  const endMinutes = slotToMinutes(end);
  if (!staffId || weekday < 0 || weekday > 6 || startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
    redirect("/admin/availability?error=invalid");
  }
  await prisma.staffAvailability.upsert({
    where: { staffId_weekday: { staffId, weekday } },
    update: { startMinute: startMinutes, endMinute: endMinutes, slotMinutes, active },
    create: { staffId, weekday, startMinute: startMinutes, endMinute: endMinutes, slotMinutes, active },
  });
  await audit(session.id, session.name, "availability.save", "StaffAvailability", `${staffId}:${weekday}`);
  revalidatePath("/admin/availability");
}

export async function addTimeOff(formData: FormData) {
  const session = await requireStaff();
  const staffId = String(formData.get("staffId") ?? "");
  const dateValue = String(formData.get("date") ?? "");
  const reason = String(formData.get("reason") ?? "").trim() || null;
  if (!staffId || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return;
  await prisma.timeOff.upsert({
    where: { staffId_date: { staffId, date: parseKarachiDate(dateValue) } },
    update: { reason },
    create: { staffId, date: parseKarachiDate(dateValue), reason },
  });
  await audit(session.id, session.name, "timeoff.add", "TimeOff", staffId, { date: dateValue });
  revalidatePath("/admin/availability");
}

export async function removeTimeOff(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.timeOff.delete({ where: { id } }).catch(() => null);
  revalidatePath("/admin/availability");
}

export async function moderateReview(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const reply = String(formData.get("reply") ?? "").trim() || null;
  if (!id || !["APPROVED", "HIDDEN", "PENDING"].includes(status)) return;
  await prisma.review.update({ where: { id }, data: { status: status as "APPROVED" | "HIDDEN" | "PENDING", reply } });
  await audit(session.id, session.name, "review.moderate", "Review", id, { status });
  revalidatePath("/admin/reviews");
}

const QUOTE_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "DECLINED", "EXPIRED"] as const;

export async function createQuote(formData: FormData) {
  const session = await requireStaff();
  const leadId = String(formData.get("leadId") ?? "") || null;
  const areaSqft = Number(formData.get("areaSqft"));
  const rooms = Number(formData.get("rooms"));
  const packageId = String(formData.get("packageId") ?? "SIGNATURE");
  const addOnIds = formData.getAll("addOnIds").map(String);
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const { getPricingSettings } = await import("@/lib/settings");
  const { computeQuote } = await import("@/lib/pricing");
  const settings = await getPricingSettings();
  let breakdown;
  try {
    breakdown = computeQuote({ areaSqft, rooms, packageId: packageId as "SIGNATURE", addOnIds }, settings);
  } catch {
    redirect("/admin/quotes/new?error=invalid");
  }

  const lead = leadId ? await prisma.lead.findUnique({ where: { id: leadId } }) : null;
  const lines = [
    ...(breakdown.packageId === "DESIGN_ONLY" ? [] : [{ description: `${breakdown.packageId} execution`, qty: breakdown.areaSqft, unit: "sqft", unitPrice: Math.round(breakdown.executionCost / breakdown.areaSqft) }]),
    { description: `Design fee (${breakdown.designFeeBasis === "PER_ROOM" ? "per room" : "per sqft"})`, qty: 1, unit: "lot", unitPrice: breakdown.designFee },
    ...(breakdown.pmFee > 0 ? [{ description: "Project management", qty: 1, unit: "lot", unitPrice: breakdown.pmFee }] : []),
    ...breakdown.addOnLines.map((addOn) => ({ description: addOn.labelEn, qty: 1, unit: "lot", unitPrice: addOn.price })),
  ];

  const now = new Date();
  const quote = await prisma.quote.create({
    data: {
      number: `DH-Q-${now.getFullYear()}-${Date.now().toString(36).slice(-5).toUpperCase()}`,
      leadId,
      designId: lead?.designId ?? null,
      status: "DRAFT",
      settingsVersion: breakdown.settingsVersion,
      executionCost: breakdown.executionCost,
      designFee: breakdown.designFee,
      pmFee: breakdown.pmFee,
      addOns: breakdown.addOns,
      total: breakdown.total,
      lines,
      breakdown: { ...breakdown, input: { areaSqft, rooms, packageId, addOnIds } },
      validUntil: new Date(now.getTime() + 30 * 86400000),
      handoverDate: breakdown.guaranteedDays ? new Date(now.getTime() + breakdown.guaranteedDays * 86400000) : null,
      notes,
    },
  });
  await audit(session.id, session.name, "quote.create", "Quote", quote.id, { total: quote.total });
  revalidatePath("/admin/quotes");
  redirect(`/admin/quotes/${quote.id}`);
}

export async function updateQuoteStatus(formData: FormData) {
  const session = await requireStaff();
  const quoteId = String(formData.get("quoteId") ?? "");
  const status = String(formData.get("status") ?? "");
  const acceptedName = String(formData.get("acceptedName") ?? "").trim() || null;
  if (!quoteId || !QUOTE_STATUSES.includes(status as (typeof QUOTE_STATUSES)[number])) return;
  const quote = await prisma.quote.update({
    where: { id: quoteId },
    data: {
      status: status as (typeof QUOTE_STATUSES)[number],
      acceptedAt: status === "ACCEPTED" ? new Date() : null,
      acceptedName: status === "ACCEPTED" ? acceptedName : null,
    },
  });
  if (quote.leadId) {
    await prisma.lead.update({
      where: { id: quote.leadId },
      data: { status: status === "ACCEPTED" ? "WON" : status === "SENT" ? "QUOTE_SENT" : status === "DECLINED" ? "LOST" : undefined },
    });
  }
  await audit(session.id, session.name, "quote.status", "Quote", quoteId, { status });
  revalidatePath("/admin/quotes");
  revalidatePath(`/admin/quotes/${quoteId}`);
  if (quote.leadId) revalidatePath(`/admin/leads/${quote.leadId}`);
}

export async function convertQuoteToProject(formData: FormData) {
  const session = await requireStaff();
  const quoteId = String(formData.get("quoteId") ?? "");
  const quote = await prisma.quote.findUnique({ where: { id: quoteId }, include: { project: true, lead: true } });
  if (!quote || quote.project) redirect(`/admin/quotes/${quoteId}`);

  let userId = quote.userId;
  if (!userId && quote.lead) {
    if (quote.lead.userId) userId = quote.lead.userId;
    else {
      const existing = await prisma.user.findFirst({ where: { phone: quote.lead.phone } });
      const customer = existing ?? await prisma.user.create({
        data: { name: quote.lead.name, phone: quote.lead.phone, email: quote.lead.email ?? null },
      });
      userId = customer.id;
      await prisma.lead.update({ where: { id: quote.lead.id }, data: { userId: customer.id, status: "WON" } });
    }
  }
  if (!userId) redirect(`/admin/quotes/${quoteId}?error=no_customer`);

  const breakdown = quote.breakdown as { guaranteedDays?: number } | null;
  const days = Math.max(7, breakdown?.guaranteedDays ?? 21);
  const start = new Date();
  const guaranteed = new Date(start.getTime() + days * 86400000);
  const code = `DH-P-${start.getFullYear()}-${Date.now().toString(36).slice(-5).toUpperCase()}`;
  const project = await prisma.project.create({
    data: {
      code,
      quoteId: quote.id,
      userId,
      name: quote.lead?.name ? `${quote.lead.name} — ${quote.lead.area}` : `Project ${code}`,
      area: quote.lead?.area ?? "Karachi",
      status: "PLANNING",
      startDate: start,
      guaranteedDate: guaranteed,
      pmFeeBase: quote.pmFee,
      milestones: {
        create: [
          { title: "Site measurement and mood board", dueDate: new Date(start.getTime() + Math.round(days * 0.2) * 86400000), sort: 1 },
          { title: "Procurement and installation", dueDate: new Date(start.getTime() + Math.round(days * 0.75) * 86400000), sort: 2 },
          { title: "Styling and handover", dueDate: guaranteed, sort: 3 },
        ],
      },
    },
  });
  await prisma.quote.update({ where: { id: quoteId }, data: { status: "ACCEPTED", acceptedAt: new Date() } });
  await audit(session.id, session.name, "quote.convert", "Project", project.id, { quoteId });
  revalidatePath("/admin/projects");
  revalidatePath(`/admin/quotes/${quoteId}`);
  redirect(`/admin/projects/${project.id}`);
}

export async function toggleMilestone(formData: FormData) {
  const session = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const completed = formData.get("completed") === "on";
  if (!id) return;
  const milestone = await prisma.milestone.update({
    where: { id },
    data: { completedAt: completed ? new Date() : null },
  });
  await audit(session.id, session.name, "milestone.toggle", "Milestone", id, { completed });
  revalidatePath(`/admin/projects/${milestone.projectId}`);
}

export async function updateProjectStatus(formData: FormData) {
  const session = await requireStaff();
  const projectId = String(formData.get("projectId") ?? "");
  const status = String(formData.get("status") ?? "");
  const allowed = ["PLANNING", "IN_PROGRESS", "ON_HOLD", "HANDOVER_DUE", "COMPLETED", "CANCELLED"];
  if (!projectId || !allowed.includes(status)) return;
  const project = await prisma.project.update({
    where: { id: projectId },
    data: { status: status as "PLANNING", handoverDate: status === "COMPLETED" ? new Date() : null },
  });
  await audit(session.id, session.name, "project.status", "Project", projectId, { status });
  revalidatePath(`/admin/projects/${project.id}`);
  revalidatePath("/admin/projects");
  revalidatePath("/admin");
}

export async function addProgressUpdate(formData: FormData) {
  const session = await requireStaff();
  const projectId = String(formData.get("projectId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const photoUrl = String(formData.get("photoUrl") ?? "").trim() || null;
  if (!projectId || body.length < 2) return;
  await prisma.progressUpdate.create({ data: { projectId, body: body.slice(0, 2000), photoUrl, authorId: session.id } });
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function recordPayment(formData: FormData) {
  const session = await requireStaff();
  const projectId = String(formData.get("projectId") ?? "") || null;
  const quoteId = String(formData.get("quoteId") ?? "") || null;
  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") ?? "BANK").trim();
  const reference = String(formData.get("reference") ?? "").trim() || null;
  const note = String(formData.get("note") ?? "").trim() || null;
  if (!Number.isFinite(amount) || amount <= 0) return;
  const payment = await prisma.payment.create({
    data: {
      number: `DH-PAY-${Date.now().toString(36).toUpperCase()}`,
      projectId,
      quoteId,
      amount: Math.round(amount),
      method,
      reference,
      note,
      status: "PENDING",
    },
  });
  await audit(session.id, session.name, "payment.record", "Payment", payment.id, { amount, projectId });
  revalidatePath("/admin/payments");
  if (projectId) revalidatePath(`/admin/projects/${projectId}`);
}

export async function verifyPayment(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["VERIFIED", "REJECTED", "REFUNDED"].includes(status)) return;
  const payment = await prisma.payment.update({
    where: { id },
    data: { status: status as "VERIFIED", verifiedById: status === "VERIFIED" ? session.id : null, paidAt: status === "VERIFIED" ? new Date() : null },
  });
  await audit(session.id, session.name, "payment.verify", "Payment", id, { status });
  revalidatePath("/admin/payments");
  if (payment.projectId) revalidatePath(`/admin/projects/${payment.projectId}`);
}

function list(value: FormDataEntryValue | null): string[] {
  return String(value ?? "").split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
}

export async function saveContent(formData: FormData) {
  const session = await requireStaff();
  const type = String(formData.get("type") ?? "");
  const id = String(formData.get("id") ?? "new");
  const isNew = id === "new";
  const str = (key: string) => String(formData.get(key) ?? "").trim();

  try {
    if (type === "blog") {
      const status = str("status") === "DRAFT" ? "DRAFT" : "PUBLISHED";
      const data = {
        slug: str("slug"),
        titleEn: str("titleEn"),
        titleUr: str("titleUr") || str("titleEn"),
        excerptEn: str("excerptEn"),
        excerptUr: str("excerptUr") || str("excerptEn"),
        bodyEn: str("bodyEn"),
        bodyUr: str("bodyUr") || str("bodyEn"),
        category: str("category") || "Guides",
        coverUrl: str("coverUrl") || null,
        status: status as "DRAFT",
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      };
      if (!data.slug || !data.titleEn || !data.bodyEn) redirect("/admin/content?error=missing");
      if (isNew) await prisma.blogPost.create({ data });
      else await prisma.blogPost.update({ where: { id }, data });
    } else if (type === "project") {
      const titleEn = str("titleEn");
      const existing = isNew ? null : await prisma.showcaseProject.findUnique({ where: { id } });
      const oldImages = Array.isArray(existing?.images) ? (existing.images as { src: string; altEn?: string; altUr?: string; illustration?: boolean }[]) : [];
      const images = list(formData.get("imageUrls")).map((src) => oldImages.find((image) => image.src === src) ?? { src, altEn: titleEn, altUr: str("titleUr") || titleEn, illustration: true });
      const materials = list(formData.get("materials")).map((line) => {
        const [en, ur] = line.split("|");
        return { nameEn: en.trim(), nameUr: (ur ?? en).trim() };
      });
      const data = {
        slug: str("slug"),
        titleEn,
        titleUr: str("titleUr") || titleEn,
        category: str("category") || "Residential",
        area: str("area") || "Karachi",
        budgetBand: str("budgetBand") || "Rs 3–5 lakh",
        style: str("style") || "Warm minimal",
        daysPromised: Number(formData.get("daysPromised") ?? 14),
        daysDelivered: Number(formData.get("daysDelivered") ?? 14),
        descriptionEn: str("descriptionEn"),
        descriptionUr: str("descriptionUr") || str("descriptionEn"),
        images,
        beforeAfter: { before: str("beforeUrl"), after: str("afterUrl"), illustration: true },
        materials,
        featured: formData.get("featured") === "on",
        published: formData.get("published") === "on",
      };
      if (!data.slug || !titleEn) redirect("/admin/content?error=missing");
      if (isNew) await prisma.showcaseProject.create({ data });
      else await prisma.showcaseProject.update({ where: { id }, data });
    } else if (type === "page") {
      const data = {
        slug: str("slug"),
        titleEn: str("titleEn"),
        titleUr: str("titleUr") || str("titleEn"),
        bodyEn: str("bodyEn"),
        bodyUr: str("bodyUr") || str("bodyEn"),
        status: (str("status") === "DRAFT" ? "DRAFT" : "PUBLISHED") as "DRAFT",
      };
      if (!data.slug || !data.titleEn) redirect("/admin/content?error=missing");
      if (isNew) await prisma.contentPage.create({ data });
      else await prisma.contentPage.update({ where: { id }, data });
    } else if (type === "faq") {
      const data = {
        questionEn: str("questionEn"),
        questionUr: str("questionUr") || str("questionEn"),
        answerEn: str("answerEn"),
        answerUr: str("answerUr") || str("answerEn"),
        group: str("group") || "General",
        sort: Number(formData.get("sort") ?? 0),
        published: formData.get("published") === "on",
      };
      if (!data.questionEn || !data.answerEn) redirect("/admin/content?error=missing");
      if (isNew) await prisma.faq.create({ data });
      else await prisma.faq.update({ where: { id }, data });
    } else {
      redirect("/admin/content");
    }
    await audit(session.id, session.name, "content.save", type, id);
    revalidatePath("/admin/content");
    revalidatePath("/");
    redirect(`/admin/content?ok=saved`);
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    redirect(`/admin/content?error=save`);
  }
}

export async function deleteContent(formData: FormData) {
  const session = await requireOwner();
  const type = String(formData.get("type") ?? "");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  if (type === "blog") await prisma.blogPost.delete({ where: { id } }).catch(() => null);
  if (type === "project") await prisma.showcaseProject.delete({ where: { id } }).catch(() => null);
  if (type === "page") await prisma.contentPage.delete({ where: { id } }).catch(() => null);
  if (type === "faq") await prisma.faq.delete({ where: { id } }).catch(() => null);
  await audit(session.id, session.name, "content.delete", type, id);
  revalidatePath("/admin/content");
  redirect("/admin/content?ok=deleted");
}

export async function saveSiteSettings(formData: FormData) {
  const session = await requireOwner();
  const { getSiteSettings } = await import("@/lib/settings");
  const current = await getSiteSettings();
  const str = (key: string) => String(formData.get(key) ?? "").trim();
  const num = (key: string, fallback: number) => {
    const value = Number(formData.get(key));
    return Number.isFinite(value) ? value : fallback;
  };

  const contact = {
    ...current.contact,
    phone: str("phone") || current.contact.phone,
    whatsapp: str("whatsapp").replace(/\D/g, "") || current.contact.whatsapp,
    email: str("email") || current.contact.email,
    address: str("address") || current.contact.address,
    mapUrl: str("mapUrl") || current.contact.mapUrl,
    hours: str("hours") || current.contact.hours,
    ownerConfirmed: true,
  };
  const social = {
    instagram: str("instagram") || current.social.instagram,
    facebook: str("facebook") || current.social.facebook,
  };
  const flags = {
    aiRender: formData.get("aiRender") === "on",
    onlinePayments: formData.get("onlinePayments") === "on",
  };
  const guarantee = {
    perDay: num("guaranteePerDay", current.guarantee.perDay),
    warrantyMonths: {
      ESSENTIAL: num("warrantyEssential", current.guarantee.warrantyMonths.ESSENTIAL ?? 6),
      SIGNATURE: num("warrantySignature", current.guarantee.warrantyMonths.SIGNATURE ?? 6),
      PREMIUM: num("warrantyPremium", current.guarantee.warrantyMonths.PREMIUM ?? 12),
    },
  };
  const split = str("milestoneSplit").split(",").map((value) => Number(value.trim())).filter((value) => Number.isFinite(value) && value > 0);
  const paymentTerms = {
    milestoneSplit: split.length ? split : current.paymentTerms.milestoneSplit,
    instalments: num("instalments", current.paymentTerms.instalments),
    instalmentMinTotal: num("instalmentMinTotal", current.paymentTerms.instalmentMinTotal),
    instalmentMarkup: num("instalmentMarkup", current.paymentTerms.instalmentMarkup),
  };
  const travelFee = num("travelFee", current.travelFee);
  const ga4Id = str("ga4Id");
  const metaPixelId = str("metaPixelId").replace(/\D/g, "");
  const integrations = {
    whatsappApiNumber: str("whatsappApiNumber").replace(/\D/g, ""),
    whatsappTemplate: str("whatsappTemplate") || current.integrations.whatsappTemplate,
    emailProvider: (["resend", "smtp", "log"].includes(str("emailProvider")) ? str("emailProvider") : current.integrations.emailProvider) as "resend" | "smtp" | "log",
    emailFrom: str("emailFrom") || current.integrations.emailFrom,
    ga4Id: /^G-[A-Z0-9]{4,20}$/i.test(ga4Id) ? ga4Id.toUpperCase() : "",
    metaPixelId: /^\d{6,20}$/.test(metaPixelId) ? metaPixelId : "",
    aiRenderProvider: (["none", "openai", "stability"].includes(str("aiRenderProvider")) ? str("aiRenderProvider") : "none") as "none" | "openai" | "stability",
  };

  await prisma.$transaction([
    prisma.appSetting.upsert({ where: { key: "contact" }, update: { value: contact }, create: { key: "contact", value: contact } }),
    prisma.appSetting.upsert({ where: { key: "social" }, update: { value: social }, create: { key: "social", value: social } }),
    prisma.appSetting.upsert({ where: { key: "flags" }, update: { value: flags }, create: { key: "flags", value: flags } }),
    prisma.appSetting.upsert({ where: { key: "guarantee" }, update: { value: guarantee }, create: { key: "guarantee", value: guarantee } }),
    prisma.appSetting.upsert({ where: { key: "paymentTerms" }, update: { value: paymentTerms }, create: { key: "paymentTerms", value: paymentTerms } }),
    prisma.appSetting.upsert({ where: { key: "travelFee" }, update: { value: travelFee }, create: { key: "travelFee", value: travelFee } }),
    prisma.appSetting.upsert({ where: { key: "integrations" }, update: { value: integrations }, create: { key: "integrations", value: integrations } }),
  ]);
  await audit(session.id, session.name, "settings.site", "AppSetting", "site");
  revalidatePath("/admin/settings");
  revalidatePath("/");
  redirect("/admin/settings?ok=site");
}

export async function savePricingSettings(formData: FormData) {
  const session = await requireOwner();
  const { getPricingSettings } = await import("@/lib/settings");
  const current = await getPricingSettings();
  const num = (key: string, fallback: number) => {
    const value = Number(formData.get(key));
    return Number.isFinite(value) ? value : fallback;
  };
  let pmTiers: unknown;
  try {
    pmTiers = JSON.parse(String(formData.get("pmTiers") ?? "[]"));
    if (!Array.isArray(pmTiers) || pmTiers.length === 0) throw new Error("bad");
  } catch {
    redirect("/admin/settings?error=tiers");
  }

  const addOns = current.addOns.map((addOn) => ({
    ...addOn,
    labelEn: String(formData.get(`addon-${addOn.id}-labelEn`) ?? addOn.labelEn).trim() || addOn.labelEn,
    labelUr: String(formData.get(`addon-${addOn.id}-labelUr`) ?? addOn.labelUr).trim() || addOn.labelUr,
    price: num(`addon-${addOn.id}-price`, addOn.price),
  }));
  const newId = String(formData.get("newAddonId") ?? "").trim();
  const newPrice = Number(formData.get("newAddonPrice"));
  if (newId && Number.isFinite(newPrice) && newPrice > 0) {
    addOns.push({
      id: newId.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      labelEn: String(formData.get("newAddonLabelEn") ?? newId).trim(),
      labelUr: String(formData.get("newAddonLabelUr") ?? newId).trim(),
      price: Math.round(newPrice),
    });
  }

  const version = current.version + 1;
  await prisma.$transaction([
    prisma.pricingSettings.updateMany({ where: { active: true }, data: { active: false } }),
    prisma.pricingSettings.create({
      data: {
        version,
        rates: {
          ESSENTIAL: num("rateEssential", current.rates.ESSENTIAL),
          SIGNATURE: num("rateSignature", current.rates.SIGNATURE),
          PREMIUM: num("ratePremium", current.rates.PREMIUM),
        },
        designFeePerRoom: num("designFeePerRoom", current.designFeePerRoom),
        designFeePerSqft: num("designFeePerSqft", current.designFeePerSqft),
        pmTiers,
        pmMode: String(formData.get("pmMode") ?? current.pmMode) === "WHOLE" ? "WHOLE" : "MARGINAL",
        addOns,
        guaranteePerDay: num("guaranteePerDay", current.guaranteePerDay),
        active: true,
        note: `Updated by ${session.name}`,
      },
    }),
  ]);
  await audit(session.id, session.name, "settings.pricing", "PricingSettings", String(version));
  revalidatePath("/admin/settings");
  revalidatePath("/pricing");
  revalidatePath("/");
  redirect("/admin/settings?ok=pricing");
}

export async function createSupplier(formData: FormData) {
  const session = await requireStaff();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return;
  const supplier = await prisma.supplier.create({
    data: {
      name,
      category: String(formData.get("category") ?? "General").trim(),
      contact: String(formData.get("contact") ?? "").trim(),
      area: String(formData.get("area") ?? "").trim() || null,
      commissionRate: Math.max(0, Math.min(100, Number(formData.get("commissionRate") ?? 0))),
      paymentTerms: String(formData.get("paymentTerms") ?? "").trim() || null,
      rating: formData.get("rating") ? Math.max(0, Math.min(5, Number(formData.get("rating")))) : null,
    },
  });
  await audit(session.id, session.name, "supplier.create", "Supplier", supplier.id, { name });
  revalidatePath("/admin/suppliers");
}

export async function updateSupplier(formData: FormData) {
  const session = await requireStaff();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.supplier.update({
    where: { id },
    data: {
      name: String(formData.get("name") ?? "").trim() || undefined,
      category: String(formData.get("category") ?? "").trim() || undefined,
      contact: String(formData.get("contact") ?? "").trim() || undefined,
      area: String(formData.get("area") ?? "").trim() || null,
      commissionRate: Math.max(0, Math.min(100, Number(formData.get("commissionRate") ?? 0))),
      paymentTerms: String(formData.get("paymentTerms") ?? "").trim() || null,
      rating: formData.get("rating") ? Math.max(0, Math.min(5, Number(formData.get("rating")))) : null,
    },
  });
  await audit(session.id, session.name, "supplier.update", "Supplier", id);
  revalidatePath("/admin/suppliers");
}

export async function createProduct(formData: FormData) {
  const session = await requireStaff();
  const name = String(formData.get("name") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim().toUpperCase();
  const price = Math.round(Number(formData.get("price") ?? 0));
  if (!name || !sku || price < 0) return;
  const product = await prisma.product.create({
    data: {
      sku,
      name,
      category: String(formData.get("category") ?? "General").trim(),
      unit: String(formData.get("unit") ?? "piece").trim(),
      price,
      leadTime: String(formData.get("leadTime") ?? "").trim() || null,
      imageUrl: String(formData.get("imageUrl") ?? "").trim() || null,
      supplierId: String(formData.get("supplierId") ?? "") || null,
    },
  });
  await audit(session.id, session.name, "product.create", "Product", product.id, { sku, price });
  revalidatePath("/admin/suppliers");
}

export async function bulkUpdateProductPrices(formData: FormData) {
  const session = await requireStaff();
  const csv = String(formData.get("csv") ?? "");
  let updated = 0;
  for (const line of csv.split(/\r?\n/)) {
    const [sku, priceText] = line.split(",").map((part) => part.trim());
    const price = Math.round(Number(priceText));
    if (!sku || !Number.isFinite(price) || price < 0) continue;
    const result = await prisma.product.updateMany({ where: { sku: sku.toUpperCase() }, data: { price } });
    updated += result.count;
  }
  await audit(session.id, session.name, "product.bulk_price", "Product", "bulk", { updated });
  revalidatePath("/admin/suppliers");
}

export async function createPurchase(formData: FormData) {
  const session = await requireStaff();
  const projectId = String(formData.get("projectId") ?? "");
  const supplierId = String(formData.get("supplierId") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  const qty = Number(formData.get("qty") ?? 1);
  const unitPrice = Math.round(Number(formData.get("unitPrice") ?? 0));
  if (!projectId || !supplierId || !description || qty <= 0 || unitPrice < 0) return;
  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) return;
  const rate = supplier.commissionRate;
  const purchase = await prisma.purchase.create({
    data: {
      projectId,
      supplierId,
      productId: String(formData.get("productId") ?? "") || null,
      description,
      qty,
      unitPrice,
      invoiceUrl: String(formData.get("invoiceUrl") ?? "").trim() || null,
      invoicePrice: formData.get("invoicePrice") ? Math.round(Number(formData.get("invoicePrice"))) : null,
      commissionRate: rate,
      commissionAmount: Math.round(qty * unitPrice * (rate / 100)),
      status: "ORDERED",
    },
  });
  await audit(session.id, session.name, "purchase.create", "Purchase", purchase.id, { projectId, supplierId });
  revalidatePath("/admin/purchases");
  revalidatePath("/admin/commissions");
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function updatePurchaseStatus(formData: FormData) {
  const session = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["ORDERED", "DELIVERED", "INVOICED", "PAID"].includes(status)) return;
  await prisma.purchase.update({ where: { id }, data: { status: status as "ORDERED" | "DELIVERED" | "INVOICED" | "PAID" } });
  await audit(session.id, session.name, "purchase.status", "Purchase", id, { status });
  revalidatePath("/admin/purchases");
  revalidatePath("/admin/commissions");
}

export async function createTrade(formData: FormData) {
  const session = await requireStaff();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (name.length < 2 || phone.length < 7) return;
  const trade = await prisma.trade.create({
    data: {
      name,
      skill: String(formData.get("skill") ?? "General").trim(),
      dayRate: Math.max(0, Math.round(Number(formData.get("dayRate") ?? 0))),
      phone,
      rating: formData.get("rating") ? Math.max(0, Math.min(5, Number(formData.get("rating")))) : null,
      availability: String(formData.get("availability") ?? "").trim() || null,
    },
  });
  await audit(session.id, session.name, "trade.create", "Trade", trade.id, { name });
  revalidatePath("/admin/trades");
}

export async function createChangeOrder(formData: FormData) {
  const session = await requireStaff();
  const quoteId = String(formData.get("quoteId") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  const amount = Math.round(Number(formData.get("amount") ?? 0));
  if (!quoteId || !description || amount <= 0) return;
  const change = await prisma.changeOrder.create({ data: { quoteId, description, amount } });
  await audit(session.id, session.name, "change_order.create", "ChangeOrder", change.id, { quoteId, amount });
  revalidatePath(`/admin/quotes/${quoteId}`);
  revalidatePath("/portal");
}

export async function addDesignComment(formData: FormData) {
  const session = await requireStaff();
  const designId = String(formData.get("designId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!designId || body.length < 2) return;
  await prisma.designComment.create({ data: { designId, authorId: session.id, body: body.slice(0, 1000) } });
  await audit(session.id, session.name, "design.comment", "Design", designId);
  revalidatePath(`/admin/designs/${designId}`);
  revalidatePath("/portal");
}

export async function updateDesignStatus(formData: FormData) {
  const session = await requireStaff();
  const designId = String(formData.get("designId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!designId || !["DRAFT", "SAVED", "SENT", "APPROVED", "CHANGES_REQUESTED"].includes(status)) return;
  await prisma.design.update({ where: { id: designId }, data: { status } });
  await audit(session.id, session.name, "design.status", "Design", designId, { status });
  revalidatePath(`/admin/designs/${designId}`);
  revalidatePath("/admin/designs");
  revalidatePath("/portal");
}
