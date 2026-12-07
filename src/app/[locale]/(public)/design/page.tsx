import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/db";
import { getPricingSettings, getSiteSettings } from "@/lib/settings";
import { packageIdFromSlug } from "@/lib/pricing";
import { pick } from "@/lib/utils";
import { DesignerStudio } from "@/components/designer/designer-studio";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "designer" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function DesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ style?: string }>;
}) {
  const { locale } = await params;
  const { style } = await searchParams;
  const [pricing, packages, styles, settings] = await Promise.all([
    getPricingSettings(),
    prisma.package.findMany({ orderBy: { sort: "asc" } }),
    prisma.style.findMany({ orderBy: { sort: "asc" } }),
    getSiteSettings(),
  ]);

  return (
    <DesignerStudio
      settings={pricing}
      locale={locale}
      initialStyle={style}
      featureAiRender={settings.flags.aiRender}
      packages={packages.map((pkg) => ({
        id: packageIdFromSlug(pkg.slug),
        name: pick(locale, pkg.nameEn, pkg.nameUr),
        rate: pkg.ratePerSqft,
      }))}
      styles={styles.map((item) => ({
        slug: item.slug,
        nameEn: item.nameEn,
        nameUr: item.nameUr,
        palette: (item.palette as string[]) ?? [],
      }))}
    />
  );
}
