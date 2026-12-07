import Link from "next/link";
import { prisma } from "@/lib/db";
import { karachiDateString, parseKarachiDate } from "@/lib/booking/availability";
import { formatKarachiDate } from "@/lib/utils";
import { rescheduleBooking, updateBookingStatus } from "@/app/admin/actions";
import { ChevronLeft, ChevronRight } from "lucide-react";

const HOURS = ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];

function shiftDate(value: string, days: number) {
  return karachiDateString(new Date(new Date(`${value}T12:00:00+05:00`).getTime() + days * 86400000));
}

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ date?: string; error?: string; ok?: string }> }) {
  const params = await searchParams;
  const today = karachiDateString();
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(params.date ?? "") ? (params.date as string) : today;
  const base = new Date(`${selected}T12:00:00+05:00`);
  const mondayOffset = (base.getUTCDay() + 6) % 7;
  const weekStart = shiftDate(selected, -mondayOffset);
  const weekEnd = shiftDate(weekStart, 6);

  const [bookings, staff] = await Promise.all([
    prisma.booking.findMany({
      where: { date: { gte: parseKarachiDate(weekStart), lte: parseKarachiDate(weekEnd) }, status: { not: "CANCELLED" } },
      include: { lead: true, staff: true },
      orderBy: [{ date: "asc" }, { slot: "asc" }],
    }),
    prisma.user.findMany({
      where: { role: { in: ["OWNER", "DESIGNER", "PROJECT_MANAGER"] } },
      include: { availability: { where: { active: true } }, timeOff: { where: { date: { gte: new Date() } } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const days = Array.from({ length: 7 }, (_, index) => {
    const value = shiftDate(weekStart, index);
    return { date: value, label: formatKarachiDate(parseKarachiDate(value), "en", { weekday: "short", day: "numeric", month: "short" }) };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Staff calendars</p>
          <h1 className="mt-1 font-display text-3xl">Bookings</h1>
          <p className="text-sm text-muted">Week of {formatKarachiDate(parseKarachiDate(weekStart))} – {formatKarachiDate(parseKarachiDate(weekEnd))}</p>
        </div>
        <div className="flex items-center gap-1">
          <Link href={`/admin/bookings?date=${shiftDate(weekStart, -7)}`} className="btn btn-ghost btn-sm" aria-label="Previous week"><ChevronLeft className="size-4" /></Link>
          <Link href={`/admin/bookings?date=${today}`} className="btn btn-ghost btn-sm">Today</Link>
          <Link href={`/admin/bookings?date=${shiftDate(weekStart, 7)}`} className="btn btn-ghost btn-sm" aria-label="Next week"><ChevronRight className="size-4" /></Link>
        </div>
      </div>

      {params.error ? (
        <p className="rounded-lg bg-pomegranate/10 px-3 py-2 text-xs font-semibold text-pomegranate" role="alert">
          {params.error === "conflict" ? "That staff member is not free at the chosen time. Check their availability." : "Could not save the change."}
        </p>
      ) : null}
      {params.ok ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Booking rescheduled.</p> : null}

      <div className="card overflow-x-auto">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-line bg-card text-center">
            <div className="p-2" />
            {days.map((day) => (
              <div key={day.date} className="border-l border-line p-2 text-[11px] font-semibold">
                {day.label}
                {day.date === today ? <span className="ml-1 rounded bg-cobalt px-1 text-[9px] text-white">today</span> : null}
              </div>
            ))}
          </div>
          {HOURS.map((hour) => (
            <div key={hour} className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-line last:border-0">
              <div className="p-2 text-[10px] text-muted">{hour}</div>
              {days.map((day) => {
                const items = bookings.filter((booking) => karachiDateString(booking.date) === day.date && booking.slot === hour);
                return (
                  <div key={`${day.date}-${hour}`} className="min-h-[52px] border-l border-line p-1">
                    {items.map((booking) => (
                      <Link key={booking.id} href={`/admin/leads/${booking.leadId}`} className="mb-1 block rounded bg-cobalt/10 px-1.5 py-1 text-[10px] leading-tight hover:bg-cobalt/20">
                        <span className="font-semibold text-cobalt">{booking.lead.name}</span>
                        <span className="block text-muted">{booking.area} · {booking.staff?.name?.split(" ")[0]}</span>
                      </Link>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-line p-4">
          <h2 className="font-display text-xl">This week’s visits</h2>
          <p className="text-xs text-muted">{bookings.length} active bookings. Reschedule or change status below.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-2">When</th>
                <th className="px-4 py-2">Client</th>
                <th className="px-4 py-2">Staff</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Reschedule</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {bookings.map((booking) => (
                <tr key={booking.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{formatKarachiDate(booking.date, "en", { weekday: "short" })} · {booking.slot}</p>
                    <p className="text-[10px] text-muted">{booking.ref}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${booking.leadId}`} className="font-semibold text-cobalt hover:underline">{booking.lead.name}</Link>
                    <p className="text-[10px] text-muted">{booking.area} · {booking.lead.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{booking.staff?.name ?? "Unassigned"}</td>
                  <td className="px-4 py-3 text-[10px] font-bold uppercase text-muted">{booking.status}</td>
                  <td className="px-4 py-3">
                    <details>
                      <summary className="cursor-pointer text-[11px] font-semibold text-cobalt">Change</summary>
                      <form action={rescheduleBooking} className="mt-2 flex flex-wrap items-end gap-1">
                        <input type="hidden" name="bookingId" value={booking.id} />
                        <input type="date" name="date" defaultValue={karachiDateString(booking.date)} className="input !h-8 !w-32 text-xs" required />
                        <select name="slot" defaultValue={booking.slot} className="input !h-8 !w-24 text-xs">
                          {HOURS.map((hour) => <option key={hour} value={hour}>{hour}</option>)}
                        </select>
                        <select name="staffId" defaultValue={booking.staffId ?? ""} className="input !h-8 !w-32 text-xs">
                          {staff.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                        </select>
                        <button className="btn btn-primary btn-sm !min-h-8 !px-2 text-[10px]">Save</button>
                      </form>
                    </details>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(["CONFIRMED", "COMPLETED", "CANCELLED"] as const).map((status) => (
                        <form key={status} action={updateBookingStatus}>
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <input type="hidden" name="status" value={status} />
                          <button disabled={booking.status === status} className="rounded border border-line px-1.5 py-1 text-[9px] font-semibold hover:border-cobalt hover:text-cobalt disabled:opacity-40">
                            {status === "CONFIRMED" ? "Confirm" : status === "COMPLETED" ? "Done" : "Cancel"}
                          </button>
                        </form>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">No bookings this week.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-muted">Staff availability and time off are managed in <Link href="/admin/availability" className="text-cobalt underline">Availability</Link>.</p>
    </div>
  );
}
