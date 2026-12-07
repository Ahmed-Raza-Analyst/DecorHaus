import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { bulkUpdateProductPrices, createProduct, createSupplier, updateSupplier } from "@/app/admin/actions";

export default async function AdminSuppliersPage() {
  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true, purchases: true } } } }),
    prisma.product.findMany({ orderBy: { name: "asc" }, include: { supplier: true }, take: 300 }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Procurement</p>
        <h1 className="mt-1 font-display text-3xl">Suppliers and catalogue</h1>
        <p className="text-sm text-muted">Supplier trade prices, commission rates and the product catalogue. Customer-facing prices always equal the supplier invoice price.</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-display text-xl">Add a supplier</h2>
          <form action={createSupplier} className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="field"><span>Name</span><input name="name" className="input" required /></label>
            <label className="field"><span>Category</span><input name="category" className="input" required defaultValue="Furniture" /></label>
            <label className="field"><span>Contact</span><input name="contact" className="input" required /></label>
            <label className="field"><span>Area</span><input name="area" className="input" /></label>
            <label className="field"><span>Commission %</span><input name="commissionRate" type="number" min={0} max={100} step="0.1" className="input" defaultValue={0} /></label>
            <label className="field"><span>Payment terms</span><input name="paymentTerms" className="input" placeholder="e.g. 30 days" /></label>
            <label className="field"><span>Rating (0–5)</span><input name="rating" type="number" min={0} max={5} step="0.1" className="input" /></label>
            <button className="btn btn-primary btn-sm self-end">Add supplier</button>
          </form>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl">Add a product</h2>
          <form action={createProduct} className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="field"><span>SKU</span><input name="sku" className="input" required /></label>
            <label className="field"><span>Name</span><input name="name" className="input" required /></label>
            <label className="field"><span>Category</span><input name="category" className="input" required defaultValue="Furniture" /></label>
            <label className="field"><span>Unit</span><input name="unit" className="input" defaultValue="piece" /></label>
            <label className="field"><span>Price (Rs)</span><input name="price" type="number" min={0} className="input" required /></label>
            <label className="field"><span>Lead time</span><input name="leadTime" className="input" placeholder="e.g. 2 weeks" /></label>
            <label className="field"><span>Supplier</span>
              <select name="supplierId" className="input">
                <option value="">Unassigned</option>
                {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
              </select>
            </label>
            <label className="field"><span>Image URL</span><input name="imageUrl" className="input" /></label>
            <button className="btn btn-primary btn-sm self-end">Add product</button>
          </form>
        </section>
      </div>

      <section className="card p-5">
        <h2 className="font-display text-xl">Suppliers</h2>
        <div className="mt-3 grid gap-3">
          {suppliers.map((supplier) => (
            <form key={supplier.id} action={updateSupplier} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-2 lg:grid-cols-7 lg:items-end">
              <input type="hidden" name="id" value={supplier.id} />
              <label className="field"><span>Name</span><input name="name" defaultValue={supplier.name} className="input" /></label>
              <label className="field"><span>Category</span><input name="category" defaultValue={supplier.category} className="input" /></label>
              <label className="field"><span>Contact</span><input name="contact" defaultValue={supplier.contact} className="input" /></label>
              <label className="field"><span>Area</span><input name="area" defaultValue={supplier.area ?? ""} className="input" /></label>
              <label className="field"><span>Commission %</span><input name="commissionRate" type="number" min={0} max={100} step="0.1" defaultValue={supplier.commissionRate} className="input" /></label>
              <label className="field"><span>Terms</span><input name="paymentTerms" defaultValue={supplier.paymentTerms ?? ""} className="input" /></label>
              <div className="flex items-center gap-2">
                <label className="field"><span>Rating</span><input name="rating" type="number" min={0} max={5} step="0.1" defaultValue={supplier.rating ?? ""} className="input" /></label>
                <button className="btn btn-ghost btn-sm">Save</button>
              </div>
              <p className="text-[10px] text-muted lg:col-span-7">{supplier._count.products} products · {supplier._count.purchases} purchases</p>
            </form>
          ))}
          {suppliers.length === 0 ? <p className="text-sm text-muted">No suppliers yet.</p> : null}
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl">Catalogue</h2>
          <form action={bulkUpdateProductPrices} className="flex items-end gap-2">
            <label className="field"><span>Bulk price CSV (sku,price per line)</span><textarea name="csv" rows={2} className="input min-w-64" placeholder="SOFA-001,45000" /></label>
            <button className="btn btn-ghost btn-sm">Update prices</button>
          </form>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr><th className="px-3 py-2">SKU</th><th className="px-3 py-2">Product</th><th className="px-3 py-2">Supplier</th><th className="px-3 py-2">Unit</th><th className="px-3 py-2">Price</th><th className="px-3 py-2">Lead time</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="px-3 py-2 text-xs font-mono">{product.sku}</td>
                  <td className="px-3 py-2">{product.name}<p className="text-[10px] text-muted">{product.category}</p></td>
                  <td className="px-3 py-2 text-xs">{product.supplier?.name ?? "—"}</td>
                  <td className="px-3 py-2 text-xs">{product.unit}</td>
                  <td className="px-3 py-2 font-semibold">{formatRs(product.price)}</td>
                  <td className="px-3 py-2 text-xs text-muted">{product.leadTime ?? "—"}</td>
                </tr>
              ))}
              {products.length === 0 ? <tr><td colSpan={6} className="px-3 py-8 text-center text-sm text-muted">No products yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
