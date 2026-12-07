"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCustomer, destroySession } from "@/lib/auth/session";

async function ownedQuote(quoteId: string, userId: string) {
  return prisma.quote.findFirst({
    where: { id: quoteId, OR: [{ userId }, { lead: { userId } }] },
    include: { lead: true, project: true },
  });
}

async function ownedProject(projectId: string, userId: string) {
  return prisma.project.findFirst({ where: { id: projectId, userId } });
}

export async function acceptQuote(formData: FormData) {
  const session = await requireCustomer();
  const quoteId = String(formData.get("quoteId") ?? "");
  const name = String(formData.get("acceptedName") ?? "").trim();
  if (!quoteId || name.length < 3) return;
  const quote = await ownedQuote(quoteId, session.id);
  if (!quote || quote.status === "ACCEPTED") return;

  const breakdown = quote.breakdown as { guaranteedDays?: number } | null;
  const days = Math.max(7, breakdown?.guaranteedDays ?? 21);
  const start = new Date();
  const guaranteed = new Date(start.getTime() + days * 86400000);
  const code = `DH-P-${start.getFullYear()}-${Date.now().toString(36).slice(-5).toUpperCase()}`;

  await prisma.$transaction(async (tx) => {
    await tx.quote.update({
      where: { id: quote.id },
      data: { status: "ACCEPTED", acceptedAt: new Date(), acceptedName: name },
    });
    if (quote.leadId) {
      await tx.lead.update({ where: { id: quote.leadId }, data: { status: "WON", userId: session.id } });
    }
    if (!quote.project) {
      await tx.project.create({
        data: {
          code,
          quoteId: quote.id,
          userId: session.id,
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
    }
    await tx.auditLog.create({
      data: { actorId: session.id, actorName: session.name, action: "quote.accept", entity: "Quote", entityId: quote.id, meta: { acceptedName: name } },
    });
    await tx.notification.create({
      data: {
        channel: "WHATSAPP",
        recipient: quote.lead?.phone ?? session.email,
        subject: `Quote ${quote.number} accepted`,
        body: `${name} accepted quote ${quote.number} for ${quote.total} rupees.`,
        provider: "log",
        status: "SENT",
        sentAt: new Date(),
      },
    });
  });
  revalidatePath("/portal");
  revalidatePath("/admin/quotes");
  revalidatePath("/admin/projects");
}

export async function declineQuote(formData: FormData) {
  const session = await requireCustomer();
  const quoteId = String(formData.get("quoteId") ?? "");
  const quote = await ownedQuote(quoteId, session.id);
  if (!quote || quote.status === "ACCEPTED") return;
  await prisma.quote.update({ where: { id: quote.id }, data: { status: "DECLINED" } });
  if (quote.leadId) {
    await prisma.lead.update({ where: { id: quote.leadId }, data: { status: "LOST", lostReason: "Declined in portal" } });
  }
  revalidatePath("/portal");
}

export async function decideChangeOrder(formData: FormData) {
  const session = await requireCustomer();
  const id = String(formData.get("changeOrderId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!id || !["ACCEPTED", "DECLINED"].includes(decision)) return;
  const change = await prisma.changeOrder.findFirst({
    where: { id, quote: { OR: [{ userId: session.id }, { lead: { userId: session.id } }] } },
  });
  if (!change || change.status !== "PENDING") return;
  await prisma.changeOrder.update({
    where: { id },
    data: { status: decision as "ACCEPTED" | "DECLINED", resolvedAt: new Date() },
  });
  revalidatePath("/portal");
}

export async function updateProfile(formData: FormData) {
  const session = await requireCustomer();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const email = String(formData.get("email") ?? "").trim();
  const locale = String(formData.get("locale") ?? "en") === "ur" ? "ur" : "en";
  await prisma.user.update({
    where: { id: session.id },
    data: {
      name: name || undefined,
      email: email && /.+@.+\..+/.test(email) ? email : null,
      locale,
      notifyEmail: formData.get("notifyEmail") === "on",
      notifyWhatsapp: formData.get("notifyWhatsapp") === "on",
    },
  });
  revalidatePath("/portal");
}

export async function leaveReview(formData: FormData) {
  const session = await requireCustomer();
  const projectId = String(formData.get("projectId") ?? "");
  const rating = Math.min(5, Math.max(1, Number(formData.get("rating") ?? 5)));
  const body = String(formData.get("body") ?? "").trim().slice(0, 1200);
  if (!projectId || body.length < 10) return;
  const project = await ownedProject(projectId, session.id);
  if (!project || project.status !== "COMPLETED") return;
  await prisma.review.upsert({
    where: { projectId },
    update: { rating, body, status: "PENDING" },
    create: { projectId, userId: session.id, rating, body, status: "PENDING" },
  });
  revalidatePath("/portal");
  revalidatePath("/admin/reviews");
}

export async function requestTouchup(formData: FormData) {
  const session = await requireCustomer();
  const projectId = String(formData.get("projectId") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  const project = await ownedProject(projectId, session.id);
  if (!project) return;
  const user = await prisma.user.findUnique({ where: { id: session.id } });
  await prisma.lead.create({
    data: {
      ref: `DH-L-${Date.now().toString(36).toUpperCase()}`,
      name: user?.name ?? "Portal client",
      phone: user?.phone ?? "unknown",
      area: project.area,
      service: "Touch-up visit",
      notes: note || `Touch-up requested for ${project.code}`,
      source: "PORTAL_TOUCHUP",
      status: "NEW",
      userId: session.id,
    },
  });
  await prisma.notification.create({
    data: {
      channel: "WHATSAPP",
      recipient: user?.phone ?? "",
      subject: `Touch-up requested for ${project.code}`,
      body: note,
      provider: "log",
      status: "SENT",
      sentAt: new Date(),
    },
  });
  revalidatePath("/portal");
}

export async function submitReceipt(formData: FormData) {
  const session = await requireCustomer();
  const projectId = String(formData.get("projectId") ?? "");
  const amount = Math.round(Number(formData.get("amount") ?? 0));
  const method = String(formData.get("method") ?? "BANK").slice(0, 30);
  const reference = String(formData.get("reference") ?? "").trim().slice(0, 80);
  if (!projectId || amount <= 0) return;
  const project = await ownedProject(projectId, session.id);
  if (!project) return;
  await prisma.payment.create({
    data: {
      number: `DH-PAY-${Date.now().toString(36).toUpperCase()}`,
      projectId,
      quoteId: project.quoteId,
      userId: session.id,
      amount,
      method,
      reference: reference || null,
      status: "PENDING",
      note: "Receipt submitted in portal",
    },
  });
  revalidatePath("/portal");
  revalidatePath("/admin/payments");
}

export async function signOut() {
  await destroySession();
  redirect("/portal");
}

export async function approveDesign(formData: FormData) {
  const session = await requireCustomer();
  const designId = String(formData.get("designId") ?? "");
  const design = await prisma.design.findFirst({ where: { id: designId, userId: session.id } });
  if (!design) return;
  await prisma.design.update({ where: { id: designId }, data: { status: "APPROVED" } });
  await prisma.designComment.create({
    data: { designId, authorId: session.id, body: "Design approved by the customer." },
  });
  revalidatePath("/portal");
}

export async function requestDesignChange(formData: FormData) {
  const session = await requireCustomer();
  const designId = String(formData.get("designId") ?? "");
  const body = String(formData.get("body") ?? "").trim().slice(0, 1000);
  if (body.length < 3) return;
  const design = await prisma.design.findFirst({ where: { id: designId, userId: session.id } });
  if (!design) return;
  await prisma.design.update({ where: { id: designId }, data: { status: "CHANGES_REQUESTED" } });
  await prisma.designComment.create({ data: { designId, authorId: session.id, body } });
  revalidatePath("/portal");
}
