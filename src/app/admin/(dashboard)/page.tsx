import Link from "next/link";
import { prisma } from "@/lib/db";
import { karachiDateString, parseKarachiDate } from "@/lib/booking/availability";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";
import { ArrowRight, CalendarDays, FileText, TrendingUp, Users, Wrench } from "lucide-react";

export default async function AdminDashboard() {
  const today = karachiDateString();
  const todayDate = parseKarachiDate(today);
  const [newLeads, totalLeads, upcomingBookings, openQuotes, activeProjects, revenue, todayBookings, recentLeads] = await Promise.all([
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.lead.count(),
    prisma.booking.count({ where: { date: { gte: todayDate }, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] } } }),
    prisma.quote.count({ where: { status: { in: ["DRAFT", "SENT"] } } }),
    prisma.project.count({ where: { status: { in: ["PLANNING", "IN_PROGRESS", "ON_HOLD", "HANDOVER_DUE"] } } }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { status: "VERIFIED" } }),
    prisma.booking.findMany({
      where: { date: todayDate, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] } },
      orderBy: { slot: "asc" },
      include: { lead: true, staff: true },
    }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const cards = [
    { label: "New leads", value: newLeads, sub: `${totalLeads} total`, href: "/admin/leads", icon: Users, tone: "bg-cobalt" },
    { label: "Upcoming visits", value: upcomingBookings, sub: `${todayBookings.length} today`, href: "/admin/bookings", icon: CalendarDays, tone: "bg-turquoise" },
    { label: "Open quotes", value: openQuotes, sub: "Draft and sent", href: "/admin/quotes", icon: FileText, tone: "bg-[#B98A2E]" },
    { label: "Active projects", value: activeProjects, sub: "In delivery", href: "/admin/projects", icon: Wrench, tone: "bg-pomegranate" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Studio overview</p>
          <h1 className="mt-1 font-display text-3xl">Good morning, team.</h1>
          <p className="mt-1 text-sm text-muted">{formatKarachiDate(new Date(), "en", { weekday: "long", day: "numeric", month: "long" })} · Karachi</p>
        </div>
        <Link href="/admin/leads" className="btn btn-primary btn-sm">Open leads <ArrowRight className="size-4" /></Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="card group p-4 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between">
                <span className={`grid size-9 place-items-center rounded-lg text-white ${card.tone}`}><Icon className="size-4" /></span>
                <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="mt-3 font-display text-3xl leading-none">{card.value}</p>
              <p className="mt-1 text-xs font-semibold">{card.label}</p>
              <p className="text-[11px] text-muted">{card.sub}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Today’s visits</h2>
            <Link href="/admin/bookings" className="text-xs font-semibold text-cobalt underline">Full calendar</Link>
          </div>
          {todayBookings.length === 0 ? (
            <p className="mt-4 rounded-xl bg-bg p-4 text-sm text-muted">No visits booked for today.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {todayBookings.map((booking) => (
                <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-sm font-semibold">{booking.lead.name} · {booking.area}</p>
                    <p className="text-[11px] text-muted">{booking.lead.phone} · {booking.staff?.name ?? "Unassigned"} · {booking.ref}</p>
                  </div>
                  <span className="rounded-full bg-cobalt/10 px-2 py-1 text-xs font-bold text-cobalt">{booking.slot}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Recent leads</h2>
            <Link href="/admin/leads" className="text-xs font-semibold text-cobalt underline">All leads</Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {recentLeads.map((lead) => (
              <li key={lead.id} className="py-2.5">
                <Link href={`/admin/leads/${lead.id}`} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{lead.name}</p>
                    <p className="text-[11px] text-muted">{lead.area} · {lead.service ?? "General enquiry"}</p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{lead.status.replace("_", " ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl bg-cobalt-deep p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-turquoise">Verified payments</p>
            <p className="mt-1 font-display text-3xl">{formatRs(revenue._sum.amount ?? 0)}</p>
          </div>
          <Link href="/admin/payments" className="inline-flex items-center gap-1 text-xs font-semibold text-white/80 hover:text-white">
            Payment ledger <TrendingUp className="size-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
