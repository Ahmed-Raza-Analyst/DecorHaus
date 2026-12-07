import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { getPricingSettings } from "@/lib/settings";
import { packageIdFromSlug } from "@/lib/pricing";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { CostCalculator } from "@/components/site/cost-calculator";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { BadgeCheck, Palette, Percent, ReceiptText, ShieldCheck } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("pricing");
  const tc = await getTranslations("common");
  const [pricing, packages, faqs] = await Promise.all([
    getPricingSettings(),
    prisma.package.findMany({ orderBy: { sort: "asc" } }),
    prisma.faq.findMany({ where: { published: true }, orderBy: { sort: "asc" }, take: 5 }),
  ]);

  const lines = [
    { icon: Palette, title: t("lineDesignTitle"), body: t("lineDesignBody") },
    { icon: Percent, title: t("linePmTitle"), body: t("linePmBody") },
    { icon: ReceiptText, title: t("lineCommissionTitle"), body: t("lineCommissionBody") },
    { icon: ShieldCheck, title: t("linePackagesTitle"), body: t("linePackagesBody") },
  ];

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />

      <section className="section">
        <div className="container-page">
          <h2 className="display-md">{t("revenueTitle")}</h2>
          <p className="lede mt-2">{t("revenueSub")}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {lines.map((line) => (
              <article key={line.title} className="card p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt">
                  <line.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-display text-lg text-ink">{line.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{line.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page">
          <h2 className="display-md">{t("calculatorTitle")}</h2>
          <p className="lede mt-2">{t("calculatorSub")}</p>
          <div className="mt-6">
            <CostCalculator
              settings={pricing}
              locale={locale}
              packages={packages.map((pkg) => ({
                id: packageIdFromSlug(pkg.slug),
                name: pick(locale, pkg.nameEn, pkg.nameUr),
                rate: pkg.ratePerSqft,
              }))}
            />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page grid gap-6 md:grid-cols-2">
          <div className="card p-6">
            <h2 className="display-md">{t("neverChargedTitle")}</h2>
            <ul className="mt-4 space-y-3">
              {[t("neverCharged1"), t("neverCharged2"), t("neverCharged3"), t("neverCharged4")].map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-muted">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-turquoise" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <h2 className="display-md">{t("termsTitle")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t("termsBody")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {pricing && (
                <>
                  <span className="chip">{locale === "ur" ? "40% آغاز" : "40% start"}</span>
                  <span className="chip">{locale === "ur" ? "40% درمیان" : "40% midpoint"}</span>
                  <span className="chip">{locale === "ur" ? "20% حوالگی" : "20% handover"}</span>
                </>
              )}
            </div>
            <p className="mt-3 text-xs text-muted">{t("instalmentNote")}</p>
            <Link href="/guarantee" className="btn btn-ghost btn-sm mt-4">
              {locale === "ur" ? "ضمانت کی شرائط" : "Guarantee terms"}
            </Link>
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="display-md">{locale === "ur" ? "قیمتوں کے سوالات" : "Pricing questions"}</h2>
            <p className="lede mt-2">
              {locale === "ur"
                ? "اگر کوئی چیز واضح نہ ہو تو واٹس ایپ پر پوچھیں۔ ہم تحریری جواب دیں گے۔"
                : "If anything is unclear, ask on WhatsApp. We answer in writing."}
            </p>
            <Link href="/contact" className="btn btn-primary mt-4">
              {tc("bookVisit")}
            </Link>
          </div>
          <FaqAccordion
            items={faqs.map((faq) => ({
              id: faq.id,
              question: pick(locale, faq.questionEn, faq.questionUr),
              answer: pick(locale, faq.answerEn, faq.answerUr),
            }))}
          />
        </div>
      </section>
    </>
  );
}
