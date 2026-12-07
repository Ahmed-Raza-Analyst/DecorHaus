import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";

export default async function AdminCommissionsPage() {
  const suppliers = await prisma.supplier.findMany({
    orderBy: { name: "asc" },
    include: { purchases: { orderBy: { createdAt: "desc" }, include: { project: true } } },
  });

  const expected = suppliers.reduce((sum, supplier) => sum + supplier.purchases.reduce((inner, purchase) => inner + purchase.commissionAmount, 0), 0);
  const received = suppliers.reduce((sum, supplier) => sum + supplier.purchases.filter((purchase) => purchase.status === "PAID").reduce((inner, purchase) => inner + purchase.commissionAmount, 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Internal ledger</p>
        <h1 className="mt-1 font-display text-3xl">Commissions</h1>
        <p className="text-sm text-muted">Commission earned per purchase, expected versus received from each supplier. This page is internal and never shown in the customer portal.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Expected</p><p className="mt-1 font-display text-2xl">{formatRs(expected)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Received</p><p className="mt-1 font-display text-2xl text-emerald-700">{formatRs(received)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Outstanding</p><p className="mt-1 font-display text-2xl text-pomegranate">{formatRs(Math.max(0, expected - received))}</p></div>
      </div>

      <div className="grid gap-4">
        {suppliers.map((supplier) => {
          const supplierExpected = supplier.purchases.reduce((sum, purchase) => sum + purchase.commissionAmount, 0);
          const supplierReceived = supplier.purchases.filter((purchase) => purchase.status === "PAID").reduce((sum, purchase) => sum + purchase.commissionAmount, 0);
          const months = new Map<string, { expected: number; received: number }>();
          for (const purchase of supplier.purchases) {
            const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit" }).format(purchase.createdAt);
            const bucket = months.get(key) ?? { expected: 0, received: 0 };
            bucket.expected += purchase.commissionAmount;
            if (purchase.status === "PAID") bucket.received += purchase.commissionAmount;
            months.set(key, bucket);
          }
          return (
            <section key={supplier.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl">{supplier.name}</h2>
                  <p className="text-xs text-muted">{supplier.category} · {supplier.area ?? "Karachi"} · {supplier.commissionRate}% · {supplier.paymentTerms ?? "terms not set"}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{formatRs(supplierExpected)} expected</p>
                  <p className="text-xs text-emerald-700">{formatRs(supplierReceived)} received</p>
                </div>
              </div>

              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {[...months.entries()].map(([month, totals]) => (
                  <div key={month} className="rounded-lg bg-card p-2">
                    <p className="font-semibold">{month}</p>
                    <p className="text-muted">{formatRs(totals.received)} received of {formatRs(totals.expected)}</p>
                  </div>
                ))}
                {months.size === 0 ? <p className="text-muted">No purchases recorded.</p> : null}
              </div>

              {supplier.purchases.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="border-b border-line text-[10px] uppercase tracking-wider text-muted">
                      <tr><th className="py-2">Date</th><th className="py-2">Project</th><th className="py-2">Line</th><th className="py-2">Status</th><th className="py-2 text-right">Commission</th></tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {supplier.purchases.map((purchase) => (
                        <tr key={purchase.id}>
                          <td className="py-2">{formatKarachiDate(purchase.createdAt)}</td>
                          <td className="py-2">{purchase.project.code}</td>
                          <td className="py-2">{purchase.description}</td>
                          <td className="py-2">{purchase.status}</td>
                          <td className="py-2 text-right font-semibold">{formatRs(purchase.commissionAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          );
        })}
        {suppliers.length === 0 ? <p className="card p-5 text-sm text-muted">No suppliers yet.</p> : null}
      </div>
    </div>
  );
}
