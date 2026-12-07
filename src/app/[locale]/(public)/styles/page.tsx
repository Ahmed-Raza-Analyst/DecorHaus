import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { ArrowRight } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "styles" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function StylesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("styles");
  const tc = await getTranslations("common");
  const styles = await prisma.style.findMany({ orderBy: { sort: "asc" } });

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />
      <section className="section">
        <div className="container-page grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {styles.map((style) => {
            const palette = (style.palette as string[]) ?? [];
            return (
              <article key={style.id} className="card card-hover overflow-hidden">
                <img
                  src={style.coverUrl ?? "/illustrations/style-modern-minimal.svg"}
                  alt={pick(locale, style.nameEn, style.nameUr)}
                  width={800}
                  height={560}
                  className="aspect-[4/3] w-full object-cover"
                  loading="lazy"
                />
                <div className="p-5">
                  <h2 className="font-display text-xl text-ink">{pick(locale, style.nameEn, style.nameUr)}</h2>
                  <p className="mt-2 text-sm text-muted">{pick(locale, style.descriptionEn, style.descriptionUr)}</p>
                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{t("palette")}</p>
                    <div className="mt-2 flex gap-1.5">
                      {palette.map((colour) => (
                        <span
                          key={colour}
                          className="size-7 rounded-full border border-black/10"
                          style={{ backgroundColor: colour }}
                          title={colour}
                        />
                      ))}
                    </div>
                  </div>
                  <Link href={`/design?style=${style.slug}`} className="btn btn-ghost btn-sm mt-4 w-full">
                    {t("openIn3d")}
                    <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
