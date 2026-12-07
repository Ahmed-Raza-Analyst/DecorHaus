import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { getPricingSettings } from "@/lib/settings";
import { computeQuote, formatRs, packageIdFromSlug } from "@/lib/pricing";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { PackageCard } from "@/components/site/package-card";
import { ArrowRight } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "packages" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function PackagesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("packages");
  const tc = await getTranslations("common");
  const [pricing, packages] = await Promise.all([
    getPricingSettings(),
    prisma.package.findMany({ orderBy: { sort: "asc" } }),
  ]);

  const rows = packages.map((pkg) => ({
    pkg,
    quote: computeQuote({ areaSqft: 150, rooms: 1, packageId: packageIdFromSlug(pkg.slug), addOnIds: [] }, pricing),
  }));

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />

      <section className="section">
        <div className="container-page grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map(({ pkg, quote }) => (
            <PackageCard key={pkg.id} pkg={pkg} quote={quote} locale={locale} />
          ))}
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page">
          <h2 className="display-md">{t("comparisonTitle")}</h2>
          <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-bg">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">{t("comparisonTitle")}</caption>
              <thead className="bg-cobalt-deep text-white">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("package")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("price150")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("perSqft")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("days")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("warranty")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("bestFor")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map(({ pkg, quote }) => (
                  <tr key={pkg.id} className={pkg.popular ? "bg-cobalt/5" : undefined}>
                    <th scope="row" className="px-4 py-3 text-start font-display text-base">
                      {pick(locale, pkg.nameEn, pkg.nameUr)}
                      {pkg.popular ? <span className="ms-2 text-[10px] font-bold uppercase text-pomegranate">{t("popular")}</span> : null}
                    </th>
                    <td className="px-4 py-3 font-semibold tabular">{formatRs(quote.total)}</td>
                    <td className="px-4 py-3 tabular">{pkg.ratePerSqft ? formatRs(pkg.ratePerSqft) : "—"}</td>
                    <td className="px-4 py-3 tabular">{quote.guaranteedDays || "—"}</td>
                    <td className="px-4 py-3">
                      {pkg.slug === "design-only"
                        ? "—"
                        : `${pricing.guaranteePerDay ? "" : ""}${pkg.slug === "premium" ? 12 : 6} ${locale === "ur" ? "ماہ" : "months"}`}
                    </td>
                    <td className="px-4 py-3 text-muted">{pick(locale, pkg.descriptionEn, pkg.descriptionUr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">
            {locale === "ur"
              ? "قیمتیں 150 مربع فٹ کمرے کے لیے، ایک ہی pricing engine سے۔ بڑے کمرے رقبے کے مطابق۔"
              : "Prices are for a 150 sq ft room from the same pricing engine. Larger rooms scale with area."}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-page rounded-[24px] bg-cobalt-deep p-7 text-white md:p-10">
          <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <h2 className="display-md text-white">{t("features")}</h2>
              <ul className="mt-3 grid gap-2 text-sm text-white/75 sm:grid-cols-2">
                <li>✓ {locale === "ur" ? "فکس قیمت، تحریری کوٹ" : "Fixed price, written quote"}</li>
                <li>✓ {locale === "ur" ? "تعمیر سے پہلے تھری ڈی" : "3D before execution"}</li>
                <li>✓ {locale === "ur" ? "وقت پر یا Rs 2,000 فی دن" : "On time or Rs 2,000 per day"}</li>
                <li>✓ {locale === "ur" ? "سپلائر انوائس قیمت" : "Supplier invoice pricing"}</li>
              </ul>
            </div>
            <Link href="/contact" className="btn btn-cta shrink-0">
              {tc("bookVisit")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
