import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";
import { convertQuoteToProject, createChangeOrder, updateQuoteStatus } from "@/app/admin/actions";
import { Download, FileText } from "lucide-react";

type Line = { description: string; qty: number; unit: string; unitPrice: number };
type Breakdown = {
  range?: { min: number; max: number };
  guaranteedDays?: number;
  costPerSqft?: number;
  milestones?: { label: string; percent: number; amount: number }[];
};

export default async function QuoteDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { error } = await searchParams;
  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { lead: true, user: true, project: true, design: true, changeOrders: { orderBy: { createdAt: "desc" } } },
  });
  if (!quote) notFound();

  const lines = Array.isArray(quote.lines) ? (quote.lines as Line[]) : [];
  const breakdown = (quote.breakdown ?? {}) as Breakdown;

  return (
    <div className="space-y-5">
      <Link href="/admin/quotes" className="text-xs font-semibold text-muted hover:text-cobalt">← All quotes</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Quote</p>
          <h1 className="mt-1 font-display text-3xl">{quote.number}</h1>
          <p className="text-sm text-muted">{quote.lead?.name ?? quote.user?.name ?? "Internal"} · {quote.lead?.area ?? "—"} · created {formatKarachiDate(quote.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/quotes/${quote.id}/pdf`} className="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer"><Download className="size-4" />PDF</a>
          {quote.project ? <Link href={`/admin/projects/${quote.project.id}`} className="btn btn-primary btn-sm">Open project</Link> : (
            <form action={convertQuoteToProject}>
              <input type="hidden" name="quoteId" value={quote.id} />
              <button className="btn btn-cta btn-sm"><FileText className="size-4" />Convert to project</button>
            </form>
          )}
        </div>
      </div>

      {error === "no_customer" ? <p className="rounded-lg bg-pomegranate/10 px-3 py-2 text-xs font-semibold text-pomegranate">Attach a lead with a phone number before converting.</p> : null}

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">Line items</h2>
              <span className="rounded-full bg-card px-2 py-1 text-[10px] font-bold uppercase text-muted">{quote.status}</span>
            </div>
            <table className="mt-3 w-full text-left text-sm">
              <thead className="text-[10px] uppercase tracking-wider text-muted">
                <tr><th className="py-2">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Rate</th><th className="py-2 text-right">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {lines.map((line, index) => (
                  <tr key={index}>
                    <td className="py-2">{line.description}</td>
                    <td className="py-2 text-right text-xs text-muted">{line.qty} {line.unit}</td>
                    <td className="py-2 text-right text-xs text-muted">{formatRs(line.unitPrice)}</td>
                    <td className="py-2 text-right font-semibold">{formatRs(Math.round(line.qty * line.unitPrice))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Execution</dt><dd>{formatRs(quote.executionCost)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Design fee</dt><dd>{formatRs(quote.designFee)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Project management</dt><dd>{formatRs(quote.pmFee)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Add-ons</dt><dd>{formatRs(quote.addOns)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd>{formatRs(quote.total)}</dd></div>
              {breakdown.range ? <p className="text-right text-[11px] text-muted">Typical range {formatRs(breakdown.range.min)} – {formatRs(breakdown.range.max)}</p> : null}
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-xl">Payment schedule</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {(breakdown.milestones ?? []).map((milestone) => (
                <li key={milestone.label} className="flex items-center justify-between rounded-lg bg-bg px-3 py-2">
                  <span>{milestone.label} · {milestone.percent}%</span>
                  <span className="font-semibold">{formatRs(milestone.amount)}</span>
                </li>
              ))}
            </ul>
          </section>

          {quote.notes ? <section className="card p-5"><h2 className="font-display text-xl">Notes</h2><p className="mt-2 whitespace-pre-line text-sm">{quote.notes}</p></section> : null}

          <section className="card p-5">
            <h2 className="font-display text-xl">Change orders</h2>
            <form action={createChangeOrder} className="mt-3 grid gap-2 sm:grid-cols-[2fr_1fr_auto]">
              <input type="hidden" name="quoteId" value={quote.id} />
              <input name="description" className="input" placeholder="Additional wardrobe, upgraded tiles…" required />
              <input name="amount" type="number" min={1} className="input" placeholder="Amount (Rs)" required />
              <button className="btn btn-primary btn-sm">Add change</button>
            </form>
            <ul className="mt-3 space-y-2 text-sm">
              {quote.changeOrders.map((change) => (
                <li key={change.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card p-3">
                  <span>{change.description}</span>
                  <span className="text-xs font-semibold">{formatRs(change.amount)} · {change.status}</span>
                </li>
              ))}
              {quote.changeOrders.length === 0 ? <li className="text-xs text-muted">No change orders yet.</li> : null}
            </ul>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-5 text-sm">
            <h2 className="font-display text-xl">Client</h2>
            <p className="mt-2 font-semibold">{quote.lead?.name ?? quote.user?.name ?? "Internal"}</p>
            <p className="text-xs text-muted">{quote.lead?.phone ?? quote.user?.phone ?? "—"}</p>
            <p className="text-xs text-muted">{quote.lead?.email ?? quote.user?.email ?? "—"}</p>
            {quote.lead ? <Link href={`/admin/leads/${quote.lead.id}`} className="mt-2 inline-block text-xs font-semibold text-cobalt underline">Open lead</Link> : null}
          </section>

          <section className="card p-5">
            <h2 className="font-display text-xl">Status</h2>
            <p className="mt-1 text-xs text-muted">Valid until {formatKarachiDate(quote.validUntil)}{breakdown.guaranteedDays ? ` · ${breakdown.guaranteedDays} day handover` : ""}</p>
            <form action={updateQuoteStatus} className="mt-3 space-y-2">
              <input type="hidden" name="quoteId" value={quote.id} />
              <select name="status" defaultValue={quote.status} className="input">
                {["DRAFT", "SENT", "ACCEPTED", "DECLINED", "EXPIRED"].map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <input name="acceptedName" placeholder="Accepted by (name)" defaultValue={quote.acceptedName ?? ""} className="input" />
              <button className="btn btn-primary btn-sm w-full">Update quote</button>
            </form>
          </section>

          {quote.design ? (
            <section className="card p-5 text-sm">
              <h2 className="font-display text-xl">3D design</h2>
              <Link href={`/design/s/${quote.design.token}`} className="mt-2 block text-cobalt underline">{quote.design.name}</Link>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
