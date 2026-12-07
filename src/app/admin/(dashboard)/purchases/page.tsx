import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate, cn } from "@/lib/utils";
import { createPurchase, updatePurchaseStatus } from "@/app/admin/actions";

const STATUS_TONE: Record<string, string> = {
  ORDERED: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-sky-100 text-sky-700",
  INVOICED: "bg-violet-100 text-violet-700",
  PAID: "bg-emerald-100 text-emerald-700",
};

export default async function AdminPurchasesPage() {
  const [purchases, projects, suppliers, products] = await Promise.all([
    prisma.purchase.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { project: true, supplier: true, product: true } }),
    prisma.project.findMany({ where: { status: { notIn: ["COMPLETED", "CANCELLED"] } }, orderBy: { createdAt: "desc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { name: "asc" }, include: { supplier: true }, take: 300 }),
  ]);
  const committed = purchases.reduce((sum, purchase) => sum + Math.round(purchase.qty * purchase.unitPrice), 0);
  const invoiced = purchases.reduce((sum, purchase) => sum + (purchase.invoicePrice ?? 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Procurement</p>
        <h1 className="mt-1 font-display text-3xl">Purchases</h1>
        <p className="text-sm text-muted">Purchase orders per project, supplier invoices and delivery status. Supplier commission is calculated on every line.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Committed</p><p className="mt-1 font-display text-2xl">{formatRs(committed)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Invoiced</p><p className="mt-1 font-display text-2xl">{formatRs(invoiced)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Open lines</p><p className="mt-1 font-display text-2xl">{purchases.filter((purchase) => purchase.status !== "PAID").length}</p></div>
      </div>

      <section className="card p-5">
        <h2 className="font-display text-xl">New purchase order</h2>
        <form action={createPurchase} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="field"><span>Project</span>
            <select name="projectId" className="input" required>
              <option value="">Select project</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.code} · {project.name}</option>)}
            </select>
          </label>
          <label className="field"><span>Supplier</span>
            <select name="supplierId" className="input" required>
              <option value="">Select supplier</option>
              {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name} · {supplier.commissionRate}%</option>)}
            </select>
          </label>
          <label className="field"><span>Catalogue product (optional)</span>
            <select name="productId" className="input">
              <option value="">Custom line</option>
              {products.map((product) => <option key={product.id} value={product.id}>{product.sku} · {product.name} · {formatRs(product.price)}</option>)}
            </select>
          </label>
          <label className="field"><span>Description</span><input name="description" className="input" required /></label>
          <label className="field"><span>Qty</span><input name="qty" type="number" min={0.1} step="0.1" defaultValue={1} className="input" required /></label>
          <label className="field"><span>Unit price (Rs)</span><input name="unitPrice" type="number" min={0} className="input" required /></label>
          <label className="field"><span>Supplier invoice price</span><input name="invoicePrice" type="number" min={0} className="input" /></label>
          <label className="field"><span>Invoice URL</span><input name="invoiceUrl" className="input" /></label>
          <button className="btn btn-primary btn-sm self-end">Create purchase</button>
        </form>
      </section>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-line bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">Line</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Supplier</th><th className="px-4 py-3">Qty × rate</th><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Commission</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {purchases.map((purchase) => (
                <tr key={purchase.id}>
                  <td className="px-4 py-3"><p className="font-semibold">{purchase.description}</p><p className="text-[10px] text-muted">{purchase.product?.sku ?? "Custom"} · {formatKarachiDate(purchase.createdAt)}</p></td>
                  <td className="px-4 py-3 text-xs"><Link href={`/admin/projects/${purchase.projectId}`} className="text-cobalt underline">{purchase.project.code}</Link></td>
                  <td className="px-4 py-3 text-xs">{purchase.supplier.name}<p className="text-[10px] text-muted">{purchase.commissionRate}%</p></td>
                  <td className="px-4 py-3 text-xs">{purchase.qty} × {formatRs(purchase.unitPrice)}<p className="font-semibold text-ink">{formatRs(Math.round(purchase.qty * purchase.unitPrice))}</p></td>
                  <td className="px-4 py-3 text-xs">{purchase.invoicePrice ? formatRs(purchase.invoicePrice) : "—"}{purchase.invoiceUrl ? <a href={purchase.invoiceUrl} className="block text-[10px] text-cobalt underline" target="_blank" rel="noreferrer">Invoice</a> : null}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{formatRs(purchase.commissionAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase", STATUS_TONE[purchase.status])}>{purchase.status}</span>
                    <form action={updatePurchaseStatus} className="mt-1 flex gap-1">
                      <input type="hidden" name="id" value={purchase.id} />
                      <select name="status" defaultValue={purchase.status} className="rounded border border-line px-1 py-0.5 text-[10px]">
                        {["ORDERED", "DELIVERED", "INVOICED", "PAID"].map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                      <button className="rounded border border-line px-1.5 py-0.5 text-[9px] font-semibold">Set</button>
                    </form>
                  </td>
                </tr>
              ))}
              {purchases.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-muted">No purchases yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
