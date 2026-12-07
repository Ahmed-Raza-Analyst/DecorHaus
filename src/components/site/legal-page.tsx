import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { Markdown } from "@/components/site/markdown";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Link } from "@/i18n/navigation";
import { AlertTriangle, ArrowRight } from "lucide-react";

export async function LegalPage({ slug, locale }: { slug: string; locale: string }) {
  const page = await prisma.contentPage.findUnique({ where: { slug } });
  if (!page || page.status !== "PUBLISHED") notFound();
  const t = await getTranslations("legal");
  const tc = await getTranslations("common");

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={pick(locale, page.titleEn, page.titleUr)}>
        <Breadcrumbs items={[{ href: "/", label: tc("home") }, { label: pick(locale, page.titleEn, page.titleUr) }]} />
      </PageHero>
      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-[1fr_300px]">
          <div>
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-pomegranate/25 bg-pomegranate/8 p-4 text-sm text-pomegranate">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>{t("reviewNotice")}</p>
            </div>
            <Markdown content={pick(locale, page.bodyEn, page.bodyUr)} />
          </div>
          <aside className="space-y-4">
            <div className="card p-5">
              <h2 className="font-display text-lg">{t("questions")}</h2>
              <Link href="/contact" className="btn btn-primary btn-sm mt-3 w-full">
                {t("contactUs")}
                <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
            <div className="card p-5 text-sm text-muted">
              <p className="font-semibold text-ink">{pick(locale, page.titleEn, page.titleUr)}</p>
              <p className="mt-1 text-xs">{t("updated", { date: "7 December 2026" })}</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
