import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Markdown } from "@/components/site/markdown";
import { ServiceIcon } from "@/components/site/service-icon";
import { ProjectCard } from "@/components/site/project-card";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { Check, Clock, ReceiptText, ArrowRight } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const service = await prisma.service.findUnique({ where: { slug } });
  if (!service) return {};
  return {
    title: pick(locale, service.titleEn, service.titleUr),
    description: pick(locale, service.summaryEn, service.summaryUr),
  };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getTranslations("services");
  const tc = await getTranslations("common");
  const [service, projects, faqs] = await Promise.all([
    prisma.service.findUnique({ where: { slug } }),
    prisma.showcaseProject.findMany({ where: { published: true }, take: 2 }),
    prisma.faq.findMany({ where: { published: true }, orderBy: { sort: "asc" }, take: 4 }),
  ]);
  if (!service) notFound();

  const title = pick(locale, service.titleEn, service.titleUr);
  const deliverables = (locale === "ur" ? service.deliverablesUr : service.deliverablesEn) as string[];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: title,
    description: pick(locale, service.summaryEn, service.summaryUr),
    provider: { "@type": "LocalBusiness", name: "DécorHaus", areaServed: "Karachi" },
    areaServed: "Karachi, Pakistan",
    serviceType: title,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero eyebrow={t("allServices")} title={title} sub={pick(locale, service.summaryEn, service.summaryUr)}>
        <Breadcrumbs items={[{ href: "/", label: tc("home") }, { href: "/services", label: t("title") }, { label: title }]} />
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-[1fr_340px]">
          <div>
            <div className="mb-6 inline-flex size-12 items-center justify-center rounded-2xl bg-cobalt text-white">
              <ServiceIcon name={service.icon} className="size-6" />
            </div>
            <Markdown content={pick(locale, service.bodyEn, service.bodyUr)} />

            <h2 className="display-md mt-10">{t("deliverables")}</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2 rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-muted">
                  <Check className="mt-0.5 size-4 shrink-0 text-turquoise" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-10">
              <h2 className="display-md">{t("related")}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} locale={locale} />
                ))}
              </div>
            </div>

            <div className="mt-10">
              <h2 className="display-md">{t("faq")}</h2>
              <FaqAccordion
                className="mt-4"
                items={faqs.map((faq) => ({
                  id: faq.id,
                  question: pick(locale, faq.questionEn, faq.questionUr),
                  answer: pick(locale, faq.answerEn, faq.answerUr),
                }))}
              />
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="card p-5">
              <h2 className="font-display text-lg">{t("feeBasis")}</h2>
              <p className="mt-2 flex items-start gap-2 text-sm text-muted">
                <ReceiptText className="mt-0.5 size-4 shrink-0 text-cobalt" aria-hidden="true" />
                {pick(locale, service.feeBasisEn, service.feeBasisUr)}
              </p>
              <h2 className="mt-4 font-display text-lg">{t("timeline")}</h2>
              <p className="mt-2 flex items-start gap-2 text-sm text-muted">
                <Clock className="mt-0.5 size-4 shrink-0 text-cobalt" aria-hidden="true" />
                {pick(locale, service.timelineEn, service.timelineUr)}
              </p>
              <Link href={`/contact?service=${encodeURIComponent(service.slug)}`} className="btn btn-cta mt-5 w-full">
                {t("book")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
              <Link href="/design" className="btn btn-ghost mt-2 w-full">
                {locale === "ur" ? "تھری ڈی ڈیزائنر آزمائیں" : "Try the 3D designer"}
              </Link>
            </div>
            <div className="card p-5 text-sm text-muted">
              <p className="font-semibold text-ink">{tc("freeVisit")}</p>
              <p className="mt-1">
                {locale === "ur"
                  ? "کراچی کے 16 علاقوں میں مفت۔ باہر Rs 2,000 سفری فیس، جو کام شروع ہونے پر واپس۔"
                  : "Free in 16 Karachi areas. Outside them, Rs 2,000 travel fee, deducted if you go ahead."}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
