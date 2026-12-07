import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";
import { addProgressUpdate, recordPayment, toggleMilestone, updateProjectStatus, verifyPayment } from "@/app/admin/actions";
import { CheckCircle2, Circle } from "lucide-react";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      quote: true,
      user: true,
      manager: true,
      milestones: { orderBy: { sort: "asc" } },
      updates: { orderBy: { createdAt: "desc" }, include: { author: true } },
      payments: { orderBy: { createdAt: "desc" } },
      review: true,
    },
  });
  if (!project) notFound();

  const done = project.milestones.filter((milestone) => milestone.completedAt).length;
  const percent = project.milestones.length ? Math.round((done / project.milestones.length) * 100) : 0;
  const paid = project.payments.filter((payment) => payment.status === "VERIFIED").reduce((sum, payment) => sum + payment.amount, 0);
  const balance = project.quote.total - paid;

  return (
    <div className="space-y-5">
      <Link href="/admin/projects" className="text-xs font-semibold text-muted hover:text-cobalt">← All projects</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{project.code}</p>
          <h1 className="mt-1 font-display text-3xl">{project.name}</h1>
          <p className="text-sm text-muted">{project.area} · {project.user.name} · {project.user.phone}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/quotes/${project.quoteId}`} className="btn btn-ghost btn-sm">Quote {project.quote.number}</Link>
          <Link href={`/admin/leads?q=${encodeURIComponent(project.user.phone ?? "")}`} className="btn btn-ghost btn-sm">Find lead</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Contract</p><p className="mt-1 font-display text-2xl">{formatRs(project.quote.total)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Verified</p><p className="mt-1 font-display text-2xl text-emerald-700">{formatRs(paid)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Balance</p><p className="mt-1 font-display text-2xl">{formatRs(balance)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Handover</p><p className="mt-1 font-display text-2xl">{formatKarachiDate(project.guaranteedDate, "en", { day: "numeric", month: "short" })}</p></div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">Milestones</h2>
              <span className="text-xs text-muted">{percent}% complete</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-card"><div className="h-full bg-turquoise" style={{ width: `${percent}%` }} /></div>
            <ul className="mt-4 space-y-2">
              {project.milestones.map((milestone) => (
                <li key={milestone.id} className="flex items-center justify-between gap-2 rounded-xl border border-line p-3">
                  <div className="flex items-start gap-2">
                    {milestone.completedAt ? <CheckCircle2 className="mt-0.5 size-5 text-turquoise" /> : <Circle className="mt-0.5 size-5 text-muted" />}
                    <div>
                      <p className="text-sm font-semibold">{milestone.title}</p>
                      <p className="text-[11px] text-muted">Due {formatKarachiDate(milestone.dueDate)}{milestone.completedAt ? ` · done ${formatKarachiDate(milestone.completedAt)}` : ""}</p>
                    </div>
                  </div>
                  <form action={toggleMilestone}>
                    <input type="hidden" name="id" value={milestone.id} />
                    <input type="hidden" name="completed" value={milestone.completedAt ? "" : "on"} />
                    <button className="btn btn-ghost btn-sm !min-h-8 text-[10px]">{milestone.completedAt ? "Reopen" : "Mark done"}</button>
                  </form>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-xl">Site updates</h2>
            <form action={addProgressUpdate} className="mt-3 space-y-2">
              <input type="hidden" name="projectId" value={project.id} />
              <textarea name="body" rows={2} required placeholder="What happened on site today?" className="input" />
              <input name="photoUrl" placeholder="Photo URL (optional)" className="input" />
              <button className="btn btn-primary btn-sm">Post update</button>
            </form>
            <ul className="mt-4 space-y-3">
              {project.updates.map((update) => (
                <li key={update.id} className="rounded-xl bg-bg p-3">
                  <p className="text-sm">{update.body}</p>
                  {update.photoUrl ? <a href={update.photoUrl} className="text-[11px] text-cobalt underline" target="_blank" rel="noopener noreferrer">Photo</a> : null}
                  <p className="mt-1 text-[10px] text-muted">{update.author?.name ?? "Staff"} · {formatKarachiDate(update.createdAt, "en", { hour: "numeric", minute: "2-digit" })}</p>
                </li>
              ))}
              {project.updates.length === 0 ? <li className="text-sm text-muted">No updates yet.</li> : null}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-xl">Payments</h2>
            <form action={recordPayment} className="mt-3 grid gap-2 sm:grid-cols-2">
              <input type="hidden" name="projectId" value={project.id} />
              <input type="hidden" name="quoteId" value={project.quoteId} />
              <input type="number" name="amount" min={1} required placeholder="Amount (Rs)" className="input" />
              <select name="method" className="input">
                <option value="BANK">Bank transfer</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="JAZZCASH">JazzCash</option>
                <option value="EASYPAISA">Easypaisa</option>
              </select>
              <input name="reference" placeholder="Reference / TRX" className="input" />
              <input name="note" placeholder="Note" className="input" />
              <button className="btn btn-primary btn-sm sm:col-span-2">Record payment</button>
            </form>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-muted"><tr><th className="py-2">Number</th><th className="py-2">Method</th><th className="py-2">Amount</th><th className="py-2">Status</th><th className="py-2">Action</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {project.payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="py-2">{payment.number}<p className="text-[10px] text-muted">{formatKarachiDate(payment.createdAt)}</p></td>
                      <td className="py-2">{payment.method}{payment.reference ? ` · ${payment.reference}` : ""}</td>
                      <td className="py-2 font-semibold">{formatRs(payment.amount)}</td>
                      <td className="py-2">{payment.status}</td>
                      <td className="py-2">
                        {payment.status === "PENDING" ? (
                          <form action={verifyPayment} className="flex gap-1">
                            <input type="hidden" name="id" value={payment.id} />
                            <input type="hidden" name="status" value="VERIFIED" />
                            <button className="rounded border border-line px-1.5 py-1 text-[9px] font-semibold hover:border-cobalt">Verify</button>
                          </form>
                        ) : "—"}
                      </td>
                    </tr>
                  ))}
                  {project.payments.length === 0 ? <tr><td colSpan={5} className="py-4 text-center text-muted">No payments recorded.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="font-display text-xl">Status</h2>
            <form action={updateProjectStatus} className="mt-3 space-y-2">
              <input type="hidden" name="projectId" value={project.id} />
              <select name="status" defaultValue={project.status} className="input">
                {["PLANNING", "IN_PROGRESS", "ON_HOLD", "HANDOVER_DUE", "COMPLETED", "CANCELLED"].map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
              </select>
              <button className="btn btn-primary btn-sm w-full">Update status</button>
            </form>
            <p className="mt-3 text-[11px] text-muted">Started {formatKarachiDate(project.startDate)} · PM fee {formatRs(project.pmFeeBase)}</p>
          </section>

          <section className="card p-5 text-sm">
            <h2 className="font-display text-xl">Client</h2>
            <p className="mt-2 font-semibold">{project.user.name}</p>
            <p className="text-xs text-muted">{project.user.phone}</p>
            <p className="text-xs text-muted">{project.user.email}</p>
          </section>

          {project.review ? (
            <section className="card p-5 text-sm">
              <h2 className="font-display text-xl">Review</h2>
              <p className="mt-2">{project.review.rating}/5 · {project.review.status}</p>
              <p className="mt-1 text-xs text-muted">{project.review.body}</p>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
