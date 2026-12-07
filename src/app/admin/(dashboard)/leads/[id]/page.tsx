import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatKarachiDate } from "@/lib/utils";
import { formatRs } from "@/lib/pricing/format";
import { addLeadNote, assignLead, updateBookingStatus, updateLeadStatus } from "@/app/admin/actions";
import { ArrowLeft, Mail, MessageCircle, Phone } from "lucide-react";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [lead, staff] = await Promise.all([
    prisma.lead.findUnique({
      where: { id },
      include: {
        bookings: { orderBy: { date: "desc" }, include: { staff: true } },
        quotes: { orderBy: { createdAt: "desc" } },
        notesLog: { orderBy: { createdAt: "desc" }, include: { author: true } },
        design: true,
        owner: true,
      },
    }),
    prisma.user.findMany({ where: { role: { in: ["OWNER", "DESIGNER", "PROJECT_MANAGER"] } }, orderBy: { name: "asc" } }),
  ]);
  if (!lead) notFound();

  return (
    <div className="space-y-5">
      <Link href="/admin/leads" className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-cobalt">
        <ArrowLeft className="size-3.5" /> All leads
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{lead.ref}</p>
          <h1 className="mt-1 font-display text-3xl">{lead.name}</h1>
          <p className="text-sm text-muted">{lead.area} · {lead.service ?? "General enquiry"} · {lead.propertyType ?? "Property not set"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`tel:${lead.phone}`} className="btn btn-ghost btn-sm"><Phone className="size-4" />Call</a>
          <a href={`https://wa.me/${lead.phone.replace(/\D/g, "").replace(/^0/, "92")}`} target="_blank" rel="noopener noreferrer" className="btn btn-cta btn-sm"><MessageCircle className="size-4" />WhatsApp</a>
          <Link href={`/admin/quotes/new?leadId=${lead.id}`} className="btn btn-primary btn-sm">Create quote</Link>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <section className="card p-5">
            <h2 className="font-display text-xl">Lead details</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Phone</dt><dd className="font-semibold">{lead.phone}</dd></div>
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Email</dt><dd>{lead.email ?? "—"}</dd></div>
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Package</dt><dd>{lead.packageSlug ?? "—"}</dd></div>
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Budget band</dt><dd>{lead.budgetBand ?? "—"}</dd></div>
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Visit type</dt><dd>{lead.visitType}</dd></div>
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Source</dt><dd>{lead.source}</dd></div>
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Created</dt><dd>{formatKarachiDate(lead.createdAt)}</dd></div>
              <div><dt className="text-[10px] uppercase tracking-wider text-muted">Design</dt><dd>{lead.design ? <Link href={`/design/s/${lead.design.token}`} className="text-cobalt underline">{lead.design.name}</Link> : "—"}</dd></div>
            </dl>
            {lead.notes ? <p className="mt-4 rounded-xl bg-bg p-3 text-sm">{lead.notes}</p> : null}
            {lead.estimate ? (
              <p className="mt-3 text-xs text-muted">Calculator estimate attached: <strong className="text-ink">{formatRs(Number((lead.estimate as { total?: number }).total ?? 0))}</strong></p>
            ) : null}
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">Visits</h2>
              <Link href={`/admin/bookings?lead=${lead.id}`} className="text-xs font-semibold text-cobalt underline">Calendar</Link>
            </div>
            {lead.bookings.length === 0 ? <p className="mt-3 text-sm text-muted">No visit booked yet.</p> : (
              <ul className="mt-3 divide-y divide-line">
                {lead.bookings.map((booking) => (
                  <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="text-sm font-semibold">{formatKarachiDate(booking.date, "en", { weekday: "short" })} · {booking.slot}</p>
                      <p className="text-[11px] text-muted">{booking.ref} · {booking.staff?.name ?? "Unassigned"} · {booking.status}</p>
                    </div>
                    <div className="flex gap-1">
                      {(["CONFIRMED", "COMPLETED", "CANCELLED"] as const).map((status) => (
                        <form key={status} action={updateBookingStatus}>
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <input type="hidden" name="status" value={status} />
                          <button className="rounded-md border border-line px-2 py-1 text-[10px] font-semibold hover:border-cobalt hover:text-cobalt" disabled={booking.status === status}>
                            {status === "CONFIRMED" ? "Confirm" : status === "COMPLETED" ? "Complete" : "Cancel"}
                          </button>
                        </form>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <h2 className="font-display text-xl">Quotes</h2>
            {lead.quotes.length === 0 ? <p className="mt-3 text-sm text-muted">No quote yet. Build one from this lead.</p> : (
              <ul className="mt-3 divide-y divide-line">
                {lead.quotes.map((quote) => (
                  <li key={quote.id} className="flex items-center justify-between gap-2 py-3">
                    <div>
                      <Link href={`/admin/quotes/${quote.id}`} className="text-sm font-semibold text-cobalt hover:underline">{quote.number}</Link>
                      <p className="text-[11px] text-muted">{quote.status} · valid until {formatKarachiDate(quote.validUntil)}</p>
                    </div>
                    <p className="text-sm font-bold">{formatRs(quote.total)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <h2 className="font-display text-xl">Notes</h2>
            <form action={addLeadNote} className="mt-3 flex gap-2">
              <input type="hidden" name="leadId" value={lead.id} />
              <input name="body" required placeholder="Add a call note…" className="input" />
              <button className="btn btn-primary btn-sm">Add</button>
            </form>
            <ul className="mt-4 space-y-3">
              {lead.notesLog.map((note) => (
                <li key={note.id} className="rounded-xl bg-bg p-3">
                  <p className="text-sm">{note.body}</p>
                  <p className="mt-1 text-[10px] text-muted">{note.author?.name ?? "Staff"} · {formatKarachiDate(note.createdAt, "en", { hour: "numeric", minute: "2-digit" })}</p>
                </li>
              ))}
              {lead.notesLog.length === 0 ? <li className="text-sm text-muted">No notes yet.</li> : null}
            </ul>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="font-display text-xl">Status</h2>
            <form action={updateLeadStatus} className="mt-3 space-y-2">
              <input type="hidden" name="leadId" value={lead.id} />
              <select name="status" defaultValue={lead.status} className="input">
                {["NEW", "CONTACTED", "VISIT_BOOKED", "VISIT_DONE", "QUOTE_SENT", "WON", "LOST"].map((status) => (
                  <option key={status} value={status}>{status.replace("_", " ")}</option>
                ))}
              </select>
              <input name="lostReason" placeholder="Lost reason (if lost)" defaultValue={lead.lostReason ?? ""} className="input" />
              <button className="btn btn-primary btn-sm w-full">Update status</button>
            </form>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-xl">Owner</h2>
            <form action={assignLead} className="mt-3 flex gap-2">
              <input type="hidden" name="leadId" value={lead.id} />
              <select name="ownerId" defaultValue={lead.ownerId ?? ""} className="input">
                <option value="">Unassigned</option>
                {staff.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
              <button className="btn btn-ghost btn-sm">Save</button>
            </form>
          </section>

          <section className="card p-5 text-sm">
            <h2 className="font-display text-xl">Contact</h2>
            <div className="mt-3 space-y-2">
              <a href={`tel:${lead.phone}`} className="flex items-center gap-2 text-cobalt"><Phone className="size-4" />{lead.phone}</a>
              {lead.email ? <a href={`mailto:${lead.email}`} className="flex items-center gap-2 text-cobalt"><Mail className="size-4" />{lead.email}</a> : null}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
