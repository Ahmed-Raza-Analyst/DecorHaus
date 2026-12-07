import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { getSiteSettings, whatsappLink } from "@/lib/settings";
import { formatKarachiDate, pick, readingMinutes } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Markdown } from "@/components/site/markdown";
import { ArrowRight, Clock, MessageCircle } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post) return {};
  return {
    title: pick(locale, post.titleEn, post.titleUr),
    description: pick(locale, post.excerptEn, post.excerptUr),
    openGraph: { images: post.coverUrl ? [{ url: post.coverUrl }] : undefined, type: "article" },
  };
}

export default async function IdeaDetailPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getTranslations("ideas");
  const tc = await getTranslations("common");
  const [post, settings] = await Promise.all([
    prisma.blogPost.findUnique({ where: { slug } }),
    getSiteSettings(),
  ]);
  if (!post || post.status !== "PUBLISHED") notFound();

  const title = pick(locale, post.titleEn, post.titleUr);
  const body = pick(locale, post.bodyEn, post.bodyUr);
  const related = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED", slug: { not: post.slug }, category: post.category },
    take: 2,
  });

  return (
    <>
      <PageHero eyebrow={post.category} title={title} sub={pick(locale, post.excerptEn, post.excerptUr)}>
        <Breadcrumbs items={[{ href: "/", label: tc("home") }, { href: "/ideas", label: t("title") }, { label: title }]} />
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-[1fr_300px]">
          <article>
            <img
              src={post.coverUrl ?? "/illustrations/blog-rented-flat.svg"}
              alt={title}
              width={800}
              height={480}
              className="aspect-[5/3] w-full rounded-2xl border border-line object-cover"
            />
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="chip">{post.category}</span>
              {post.publishedAt ? <span>{t("published", { date: formatKarachiDate(post.publishedAt, locale) })}</span> : null}
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden="true" />
                {t("readingTime", { minutes: readingMinutes(body) })}
              </span>
            </div>
            <Markdown className="mt-6" content={body} />
          </article>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="card p-5">
              <p className="font-display text-lg">{locale === "ur" ? "یہ خیال پسند آیا؟" : "Like this idea?"}</p>
              <p className="mt-1 text-sm text-muted">
                {locale === "ur" ? "اپنے کمرے کے لیے مفت وزٹ بک کریں۔" : "Book a free visit for your own room."}
              </p>
              <Link href="/contact" className="btn btn-cta mt-4 w-full">{tc("bookVisit")}</Link>
              <a
                href={whatsappLink(settings.contact.whatsapp, `${title} — I read this on DécorHaus and would like to discuss my space.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost mt-2 w-full"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {t("shareWhatsapp")}
              </a>
            </div>
            {related.length ? (
              <div className="card p-5">
                <p className="font-display text-lg">{t("related")}</p>
                <ul className="mt-3 space-y-3">
                  {related.map((item) => (
                    <li key={item.id}>
                      <Link href={`/ideas/${item.slug}`} className="group flex gap-3">
                        <img
                          src={item.coverUrl ?? "/illustrations/blog-small-flat.svg"}
                          alt={pick(locale, item.titleEn, item.titleUr)}
                          width={80}
                          height={64}
                          className="h-16 w-20 rounded-lg object-cover"
                          loading="lazy"
                        />
                        <span className="text-sm font-medium text-ink group-hover:text-cobalt">{pick(locale, item.titleEn, item.titleUr)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <Link href="/ideas" className="inline-flex items-center gap-1 text-sm font-semibold text-cobalt">
              <ArrowRight className="size-3.5 rotate-180 rtl:rotate-0" aria-hidden="true" />
              {t("backToIdeas")}
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
