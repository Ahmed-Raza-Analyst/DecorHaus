import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { getPricingSettings, getSiteSettings } from "@/lib/settings";
import { computeQuote, formatRs, packageIdFromSlug, type PackageId } from "@/lib/pricing";
import { pick } from "@/lib/utils";
import { SectionHeading } from "@/components/site/section-heading";
import { CostCalculator } from "@/components/site/cost-calculator";
import { PackageCard } from "@/components/site/package-card";
import { ProjectCard } from "@/components/site/project-card";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { ArrowRight, BadgeCheck, Box, Compass, HardHat, Palette, ReceiptText, TimerReset, MapPin, Star } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("title"), description: t("description") };
}

const serviceIcons = { compass: Compass, box: Box, palette: Palette, "hard-hat": HardHat } as const;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("home");
  const tc = await getTranslations("common");
  const ts = await getTranslations("services");
  const tp = await getTranslations("pricing");
  const td = await getTranslations("designer");
  const tproc = await getTranslations("process");
  const [settings, pricing, services, packages, projects, faqs, areas] = await Promise.all([
    getSiteSettings(),
    getPricingSettings(),
    prisma.service.findMany({ orderBy: { sort: "asc" } }),
    prisma.package.findMany({ orderBy: { sort: "asc" } }),
    prisma.showcaseProject.findMany({ where: { featured: true, published: true }, take: 3 }),
    prisma.faq.findMany({ where: { published: true }, orderBy: { sort: "asc" }, take: 5 }),
    prisma.serviceArea.findMany({ orderBy: { sort: "asc" } }),
  ]);

  const packageQuotes = packages.map((pkg) => ({
    pkg,
    quote: computeQuote({ areaSqft: 150, rooms: 1, packageId: packageIdFromSlug(pkg.slug), addOnIds: [] }, pricing),
  }));
  const signature = packageQuotes.find((row) => row.pkg.slug === "signature") ?? packageQuotes[0];

  const promises = [
    { icon: BadgeCheck, title: t("promiseFixedTitle"), body: t("promiseFixedBody") },
    { icon: Box, title: t("promisePreviewTitle"), body: t("promisePreviewBody") },
    { icon: TimerReset, title: t("promiseTimeTitle"), body: t("promiseTimeBody") },
    { icon: ReceiptText, title: t("promiseSupplierTitle"), body: t("promiseSupplierBody") },
  ];

  const steps = [
    { title: tproc("step1Title"), body: tproc("step1Body") },
    { title: tproc("step2Title"), body: tproc("step2Body") },
    { title: tproc("step3Title"), body: tproc("step3Body") },
    { title: tproc("step4Title"), body: tproc("step4Body") },
    { title: tproc("step5Title"), body: tproc("step5Body") },
    { title: tproc("step6Title"), body: tproc("step6Body") },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: pick(locale, faq.questionEn, faq.questionUr),
      acceptedAnswer: { "@type": "Answer", text: pick(locale, faq.answerEn, faq.answerUr) },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute -end-24 top-10 hidden size-[460px] rounded-full opacity-[0.07] md:block"
          style={{ backgroundImage: "url(/illustrations/pattern-kashi.svg)", backgroundSize: "120px" }}
          aria-hidden="true"
        />
        <div className="container-page grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[1.03fr_0.97fr] lg:py-20">
          <div>
            <p className="eyebrow">
              <span className="inline-block size-2 rounded-full bg-pomegranate" aria-hidden="true" />
              {t("kicker")}
            </p>
            <h1 className="display-xl mt-4 text-ink">{t("title")}</h1>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-cobalt">
              Measured · Drawn · Priced honestly
            </p>
            <p className="lede mt-4">{t("sub")}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/contact" className="btn btn-cta">
                {t("ctaPrimary")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
              <Link href="/design" className="btn btn-ghost">
                {t("ctaSecondary")}
              </Link>
            </div>

            <p className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-muted">
              <MapPin className="size-3.5 text-turquoise" aria-hidden="true" />
              {t("heroNote")}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <span className="chip">{tc("meaningDecor")}</span>
              <span className="chip">{tc("meaningHaus")}</span>
              <span className="chip">
                <Star className="size-3 text-pomegranate" aria-hidden="true" />
                {locale === "ur" ? "4 وعدے، تحریر میں" : "4 promises, in writing"}
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[26px] border border-line bg-card shadow-[var(--shadow-soft)]">
              <div className="kashi-band" aria-hidden="true" />
              <img
                src="/illustrations/hero-room.svg"
                alt={locale === "ur" ? "دیسی لاؤنج کے تھری ڈی تصور کی مثال" : "Illustration of a contemporary Pakistani lounge concept"}
                width={1000}
                height={760}
                className="w-full object-cover"
                fetchPriority="high"
              />
              <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-[11px] text-muted">
                <span>{locale === "ur" ? "تصوراتی خاکہ، اصل پروجیکٹ کی تصویر نہیں" : "Concept illustration, not a project photo"}</span>
                <span className="font-semibold text-cobalt">3D</span>
              </div>
            </div>

            {signature ? (
              <div className="absolute -bottom-6 start-2 w-[230px] rounded-2xl border border-line bg-bg p-4 shadow-[var(--shadow-soft)] md:start-6">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  {pick(locale, signature.pkg.nameEn, signature.pkg.nameUr)} · 150 sq ft
                </p>
                <p className="mt-1 font-display text-2xl text-ink">{formatRs(signature.quote.total)}</p>
                <p className="mt-1 text-[11px] text-muted">
                  {signature.quote.guaranteedDays} {tc("days")} · {tc("guaranteed")}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <SectionHeading eyebrow={tc("brand")} title={t("promisesTitle")} sub={t("promisesSub")} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {promises.map((promise) => (
              <article key={promise.title} className="card p-5">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt">
                  <promise.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg text-ink">{promise.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{promise.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page">
          <SectionHeading
            title={t("servicesTitle")}
            sub={t("servicesSub")}
            action={
              <Link href="/services" className="btn btn-ghost btn-sm">
                {tc("viewAll")}
              </Link>
            }
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => {
              const Icon = serviceIcons[service.icon as keyof typeof serviceIcons] ?? Compass;
              return (
                <Link key={service.id} href={`/services/${service.slug}`} className="card card-hover group flex flex-col p-5">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-cobalt text-white">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-lg text-ink">{pick(locale, service.titleEn, service.titleUr)}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{pick(locale, service.summaryEn, service.summaryUr)}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cobalt">
                    {tc("learnMore")}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-cobalt-deep text-white">
        <div className="container-page grid items-center gap-8 py-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow !text-turquoise">{locale === "ur" ? "تھری ڈی اسٹوڈیو" : "3D STUDIO"}</p>
            <h2 className="display-lg mt-3 text-white">{t("designerTitle")}</h2>
            <p className="mt-4 max-w-xl text-white/75">{t("designerBody")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/design" className="btn btn-cta">
                {t("designerCta")}
              </Link>
              <Link href="/pricing" className="btn border-white/25 text-white hover:bg-white/10">
                {tp("calculatorTitle")}
              </Link>
            </div>
            <ul className="mt-6 grid gap-2 text-sm text-white/75 sm:grid-cols-2">
              {[
                locale === "ur" ? "اصل کمرے کے ناپ" : "Your real room dimensions",
                locale === "ur" ? "زندہ قیمت اور دن" : "Live price and days",
                locale === "ur" ? "ایچ ڈی تصویر" : "HD concept render",
                locale === "ur" ? "کوٹ کے لیے بھیجیں" : "Send for a quote",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <BadgeCheck className="size-4 text-turquoise" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative rounded-[24px] border border-white/15 bg-white/5 p-3">
            <img
              src="/illustrations/style-modern-minimal.svg"
              alt={locale === "ur" ? "تھری ڈی ڈیزائنر کے منظر کی مثال" : "Illustration of the 3D designer viewport"}
              width={800}
              height={560}
              className="w-full rounded-2xl"
              loading="lazy"
            />
            <div className="absolute bottom-6 start-6 rounded-xl bg-bg/95 px-4 py-3 text-ink shadow-lg">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{td("livePrice")}</p>
              <p className="font-display text-xl">{signature ? formatRs(signature.quote.total) : "—"}</p>
            </div>
            <div className="absolute end-6 top-6 rounded-full bg-pomegranate px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              {locale === "ur" ? "زندہ" : "Live"}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <SectionHeading
            title={t("packagesTitle")}
            sub={t("packagesSub")}
            action={
              <Link href="/packages" className="btn btn-ghost btn-sm">
                {tc("viewAll")}
              </Link>
            }
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {packageQuotes.map(({ pkg, quote }) => (
              <PackageCard key={pkg.id} pkg={pkg} quote={quote} locale={locale} compact />
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="eyebrow">{tp("calculatorTitle")}</p>
            <h2 className="display-lg mt-3">{t("calculatorTitle")}</h2>
            <p className="lede mt-3">{t("calculatorSub")}</p>
            <ul className="mt-5 space-y-2 text-sm text-muted">
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-turquoise" aria-hidden="true" />{tp("neverCharged1")}</li>
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-turquoise" aria-hidden="true" />{tp("neverCharged2")}</li>
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-turquoise" aria-hidden="true" />{tp("neverCharged4")}</li>
            </ul>
          </div>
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
      </section>

      <section className="section">
        <div className="container-page">
          <SectionHeading
            title={t("projectsTitle")}
            sub={t("projectsSub")}
            action={
              <Link href="/projects" className="btn btn-ghost btn-sm">
                {tc("viewAll")}
              </Link>
            }
          />
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, index) => (
              <ProjectCard key={project.id} project={project} locale={locale} priority={index === 0} />
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page">
          <SectionHeading title={t("processTitle")} sub={t("processSub")} />
          <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="relative rounded-2xl border border-line bg-bg p-5">
                <span className="font-display text-3xl text-cobalt/25">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-1 font-display text-lg text-ink">{step.title}</h3>
                <p className="mt-2 text-sm text-muted">{step.body}</p>
                {index < 5 ? (
                  <span className="absolute -end-2 top-1/2 hidden size-4 -translate-y-1/2 rotate-45 border-e border-t border-line bg-bg lg:block" aria-hidden="true" />
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <div className="overflow-hidden rounded-[26px] bg-cobalt-deep text-white">
            <div className="kashi-band" aria-hidden="true" />
            <div className="grid gap-8 p-7 md:grid-cols-[1fr_0.8fr] md:p-10">
              <div>
                <p className="eyebrow !text-turquoise">{locale === "ur" ? "ہماری ضمانت" : "OUR GUARANTEE"}</p>
                <h2 className="display-lg mt-3 text-white">{t("guaranteeTitle")}</h2>
                <p className="mt-4 max-w-xl text-white/75">{t("guaranteeBody")}</p>
                <Link href="/guarantee" className="btn btn-cta mt-6">
                  {tproc("termsLink")}
                </Link>
              </div>
              <div className="flex flex-col justify-center rounded-2xl border border-white/15 bg-white/5 p-6">
                <p className="font-display text-[3.4rem] leading-none text-white">
                  {formatRs(settings.guarantee.perDay)}
                </p>
                <p className="mt-2 text-sm text-white/70">
                  {locale === "ur" ? "فی دن تاخیر، پروجیکٹ مینجمنٹ فیس سے کٹوتی" : "per day late, deducted from the project management fee"}
                </p>
                <p className="mt-4 text-xs text-white/55">
                  {locale === "ur" ? "پوری فیس تک۔ آپ کے پورٹل میں لائن بہ لائن۔" : "Up to the full fee. Shown line by line in your portal."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page">
          <SectionHeading title={t("areasTitle")} sub={t("areasSub")} />
          <ul className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {areas.map((area) => (
              <li key={area.id}>
                <Link
                  href={`/areas/${area.slug}`}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-cobalt hover:text-cobalt"
                >
                  <MapPin className="size-3.5 shrink-0 text-turquoise" aria-hidden="true" />
                  {pick(locale, area.nameEn, area.nameUr)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="eyebrow">{locale === "ur" ? "سوالات" : "FAQ"}</p>
            <h2 className="display-lg mt-3">{t("faqTitle")}</h2>
            <p className="lede mt-3">{t("faqSub")}</p>
            <Link href="/faq" className="btn btn-ghost mt-5">
              {locale === "ur" ? "تمام سوالات" : "All questions"}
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

      <section className="section pt-0">
        <div className="container-page">
          <div className="rounded-[26px] border border-line bg-card p-7 text-center md:p-12">
            <p className="eyebrow justify-center">{locale === "ur" ? "اگلا قدم" : "NEXT STEP"}</p>
            <h2 className="display-lg mt-3">{t("ctaTitle")}</h2>
            <p className="lede mx-auto mt-3">{t("ctaBody")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/contact" className="btn btn-cta">
                {tc("bookVisit")}
              </Link>
              <Link href="/design" className="btn btn-primary">
                {t("designerCta")}
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted">{t("trustNote")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
