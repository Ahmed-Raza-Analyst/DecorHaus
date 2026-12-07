import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";
import { addDesignComment, updateDesignStatus } from "@/app/admin/actions";

export default async function AdminDesignDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const design = await prisma.design.findUnique({
    where: { id },
    include: {
      user: true,
      renders: { orderBy: { createdAt: "desc" } },
      comments: { include: { author: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      versions: { orderBy: { version: "desc" } },
      quotes: true,
    },
  });
  if (!design) notFound();
  const snapshot = (design.priceSnapshot ?? {}) as { total?: number; guaranteedDays?: number; areaSqft?: number };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link href="/admin/designs" className="text-xs font-semibold text-muted hover:text-cobalt">← All designs</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl">{design.name}</h1>
            <p className="text-sm text-muted">{design.roomType.replaceAll("_", " ")} · {snapshot.areaSqft ?? "—"} sq ft · {design.user?.name ?? "Anonymous"} {design.user?.phone ?? ""}</p>
          </div>
          <Link href={`/design/s/${design.token}`} className="btn btn-ghost btn-sm" target="_blank">Open customer view</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Live price</p><p className="mt-1 font-display text-2xl">{formatRs(snapshot.total ?? 0)}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Guaranteed days</p><p className="mt-1 font-display text-2xl">{snapshot.guaranteedDays ?? "—"}</p></div>
        <div className="card p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Versions</p><p className="mt-1 font-display text-2xl">{design.versions.length}</p></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-display text-xl">Status and handover</h2>
          <form action={updateDesignStatus} className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="designId" value={design.id} />
            <label className="field"><span>Status</span>
              <select name="status" defaultValue={design.status}>
                {["DRAFT", "SAVED", "SENT", "APPROVED", "CHANGES_REQUESTED"].map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
            <button className="btn btn-primary btn-sm">Save status</button>
          </form>
          <p className="mt-3 text-xs text-muted">Share link: <span className="break-all">/design/s/{design.token}</span></p>
          {design.quotes.length ? <p className="mt-2 text-xs">Quotes: {design.quotes.map((quote) => <Link key={quote.id} href={`/admin/quotes/${quote.id}`} className="text-cobalt underline">{quote.number} </Link>)}</p> : null}
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl">Comments</h2>
          <form action={addDesignComment} className="mt-3 grid gap-2">
            <input type="hidden" name="designId" value={design.id} />
            <textarea name="body" className="input" rows={3} placeholder="Send a revision note to the customer" required />
            <button className="btn btn-primary btn-sm w-fit">Send comment</button>
          </form>
          <ul className="mt-4 space-y-2 text-sm">
            {design.comments.map((comment) => (
              <li key={comment.id} className="rounded-lg bg-card p-3">
                <p className="text-xs font-semibold">{comment.author.name} · {formatKarachiDate(comment.createdAt)}</p>
                <p className="mt-1 text-muted">{comment.body}</p>
              </li>
            ))}
            {design.comments.length === 0 ? <li className="text-xs text-muted">No comments yet.</li> : null}
          </ul>
        </section>
      </div>

      {design.renders.length ? (
        <section className="card p-5">
          <h2 className="font-display text-xl">Renders</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {design.renders.map((render) => <a key={render.id} href={render.url} target="_blank" rel="noreferrer" className="rounded-lg border border-line p-2 text-xs text-cobalt underline">Render {render.width}×{render.height}</a>)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
