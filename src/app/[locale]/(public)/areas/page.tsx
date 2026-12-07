import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { MapPin, ArrowRight } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "areas" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function AreasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("areas");
  const tc = await getTranslations("common");
  const areas = await prisma.serviceArea.findMany({ orderBy: [{ featured: "desc" }, { sort: "asc" }] });

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />

      <section className="section">
        <div className="container-page grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((area) => (
            <Link key={area.id} href={`/areas/${area.slug}`} className="card card-hover group p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                {area.featured ? <span className="chip">{t("freeVisit")}</span> : null}
              </div>
              <h2 className="mt-3 font-display text-xl text-ink">{pick(locale, area.nameEn, area.nameUr)}</h2>
              <p className="mt-2 line-clamp-3 text-sm text-muted">{pick(locale, area.descriptionEn, area.descriptionUr)}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cobalt">
                {t("bookArea", { area: pick(locale, area.nameEn, area.nameUr) })}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
        <div className="container-page mt-6">
          <p className="rounded-xl border border-line bg-card p-4 text-xs text-muted">{t("travelFee")}</p>
        </div>
      </section>
    </>
  );
}
