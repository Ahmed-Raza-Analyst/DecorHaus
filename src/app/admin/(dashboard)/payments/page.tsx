import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate, cn } from "@/lib/utils";
import { verifyPayment } from "@/app/admin/actions";

const tone: Record<string, string> = {
  PENDING: "bg-orange-100 text-orange-700",
  VERIFIED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-pomegranate/10 text-pomegranate",
  REFUNDED: "bg-line text-muted",
};

export default async function AdminPaymentsPage() {
  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { project: true, quote: true, user: true, verifiedBy: true },
  });
  const verified = payments.filter((payment) => payment.status === "VERIFIED").reduce((sum, payment) => sum + payment.amount, 0);
  const pending = payments.filter((payment) => payment.status === "PENDING").reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Accounts</p>
        <h1 className="mt-1 font-display text-3xl">Payments</h1>
        <p className="text-sm text-muted">Only owner accounts can verify. Verified payments count toward project balances.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Verified total</p><p className="mt-1 font-display text-3xl text-emerald-700">{formatRs(verified)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Awaiting verification</p><p className="mt-1 font-display text-3xl">{formatRs(pending)}</p></div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-line bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Project / quote</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-4 py-3"><p className="font-semibold">{payment.number}</p><p className="text-[10px] text-muted">{formatKarachiDate(payment.createdAt)}</p></td>
                  <td className="px-4 py-3 text-xs">
                    {payment.project ? <Link href={`/admin/projects/${payment.project.id}`} className="text-cobalt underline">{payment.project.code}</Link> : payment.quote ? <Link href={`/admin/quotes/${payment.quote.id}`} className="text-cobalt underline">{payment.quote.number}</Link> : "—"}
                    <p className="text-[10px] text-muted">{payment.user?.name ?? ""}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{payment.method}{payment.reference ? <p className="text-[10px] text-muted">{payment.reference}</p> : null}</td>
                  <td className="px-4 py-3 font-semibold">{formatRs(payment.amount)}</td>
                  <td className="px-4 py-3"><span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase", tone[payment.status])}>{payment.status}</span>{payment.verifiedBy ? <p className="text-[10px] text-muted">{payment.verifiedBy.name}</p> : null}</td>
                  <td className="px-4 py-3">
                    {payment.status === "PENDING" ? (
                      <div className="flex gap-1">
                        {(["VERIFIED", "REJECTED"] as const).map((status) => (
                          <form key={status} action={verifyPayment}>
                            <input type="hidden" name="id" value={payment.id} />
                            <input type="hidden" name="status" value={status} />
                            <button className="rounded border border-line px-2 py-1 text-[9px] font-semibold hover:border-cobalt hover:text-cobalt">{status === "VERIFIED" ? "Verify" : "Reject"}</button>
                          </form>
                        ))}
                      </div>
                    ) : <span className="text-[10px] text-muted">—</span>}
                  </td>
                </tr>
              ))}
              {payments.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">No payments recorded yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
