import Link from "next/link";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

const statuses = ["ALL", "NEW", "CONTACTED", "VISIT_BOOKED", "VISIT_DONE", "QUOTE_SENT", "WON", "LOST"] as const;

const badge: Record<string, string> = {
  NEW: "bg-cobalt/10 text-cobalt",
  CONTACTED: "bg-[#B98A2E]/15 text-[#8a651f]",
  VISIT_BOOKED: "bg-turquoise/15 text-[#0f766e]",
  VISIT_DONE: "bg-purple-100 text-purple-700",
  QUOTE_SENT: "bg-orange-100 text-orange-700",
  WON: "bg-emerald-100 text-emerald-700",
  LOST: "bg-pomegranate/10 text-pomegranate",
};

export default async function AdminLeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status = "ALL", q = "" } = await searchParams;
  const activeStatus = statuses.includes(status as (typeof statuses)[number]) ? status : "ALL";
  const counts = await prisma.lead.groupBy({ by: ["status"], _count: { _all: true } });
  const countMap = Object.fromEntries(counts.map((row) => [row.status, row._count._all]));
  const total = counts.reduce((sum, row) => sum + row._count._all, 0);

  const leads = await prisma.lead.findMany({
    where: {
      ...(activeStatus === "ALL" ? {} : { status: activeStatus as "NEW" }),
      ...(q
        ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { ref: { contains: q, mode: "insensitive" } }, { area: { contains: q, mode: "insensitive" } }] }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { _count: { select: { bookings: true, quotes: true } }, owner: true },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Pipeline</p>
          <h1 className="mt-1 font-display text-3xl">Leads</h1>
          <p className="text-sm text-muted">{total} leads in total. New enquiries from the website land here.</p>
        </div>
        <form action="/admin/leads" className="flex gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input name="q" defaultValue={q} placeholder="Name, phone, ref…" className="input h-9 w-56 pl-8" />
          </label>
          <input type="hidden" name="status" value={activeStatus} />
          <button type="submit" className="btn btn-ghost btn-sm">Search</button>
        </form>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-1">
        {statuses.map((item) => (
          <Link
            key={item}
            href={`/admin/leads?status=${item}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeStatus === item ? "border-cobalt bg-cobalt text-white" : "border-line bg-card text-muted hover:border-cobalt hover:text-cobalt",
            )}
          >
            {item === "ALL" ? "All" : item.replace("_", " ")} <span className="opacity-60">{item === "ALL" ? total : countMap[item] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Area / service</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Budget</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-card/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${lead.id}`} className="font-semibold text-cobalt hover:underline">{lead.name}</Link>
                    <p className="text-[11px] text-muted">{lead.ref} · {lead.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{lead.area}</p>
                    <p className="text-[11px] text-muted">{lead.service ?? "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide", badge[lead.status] ?? "bg-card text-muted")}>
                      {lead.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{lead.budgetBand ?? "—"}</td>
                  <td className="px-4 py-3 text-xs">{lead.owner?.name ?? "Unassigned"}</td>
                  <td className="px-4 py-3 text-[11px] text-muted">{lead._count.bookings} visits · {lead._count.quotes} quotes</td>
                </tr>
              ))}
              {leads.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">No leads match this filter.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
