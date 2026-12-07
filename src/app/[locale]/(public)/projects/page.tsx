import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { ProjectCard } from "@/components/site/project-card";
import { Link } from "@/i18n/navigation";
import { SlidersHorizontal } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "projects" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; area?: string; budget?: string }>;
}) {
  const { locale } = await params;
  const filters = await searchParams;
  const t = await getTranslations("projects");
  const tc = await getTranslations("common");

  const all = await prisma.showcaseProject.findMany({ where: { published: true }, select: { category: true, area: true, budgetBand: true } });
  const categories = [...new Set(all.map((item) => item.category))].sort();
  const areas = [...new Set(all.map((item) => item.area))].sort();
  const budgets = [...new Set(all.map((item) => item.budgetBand))];

  const projects = await prisma.showcaseProject.findMany({
    where: {
      published: true,
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.area ? { area: filters.area } : {}),
      ...(filters.budget ? { budgetBand: filters.budget } : {}),
    },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });

  const action = locale === "ur" ? "/ur/projects" : "/projects";

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />

      <section className="section">
        <div className="container-page">
          <form action={action} method="get" className="card flex flex-col gap-3 p-4 md:flex-row md:items-end">
            <div className="field flex-1">
              <label htmlFor="filter-category">{t("filterCategory")}</label>
              <select id="filter-category" name="category" defaultValue={filters.category ?? ""}>
                <option value="">{t("allCategories")}</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
            <div className="field flex-1">
              <label htmlFor="filter-area">{t("filterArea")}</label>
              <select id="filter-area" name="area" defaultValue={filters.area ?? ""}>
                <option value="">{t("allAreas")}</option>
                {areas.map((area) => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>
            <div className="field flex-1">
              <label htmlFor="filter-budget">{t("filterBudget")}</label>
              <select id="filter-budget" name="budget" defaultValue={filters.budget ?? ""}>
                <option value="">{t("allBudgets")}</option>
                {budgets.map((budget) => (
                  <option key={budget} value={budget}>{budget}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary md:mb-0.5">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              {tc("filter")}
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link href="/projects" className="chip hover:border-cobalt">
              {t("allCategories")}
            </Link>
            {categories.map((category) => (
              <Link key={category} href={`/projects?category=${encodeURIComponent(category)}`} className="chip hover:border-cobalt">
                {category}
              </Link>
            ))}
          </div>

          {projects.length ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project, index) => (
                <ProjectCard key={project.id} project={project} locale={locale} priority={index < 3} />
              ))}
            </div>
          ) : (
            <p className="mt-10 rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">{t("empty")}</p>
          )}

          <p className="mt-6 text-xs text-muted">{t("illustrationNote")}</p>
        </div>
      </section>
    </>
  );
}
