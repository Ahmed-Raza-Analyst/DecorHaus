import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatKarachiDate, cn } from "@/lib/utils";
import { moderateReview } from "@/app/admin/actions";
import { Star } from "lucide-react";

const tone: Record<string, string> = {
  PENDING: "bg-orange-100 text-orange-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  HIDDEN: "bg-line text-muted",
};

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { project: true, user: true },
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Reputation</p>
        <h1 className="mt-1 font-display text-3xl">Reviews</h1>
        <p className="text-sm text-muted">Only approved reviews appear on the website. Replies are shown under the review.</p>
      </div>

      <div className="space-y-3">
        {reviews.map((review) => (
          <section key={review.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1 font-semibold">
                  {Array.from({ length: 5 }, (_, index) => <Star key={index} className={cn("size-3.5", index < review.rating ? "fill-[#B98A2E] text-[#B98A2E]" : "text-line")} />)}
                  <span className="ml-1 text-sm">{review.rating}/5</span>
                </p>
                <p className="text-[11px] text-muted">{review.user.name} · {review.project.name} · {formatKarachiDate(review.createdAt)}</p>
              </div>
              <span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase", tone[review.status])}>{review.status}</span>
            </div>
            <p className="mt-3 text-sm">{review.body}</p>
            <form action={moderateReview} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <input type="hidden" name="id" value={review.id} />
              <input name="reply" defaultValue={review.reply ?? ""} placeholder="Public reply (optional)" className="input h-9 text-xs" />
              <button className="btn btn-primary btn-sm" name="status" value="APPROVED">Approve</button>
              <button className="btn btn-ghost btn-sm" name="status" value="HIDDEN">Hide</button>
            </form>
            <div className="mt-2 flex gap-3 text-[11px]">
              <Link href={`/admin/projects/${review.projectId}`} className="text-cobalt underline">Open project</Link>
              <form action={moderateReview}>
                <input type="hidden" name="id" value={review.id} />
                <input type="hidden" name="status" value="PENDING" />
                <input type="hidden" name="reply" value={review.reply ?? ""} />
                <button className="text-muted underline">Move back to pending</button>
              </form>
            </div>
          </section>
        ))}
        {reviews.length === 0 ? <p className="card p-6 text-sm text-muted">No reviews yet. Reviews are collected after project handover.</p> : null}
      </div>
    </div>
  );
}
