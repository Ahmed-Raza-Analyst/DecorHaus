import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { formatKarachiDate } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { BadgeCheck, Star } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "reviews" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function ReviewsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("reviews");
  const tc = await getTranslations("common");
  const reviews = await prisma.review.findMany({
    where: { status: "APPROVED" },
    include: { project: { select: { name: true, area: true, handoverDate: true } }, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />

      <section className="section">
        <div className="container-page">
          {reviews.length ? (
            <>
              <div className="card mb-6 flex flex-wrap items-center gap-4 p-5">
                <p className="font-display text-4xl text-ink">{average.toFixed(1)}</p>
                <div>
                  <div className="flex gap-0.5" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className={`size-4 ${star <= Math.round(average) ? "fill-[#D9A05B] text-[#D9A05B]" : "text-line"}`} />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-muted">{reviews.length} {locale === "ur" ? "تصدیق شدہ ریویوز" : "verified reviews"}</p>
                </div>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                {reviews.map((review) => (
                  <article key={review.id} className="card p-5">
                    <div className="flex gap-0.5" aria-label={t("rating", { rating: review.rating })}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className={`size-4 ${star <= review.rating ? "fill-[#D9A05B] text-[#D9A05B]" : "text-line"}`} aria-hidden="true" />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink">&ldquo;{review.body}&rdquo;</p>
                    <p className="mt-3 text-sm font-semibold">{review.user.name}</p>
                    <p className="text-xs text-muted">{review.project.name} · {review.project.area}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="chip"><BadgeCheck className="size-3 text-turquoise" aria-hidden="true" />{t("verified")}</span>
                      {review.project.handoverDate ? <span className="text-muted">{formatKarachiDate(review.project.handoverDate, locale)}</span> : null}
                    </div>
                    {review.reply ? (
                      <div className="mt-3 rounded-lg bg-bg p-3 text-xs text-muted">
                        <p className="font-semibold text-ink">{t("replyFrom")}</p>
                        <p className="mt-1">{review.reply}</p>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-card p-10 text-center">
              <Star className="mx-auto size-8 text-line" aria-hidden="true" />
              <p className="mx-auto mt-3 max-w-lg text-sm text-muted">{t("empty")}</p>
              <Link href="/portal" className="btn btn-ghost mt-5">{t("leaveReview")}</Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
