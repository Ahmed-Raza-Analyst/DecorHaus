import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { phoneVariants } from "@/lib/auth/phone";
import { formatKarachiDate } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { ManageBooking } from "@/components/site/manage-booking";

export const metadata: Metadata = { title: "Manage your visit", robots: { index: false, follow: false } };

function karachiDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export default async function ManageBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; ref: string }>;
  searchParams: Promise<{ phone?: string }>;
}) {
  const { locale, ref } = await params;
  const { phone } = await searchParams;
  const booking = await prisma.booking.findUnique({ where: { ref }, include: { lead: true, staff: true } });
  if (!booking) notFound();
  const authorized = Boolean(phone && phoneVariants(phone).includes(booking.lead.phone));

  if (!authorized) {
    return (
      <>
        <PageHero eyebrow="Manage booking" title={booking.ref} sub="Confirm the mobile number used for this booking to see or change it." />
        <section className="section">
          <div className="wrap max-w-md">
            <form className="card grid gap-3 p-5">
              <label className="field"><span>Mobile number</span><input name="phone" className="input" placeholder="0300 1234567" required /></label>
              <button className="btn btn-primary">Open booking</button>
            </form>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero eyebrow="Your site visit" title={booking.ref} sub={`${formatKarachiDate(booking.date, locale)} · ${booking.slot} · ${booking.area}`} />
      <section className="section">
        <div className="wrap grid max-w-4xl gap-4 lg:grid-cols-[1fr_1.1fr]">
          <div className="card p-5">
            <h2 className="font-display text-xl">Visit details</h2>
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd className="font-semibold">{booking.status}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Date</dt><dd className="font-semibold">{formatKarachiDate(booking.date, locale)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Time</dt><dd className="font-semibold">{booking.slot}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Area</dt><dd className="font-semibold">{booking.area}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Visit type</dt><dd className="font-semibold">{booking.visitType}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Name</dt><dd className="font-semibold">{booking.lead.name}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-muted">Reference {booking.ref}. Keep this link to manage the visit.</p>
          </div>
          {booking.status === "CANCELLED" || booking.status === "COMPLETED" ? (
            <div className="card p-5 text-sm text-muted">This booking is {booking.status.toLowerCase()} and can no longer be changed online. Message us on WhatsApp and we will help.</div>
          ) : (
            <ManageBooking reference={booking.ref} phone={phone ?? ""} initialDate={karachiDate(booking.date)} initialSlot={booking.slot} />
          )}
        </div>
      </section>
    </>
  );
}
