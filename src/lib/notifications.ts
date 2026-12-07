import { prisma } from "./db";
import { getSiteSettings } from "./settings";

type Channel = "WHATSAPP" | "EMAIL" | "SMS";

type NotificationInput = {
  channel: Channel;
  recipient: string;
  subject: string;
  body: string;
  userId?: string;
};

async function sendWhatsApp(recipient: string, body: string) {
  const token = process.env.WHATSAPP_TOKEN ?? process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return { provider: "log", status: "SENT" as const };
  const response = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: recipient.replace(/\D/g, ""), type: "text", text: { body } }),
  });
  return { provider: "whatsapp_cloud", status: response.ok ? ("SENT" as const) : ("FAILED" as const) };
}

async function sendEmail(recipient: string, subject: string, body: string) {
  const settings = await getSiteSettings();
  const provider = settings.integrations.emailProvider;
  const apiKey = process.env.RESEND_API_KEY;
  if (provider === "resend" && apiKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: settings.integrations.emailFrom, to: recipient, subject, text: body }),
    });
    return { provider: "resend", status: response.ok ? ("SENT" as const) : ("FAILED" as const) };
  }
  return { provider: provider === "log" ? "log" : provider, status: "SENT" as const };
}

export async function sendNotification(input: NotificationInput) {
  let result: { provider: string; status: "SENT" | "FAILED" } = { provider: "log", status: "SENT" };
  try {
    if (input.channel === "WHATSAPP") result = await sendWhatsApp(input.recipient, input.body);
    else if (input.channel === "EMAIL") result = await sendEmail(input.recipient, input.subject, input.body);
  } catch {
    result = { provider: "error", status: "FAILED" };
  }

  try {
    return await prisma.notification.create({
      data: {
        channel: input.channel,
        recipient: input.recipient,
        subject: input.subject,
        body: input.body,
        provider: result.provider,
        status: result.status,
        sentAt: new Date(),
      },
    });
  } catch {
    return null;
  }
}

export async function sendBookingConfirmation(booking: { ref: string; date: Date; slot: string; area: string }, contact: { phone: string; email?: string | null }) {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(booking.date);
  const body = `DécorHaus booking ${booking.ref} is confirmed for ${date} at ${booking.slot} in ${booking.area}. Manage it at /booking/${booking.ref}.`;
  await Promise.all([
    sendNotification({ channel: "WHATSAPP", recipient: contact.phone, subject: `Booking ${booking.ref}`, body }),
    contact.email ? sendNotification({ channel: "EMAIL", recipient: contact.email, subject: `DécorHaus booking ${booking.ref}`, body }) : Promise.resolve(null),
  ]);
}
