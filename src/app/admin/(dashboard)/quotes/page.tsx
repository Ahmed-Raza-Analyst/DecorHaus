import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  DRAFT: "bg-card text-muted",
  SENT: "bg-cobalt/10 text-cobalt",
  ACCEPTED: "bg-emerald-100 text-emerald-700",
  DECLINED: "bg-pomegranate/10 text-pomegranate",
  EXPIRED: "bg-line text-muted",
};

export default async function AdminQuotesPage() {
  const quotes = await prisma.quote.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { lead: true, project: true },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Sales</p>
          <h1 className="mt-1 font-display text-3xl">Quotes</h1>
          <p className="text-sm text-muted">Priced from the live settings. Send, accept, then convert to a project.</p>
        </div>
        <Link href="/admin/quotes/new" className="btn btn-primary btn-sm">New quote</Link>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Quote</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Valid until</th>
                <th className="px-4 py-3">Project</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {quotes.map((quote) => (
                <tr key={quote.id} className="hover:bg-card/60">
                  <td className="px-4 py-3"><Link href={`/admin/quotes/${quote.id}`} className="font-semibold text-cobalt hover:underline">{quote.number}</Link></td>
                  <td className="px-4 py-3">{quote.lead?.name ?? "—"}<p className="text-[11px] text-muted">{quote.lead?.area}</p></td>
                  <td className="px-4 py-3 font-semibold">{formatRs(quote.total)}</td>
                  <td className="px-4 py-3"><span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase", tones[quote.status])}>{quote.status}</span></td>
                  <td className="px-4 py-3 text-xs">{formatKarachiDate(quote.validUntil)}</td>
                  <td className="px-4 py-3 text-xs">{quote.project ? <Link href={`/admin/projects/${quote.project.id}`} className="text-cobalt underline">{quote.project.code}</Link> : "—"}</td>
                </tr>
              ))}
              {quotes.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">No quotes yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
