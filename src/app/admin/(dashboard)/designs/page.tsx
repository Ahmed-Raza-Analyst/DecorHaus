import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";

export default async function AdminDesignsPage() {
  const designs = await prisma.design.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { user: true, renders: { select: { id: true } }, comments: { select: { id: true } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Design studio</p>
        <h1 className="mt-1 font-display text-3xl">Designs</h1>
        <p className="text-sm text-muted">Saved customer designs, renders, comments and approval status. Open a design to review the floor plan and send a revision.</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-line bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">Design</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Room</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Updated</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {designs.map((design) => {
                const snapshot = (design.priceSnapshot ?? {}) as { total?: number };
                return (
                  <tr key={design.id}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/designs/${design.id}`} className="font-semibold text-cobalt underline">{design.name}</Link>
                      <p className="text-[10px] text-muted">{design.renders.length} renders · {design.comments.length} comments</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{design.user?.name ?? "Anonymous"}<p className="text-[10px] text-muted">{design.user?.phone ?? "Private link only"}</p></td>
                    <td className="px-4 py-3 text-xs">{design.roomType.replaceAll("_", " ")}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{formatRs(snapshot.total ?? 0)}</td>
                    <td className="px-4 py-3"><span className="rounded-full bg-card px-2 py-1 text-[10px] font-bold uppercase tracking-wide">{design.status}</span></td>
                    <td className="px-4 py-3 text-xs text-muted">{formatKarachiDate(design.updatedAt)}</td>
                  </tr>
                );
              })}
              {designs.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">No saved designs yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
