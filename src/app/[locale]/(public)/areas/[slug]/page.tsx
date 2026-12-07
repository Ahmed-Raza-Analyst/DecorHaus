import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { ProjectCard } from "@/components/site/project-card";
import { ArrowRight, MapPin, Truck } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const area = await prisma.serviceArea.findUnique({ where: { slug } });
  if (!area) return {};
  return {
    title: `${pick(locale, area.nameEn, area.nameUr)} — Interior design`,
    description: pick(locale, area.descriptionEn, area.descriptionUr),
  };
}

export default async function AreaDetailPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getTranslations("areas");
  const tc = await getTranslations("common");
  const area = await prisma.serviceArea.findUnique({ where: { slug } });
  if (!area) notFound();

  const name = pick(locale, area.nameEn, area.nameUr);
  const [projects, suppliers] = await Promise.all([
    prisma.showcaseProject.findMany({ where: { published: true, area: { contains: area.nameEn, mode: "insensitive" } } }),
    prisma.supplier.findMany({ where: { area: { contains: area.nameEn, mode: "insensitive" } }, take: 4 }),
  ]);

  return (
    <>
      <PageHero eyebrow={t("freeVisit")} title={t("projectsIn", { area: name })} sub={pick(locale, area.descriptionEn, area.descriptionUr)}>
        <Breadcrumbs items={[{ href: "/", label: tc("home") }, { href: "/areas", label: t("title") }, { label: name }]} />
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-[1fr_320px]">
          <div>
            {projects.length ? (
              <div className="grid gap-5 md:grid-cols-2">
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} locale={locale} />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-line bg-card p-8 text-sm text-muted">{t("noProjects")}</p>
            )}

            {suppliers.length ? (
              <div className="mt-8">
                <h2 className="display-md">{locale === "ur" ? "مقامی سپلائرز" : "Local suppliers"}</h2>
                <p className="mt-1 text-sm text-muted">{t("localNote", { area: name })}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {suppliers.map((supplier) => (
                    <li key={supplier.id} className="chip bg-bg">
                      {supplier.name} · {supplier.category}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="card p-5">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                <MapPin className="size-4 text-cobalt" aria-hidden="true" />
                {name}
              </p>
              <p className="mt-2 flex items-start gap-2 text-xs text-muted">
                <Truck className="mt-0.5 size-4 shrink-0 text-turquoise" aria-hidden="true" />
                {t("freeVisit")} · {locale === "ur" ? "کوئی سفری فیس نہیں" : "No travel fee"}
              </p>
              <Link href={`/contact?area=${area.slug}`} className="btn btn-cta mt-4 w-full">
                {t("bookArea", { area: name })}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
            <p className="rounded-xl border border-line bg-card p-4 text-xs text-muted">{t("travelFee")}</p>
          </aside>
        </div>
      </section>
    </>
  );
}
