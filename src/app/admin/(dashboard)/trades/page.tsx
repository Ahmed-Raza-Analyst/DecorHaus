import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { createTrade } from "@/app/admin/actions";

export default async function AdminTradesPage() {
  const trades = await prisma.trade.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Delivery team</p>
        <h1 className="mt-1 font-display text-3xl">Trades</h1>
        <p className="text-sm text-muted">Carpenters, painters, electricians and other trades: skills, day rate, availability and quality rating.</p>
      </div>

      <section className="card p-5">
        <h2 className="font-display text-xl">Add a trade</h2>
        <form action={createTrade} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="field"><span>Name</span><input name="name" className="input" required /></label>
          <label className="field"><span>Skill</span><input name="skill" className="input" placeholder="Carpenter" required /></label>
          <label className="field"><span>Phone</span><input name="phone" className="input" required /></label>
          <label className="field"><span>Day rate (Rs)</span><input name="dayRate" type="number" min={0} className="input" required /></label>
          <label className="field"><span>Rating (0–5)</span><input name="rating" type="number" min={0} max={5} step="0.1" className="input" /></label>
          <label className="field"><span>Availability</span><input name="availability" className="input" placeholder="Mon–Sat, available from 12 Dec" /></label>
          <button className="btn btn-primary btn-sm self-end">Add trade</button>
        </form>
      </section>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-card text-[10px] uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Skill</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Day rate</th><th className="px-4 py-3">Rating</th><th className="px-4 py-3">Availability</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {trades.map((trade) => (
                <tr key={trade.id}>
                  <td className="px-4 py-3 font-semibold">{trade.name}</td>
                  <td className="px-4 py-3 text-xs">{trade.skill}</td>
                  <td className="px-4 py-3 text-xs"><a href={`tel:${trade.phone}`} className="text-cobalt underline">{trade.phone}</a></td>
                  <td className="px-4 py-3 text-xs">{formatRs(trade.dayRate)}</td>
                  <td className="px-4 py-3 text-xs">{trade.rating ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-muted">{trade.availability ?? "—"}</td>
                </tr>
              ))}
              {trades.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">No trades yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
