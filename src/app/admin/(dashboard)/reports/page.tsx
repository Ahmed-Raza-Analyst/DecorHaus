import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";

function parseDate(value: string | undefined, fallback: Date) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const date = new Date(`${value}T00:00:00+05:00`);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const { from, to } = await searchParams;
  const defaultTo = new Date();
  const defaultFrom = new Date(defaultTo.getTime() - 90 * 86400000);
  const fromDate = parseDate(from, defaultFrom);
  const toDate = new Date(parseDate(to, defaultTo).getTime() + 86400000);
  const range = { gte: fromDate, lt: toDate };

  const [leads, quotes, projects, payments, designs, commissions] = await Promise.all([
    prisma.lead.findMany({ where: { createdAt: range }, select: { status: true, source: true, createdAt: true } }),
    prisma.quote.findMany({ where: { createdAt: range }, select: { status: true, total: true, designFee: true, pmFee: true, executionCost: true, breakdown: true, createdAt: true } }),
    prisma.project.findMany({ where: { createdAt: range }, select: { status: true, guaranteedDate: true, handoverDate: true, delayDaysOurSide: true, delayDaysCustomer: true, quote: { select: { total: true } } } }),
    prisma.payment.findMany({ where: { createdAt: range, status: "VERIFIED" }, select: { amount: true, method: true, createdAt: true } }),
    prisma.design.findMany({ where: { createdAt: range }, select: { roomType: true, config: true } }),
    prisma.purchase.findMany({ where: { createdAt: range }, select: { commissionAmount: true, status: true } }),
  ]);

  const funnel = ["NEW", "CONTACTED", "VISIT_BOOKED", "VISIT_DONE", "QUOTE_SENT", "WON", "LOST"].map((status) => ({
    status,
    count: leads.filter((lead) => lead.status === status).length,
  }));
  const bySource = [...new Set(leads.map((lead) => lead.source))].map((source) => {
    const group = leads.filter((lead) => lead.source === source);
    return { source, total: group.length, won: group.filter((lead) => lead.status === "WON").length };
  }).sort((a, b) => b.total - a.total);

  const accepted = quotes.filter((quote) => quote.status === "ACCEPTED");
  const designFees = accepted.reduce((sum, quote) => sum + quote.designFee, 0);
  const pmFees = accepted.reduce((sum, quote) => sum + quote.pmFee, 0);
  const premium = accepted.filter((quote) => {
    const breakdown = quote.breakdown as { input?: { packageId?: string } } | null;
    return breakdown?.input?.packageId === "PREMIUM";
  }).reduce((sum, quote) => sum + quote.executionCost, 0);
  const supplierCommission = commissions.reduce((sum, purchase) => sum + purchase.commissionAmount, 0);
  const commissionReceived = commissions.filter((purchase) => purchase.status === "PAID").reduce((sum, purchase) => sum + purchase.commissionAmount, 0);
  const verifiedRevenue = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const averageProject = accepted.length ? Math.round(accepted.reduce((sum, quote) => sum + quote.total, 0) / accepted.length) : 0;
  const completed = projects.filter((project) => project.status === "COMPLETED" && project.handoverDate);
  const onTime = completed.filter((project) => project.handoverDate && project.handoverDate <= project.guaranteedDate).length;
  const onTimeRate = completed.length ? Math.round((onTime / completed.length) * 100) : null;
  const delayDays = projects.reduce((sum, project) => sum + project.delayDaysOurSide + project.delayDaysCustomer, 0);

  const styleCounts = new Map<string, number>();
  const roomCounts = new Map<string, number>();
  for (const design of designs) {
    const config = design.config as { style?: { preset?: string } } | null;
    const style = config?.style?.preset ?? "unknown";
    styleCounts.set(style, (styleCounts.get(style) ?? 0) + 1);
    roomCounts.set(design.roomType, (roomCounts.get(design.roomType) ?? 0) + 1);
  }
  const topStyles = [...styleCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topRooms = [...roomCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const methods = [...new Set(payments.map((payment) => payment.method))].map((method) => ({
    method,
    total: payments.filter((payment) => payment.method === method).reduce((sum, payment) => sum + payment.amount, 0),
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Business intelligence</p>
          <h1 className="mt-1 font-display text-3xl">Reports</h1>
          <p className="text-sm text-muted">Revenue by stream, lead funnel, project value, on-time delivery and design trends.</p>
        </div>
        <Link href={`/api/admin/reports/export?from=${fromDate.toISOString().slice(0, 10)}&to=${new Date(toDate.getTime() - 86400000).toISOString().slice(0, 10)}`} className="btn btn-ghost btn-sm">Export CSV</Link>
      </div>

      <form className="card flex flex-wrap items-end gap-3 p-4">
        <label className="field"><span>From</span><input type="date" name="from" defaultValue={fromDate.toISOString().slice(0, 10)} className="input" /></label>
        <label className="field"><span>To</span><input type="date" name="to" defaultValue={new Date(toDate.getTime() - 86400000).toISOString().slice(0, 10)} className="input" /></label>
        <button className="btn btn-primary btn-sm">Apply</button>
        <p className="text-xs text-muted">{formatKarachiDate(fromDate)} — {formatKarachiDate(new Date(toDate.getTime() - 86400000))}</p>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Verified revenue</p><p className="mt-1 font-display text-2xl">{formatRs(verifiedRevenue)}</p><p className="text-[10px] text-muted">{payments.length} payments</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Average accepted project</p><p className="mt-1 font-display text-2xl">{formatRs(averageProject)}</p><p className="text-[10px] text-muted">{accepted.length} accepted quotes</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">On-time delivery</p><p className="mt-1 font-display text-2xl">{onTimeRate === null ? "—" : `${onTimeRate}%`}</p><p className="text-[10px] text-muted">{onTime} of {completed.length} completed</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Delay days</p><p className="mt-1 font-display text-2xl">{delayDays}</p><p className="text-[10px] text-muted">Across projects in range</p></div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-display text-xl">Revenue by stream</h2>
          <p className="text-xs text-muted">Quoted value from accepted quotes, plus supplier commission earned internally.</p>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y divide-line">
              <tr><td className="py-2">Design fees</td><td className="py-2 text-right font-semibold">{formatRs(designFees)}</td></tr>
              <tr><td className="py-2">Project management fees</td><td className="py-2 text-right font-semibold">{formatRs(pmFees)}</td></tr>
              <tr><td className="py-2">Premium package execution</td><td className="py-2 text-right font-semibold">{formatRs(premium)}</td></tr>
              <tr><td className="py-2">Supplier commission expected</td><td className="py-2 text-right font-semibold">{formatRs(supplierCommission)}</td></tr>
              <tr><td className="py-2">Supplier commission received</td><td className="py-2 text-right font-semibold text-emerald-700">{formatRs(commissionReceived)}</td></tr>
            </tbody>
          </table>
          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Verified payments by method</h3>
          <ul className="mt-1 text-sm">
            {methods.map((method) => <li key={method.method} className="flex justify-between border-b border-line py-1"><span>{method.method}</span><span>{formatRs(method.total)}</span></li>)}
            {methods.length === 0 ? <li className="py-2 text-xs text-muted">No verified payments in range.</li> : null}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl">Lead funnel</h2>
          <div className="mt-3 grid gap-2">
            {funnel.map((row) => {
              const width = leads.length ? Math.round((row.count / leads.length) * 100) : 0;
              return (
                <div key={row.status}>
                  <div className="flex justify-between text-xs"><span>{row.status.replaceAll("_", " ")}</span><span>{row.count}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-card"><div className="h-2 rounded-full bg-cobalt" style={{ width: `${width}%` }} /></div>
                </div>
              );
            })}
          </div>
          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">By source</h3>
          <ul className="mt-1 text-sm">
            {bySource.map((source) => <li key={source.source} className="flex justify-between border-b border-line py-1"><span>{source.source}</span><span>{source.won}/{source.total} won</span></li>)}
            {bySource.length === 0 ? <li className="py-2 text-xs text-muted">No leads in range.</li> : null}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl">Top styles</h2>
          <ul className="mt-2 text-sm">
            {topStyles.map(([style, count]) => <li key={style} className="flex justify-between border-b border-line py-1"><span>{style.replaceAll("_", " ")}</span><span>{count}</span></li>)}
            {topStyles.length === 0 ? <li className="py-2 text-xs text-muted">No saved designs in range.</li> : null}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl">Top room types</h2>
          <ul className="mt-2 text-sm">
            {topRooms.map(([room, count]) => <li key={room} className="flex justify-between border-b border-line py-1"><span>{room.replaceAll("_", " ")}</span><span>{count}</span></li>)}
            {topRooms.length === 0 ? <li className="py-2 text-xs text-muted">No saved designs in range.</li> : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
