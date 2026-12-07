import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { ServiceIcon } from "@/components/site/service-icon";
import { ArrowRight, Check } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "services" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("services");
  const tc = await getTranslations("common");
  const services = await prisma.service.findMany({ orderBy: { sort: "asc" } });

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />
      <section className="section">
        <div className="container-page grid gap-5 md:grid-cols-2">
          {services.map((service) => {
            const deliverables = (locale === "ur" ? service.deliverablesUr : service.deliverablesEn) as string[];
            return (
              <article key={service.id} className="card card-hover flex flex-col p-6">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-cobalt text-white">
                  <ServiceIcon name={service.icon} className="size-6" />
                </span>
                <h2 className="mt-4 font-display text-2xl text-ink">{pick(locale, service.titleEn, service.titleUr)}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{pick(locale, service.summaryEn, service.summaryUr)}</p>
                <ul className="mt-4 space-y-1.5 text-sm">
                  {deliverables.slice(0, 4).map((item) => (
                    <li key={item} className="flex items-start gap-2 text-muted">
                      <Check className="mt-1 size-3.5 shrink-0 text-turquoise" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl bg-bg px-3 py-2 text-xs text-muted">
                  <strong className="text-ink">{t("feeBasis")}:</strong> {pick(locale, service.feeBasisEn, service.feeBasisUr)}
                </p>
                <Link href={`/services/${service.slug}`} className="btn btn-ghost btn-sm mt-5 self-start">
                  {tc("learnMore")}
                  <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section pt-0">
        <div className="container-page rounded-[24px] bg-cobalt-deep p-7 text-white md:p-10">
          <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <h2 className="display-md text-white">{locale === "ur" ? "کہاں سے شروع کریں؟" : "Not sure where to start?"}</h2>
              <p className="mt-2 max-w-xl text-sm text-white/75">
                {locale === "ur"
                  ? "مفت سائٹ وزٹ بک کریں۔ ہم ناپ لیں گے، نمی اور وائرنگ دیکھیں گے اور تحریری بجٹ رینج دیں گے۔"
                  : "Book a free site visit. We measure, check damp and wiring, and give you a written budget range."}
              </p>
            </div>
            <Link href="/contact" className="btn btn-cta shrink-0">
              {tc("bookVisit")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
