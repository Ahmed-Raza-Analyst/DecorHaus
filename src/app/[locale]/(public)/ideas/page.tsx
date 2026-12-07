import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { formatKarachiDate, pick, readingMinutes } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { Search } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ideas" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function IdeasPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { locale } = await params;
  const { q, category } = await searchParams;
  const t = await getTranslations("ideas");
  const tc = await getTranslations("common");

  const all = await prisma.blogPost.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } });
  const categories = [...new Set(all.map((post) => post.category))];
  const posts = all.filter((post) => {
    const matchesCategory = !category || post.category === category;
    const haystack = `${post.titleEn} ${post.titleUr} ${post.excerptEn} ${post.excerptUr} ${post.bodyEn}`.toLowerCase();
    return matchesCategory && (!q || haystack.includes(q.toLowerCase()));
  });
  const action = locale === "ur" ? "/ur/ideas" : "/ideas";

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")}>
        <form action={action} method="get" className="flex max-w-lg gap-2">
          <label htmlFor="ideas-q" className="sr-only">{t("searchPlaceholder")}</label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="ideas-q"
              name="q"
              defaultValue={q ?? ""}
              placeholder={t("searchPlaceholder")}
              className="min-h-[46px] w-full rounded-full border border-line bg-bg ps-9 pe-4 text-sm"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">{tc("search")}</button>
        </form>
      </PageHero>

      <section className="section">
        <div className="container-page">
          <div className="flex flex-wrap gap-2">
            <Link href="/ideas" className="chip hover:border-cobalt">{t("allCategories")}</Link>
            {categories.map((item) => (
              <Link key={item} href={`/ideas?category=${encodeURIComponent(item)}`} className="chip hover:border-cobalt">{item}</Link>
            ))}
          </div>

          {posts.length ? (
            <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <article key={post.id} className="card card-hover overflow-hidden">
                  <Link href={`/ideas/${post.slug}`}>
                    <img
                      src={post.coverUrl ?? "/illustrations/blog-rented-flat.svg"}
                      alt={pick(locale, post.titleEn, post.titleUr)}
                      width={800}
                      height={480}
                      className="aspect-[5/3] w-full object-cover"
                      loading="lazy"
                    />
                    <div className="p-5">
                      <span className="chip">{post.category}</span>
                      <h2 className="mt-3 font-display text-xl leading-snug text-ink">{pick(locale, post.titleEn, post.titleUr)}</h2>
                      <p className="mt-2 line-clamp-3 text-sm text-muted">{pick(locale, post.excerptEn, post.excerptUr)}</p>
                      <p className="mt-3 text-[11px] text-muted">
                        {post.publishedAt ? formatKarachiDate(post.publishedAt, locale) : ""} · {t("readingTime", { minutes: readingMinutes(pick(locale, post.bodyEn, post.bodyUr)) })}
                      </p>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-8 rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">{t("empty")}</p>
          )}
        </div>
      </section>
    </>
  );
}
