import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { BeforeAfterSlider } from "@/components/site/before-after-slider";
import { ProjectCard } from "@/components/site/project-card";
import { CalendarCheck, Clock, MapPin, Ruler, Wallet } from "lucide-react";

type ImageEntry = { src: string; altEn?: string; altUr?: string; illustration?: boolean };
type MaterialEntry = { nameEn: string; nameUr: string };
type BeforeAfter = { before: string; after: string; illustration?: boolean } | null;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const project = await prisma.showcaseProject.findUnique({ where: { slug } });
  if (!project) return {};
  const images = Array.isArray(project.images) ? (project.images as ImageEntry[]) : [];
  return {
    title: pick(locale, project.titleEn, project.titleUr),
    description: pick(locale, project.descriptionEn, project.descriptionUr),
    openGraph: { images: images[0] ? [{ url: images[0].src }] : undefined },
  };
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getTranslations("projects");
  const tc = await getTranslations("common");
  const project = await prisma.showcaseProject.findUnique({ where: { slug } });
  if (!project || !project.published) notFound();

  const images = Array.isArray(project.images) ? (project.images as ImageEntry[]) : [];
  const materials = Array.isArray(project.materials) ? (project.materials as MaterialEntry[]) : [];
  const beforeAfter = project.beforeAfter as BeforeAfter;
  const onTime = project.daysDelivered <= project.daysPromised;
  const title = pick(locale, project.titleEn, project.titleUr);

  const related = await prisma.showcaseProject.findMany({
    where: { published: true, slug: { not: project.slug }, OR: [{ category: project.category }, { area: project.area }] },
    take: 3,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: title,
    description: pick(locale, project.descriptionEn, project.descriptionUr),
    locationCreated: { "@type": "Place", name: `${project.area}, Karachi` },
    creator: { "@type": "Organization", name: "DécorHaus" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero
        eyebrow={project.category}
        title={title}
        sub={project.style}
      >
        <Breadcrumbs items={[{ href: "/", label: tc("home") }, { href: "/projects", label: t("title") }, { label: title }]} />
      </PageHero>

      <section className="section">
        <div className="container-page">
          <div className="grid gap-3 md:grid-cols-[1.5fr_1fr]">
            {images[0] ? (
              <img
                src={images[0].src}
                alt={pick(locale, images[0].altEn ?? title, images[0].altUr ?? title)}
                width={800}
                height={600}
                className="aspect-[4/3] w-full rounded-2xl border border-line object-cover"
              />
            ) : null}
            <div className="grid gap-3">
              {images.slice(1, 3).map((image, index) => (
                <img
                  key={image.src}
                  src={image.src}
                  alt={pick(locale, image.altEn ?? title, image.altUr ?? title)}
                  width={800}
                  height={600}
                  className="aspect-[4/3] w-full rounded-2xl border border-line object-cover"
                  loading={index === 0 ? "eager" : "lazy"}
                />
              ))}
            </div>
          </div>
          {images.some((image) => image.illustration) ? (
            <p className="mt-2 text-xs text-muted">{t("illustrationNote")}</p>
          ) : null}

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="chip"><MapPin className="size-3" aria-hidden="true" />{project.area}</span>
                <span className="chip"><Ruler className="size-3" aria-hidden="true" />{project.style}</span>
                <span className="chip"><Wallet className="size-3" aria-hidden="true" />{project.budgetBand}</span>
              </div>

              <div className="prose-decor mt-5">
                <p>{pick(locale, project.descriptionEn, project.descriptionUr)}</p>
              </div>

              {materials.length ? (
                <div className="mt-8">
                  <h2 className="display-md">{t("materials")}</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {materials.map((material) => (
                      <li key={material.nameEn} className="chip bg-bg">{pick(locale, material.nameEn, material.nameUr)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {beforeAfter?.before && beforeAfter?.after ? (
                <div className="mt-8">
                  <h2 className="display-md">{t("beforeAfter")}</h2>
                  <div className="mt-3">
                    <BeforeAfterSlider
                      before={beforeAfter.before}
                      after={beforeAfter.after}
                      beforeLabel={t("before")}
                      afterLabel={t("after")}
                      altBefore={locale === "ur" ? "کام سے پہلے کمرے کی مثال" : "Illustration of the room before work"}
                      altAfter={locale === "ur" ? "کام کے بعد کمرے کی مثال" : "Illustration of the room after work"}
                    />
                  </div>
                  {beforeAfter.illustration ? <p className="mt-2 text-xs text-muted">{t("illustrationNote")}</p> : null}
                </div>
              ) : null}
            </div>

            <aside className="space-y-3 lg:sticky lg:top-28 lg:self-start">
              <div className="card p-5">
                <dl className="space-y-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted"><CalendarCheck className="size-4" aria-hidden="true" />{t("promised")}</dt>
                    <dd className="font-semibold">{project.daysPromised}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted"><Clock className="size-4" aria-hidden="true" />{t("delivered")}</dt>
                    <dd className={onTime ? "font-semibold text-[#2E6B57]" : "font-semibold text-pomegranate"}>{project.daysDelivered}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 border-t border-line pt-3">
                    <dt className="text-muted">{t("budget")}</dt>
                    <dd className="font-semibold">{project.budgetBand}</dd>
                  </div>
                </dl>
                <p className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${onTime ? "bg-[#2E6B57]/10 text-[#2E6B57]" : "bg-pomegranate/10 text-pomegranate"}`}>
                  {onTime ? t("onTime") : t("lateBy", { days: project.daysDelivered - project.daysPromised })}
                </p>
                <Link href="/contact" className="btn btn-cta mt-4 w-full">
                  {tc("bookVisit")}
                </Link>
              </div>
              <div className="card p-5 text-xs text-muted">
                <p className="font-semibold text-ink">{locale === "ur" ? "اسی طرح کا کام چاہیے؟" : "Want something similar?"}</p>
                <p className="mt-1">
                  {locale === "ur"
                    ? "اس پروجیکٹ کا حوالہ وزٹ درخواست میں شامل کریں۔"
                    : "Mention this project in your visit request and we will bring the material samples."}
                </p>
              </div>
            </aside>
          </div>

          {related.length ? (
            <div className="mt-12">
              <h2 className="display-md">{t("related")}</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {related.map((item) => (
                  <ProjectCard key={item.id} project={item} locale={locale} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
