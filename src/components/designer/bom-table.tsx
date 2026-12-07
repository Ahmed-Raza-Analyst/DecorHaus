import { CATALOGUE_BY_ID, type DesignConfig } from "@/lib/designer/catalogue";
import { formatRs } from "@/lib/pricing";
import { pick } from "@/lib/utils";

export function BOMTable({ config, locale }: { config: DesignConfig; locale: string }) {
  const counts = new Map<string, number>();
  for (const item of config.furniture) counts.set(item.catalogueId, (counts.get(item.catalogueId) ?? 0) + 1);
  const rows = [...counts.entries()]
    .map(([id, qty]) => ({ def: CATALOGUE_BY_ID[id], qty }))
    .filter((row) => Boolean(row.def));
  const total = rows.reduce((sum, row) => sum + row.def.price * row.qty, 0);

  return (
    <div className="mt-3 overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[420px] text-sm">
        <thead className="bg-card text-xs uppercase tracking-wider text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 text-start">Item</th>
            <th scope="col" className="px-3 py-2 text-end">Qty</th>
            <th scope="col" className="px-3 py-2 text-end">Indicative</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.def.id}>
              <td className="px-3 py-2">{pick(locale, row.def.labelEn, row.def.labelUr)}</td>
              <td className="px-3 py-2 text-end tabular">{row.qty}</td>
              <td className="px-3 py-2 text-end tabular">{formatRs(row.def.price * row.qty)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-card font-semibold">
          <tr>
            <td className="px-3 py-2" colSpan={2}>Furniture subtotal</td>
            <td className="px-3 py-2 text-end tabular">{formatRs(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
