import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { STYLE_PRESETS, designConfigSchema, packageLabel, roomArea, type DesignConfig } from "@/lib/designer/catalogue";
import { formatRs } from "@/lib/pricing";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { FloorPlan2D } from "@/components/designer/floor-plan-2d";
import { CopyLinkButton } from "@/components/site/copy-link-button";
import { BOMTable } from "@/components/designer/bom-table";
import { BadgeCheck, CalendarCheck, Layers, Ruler } from "lucide-react";


const FLOOR_SWATCH: Record<string, string> = {
  wood: "#C9A66B",
  marble: "#E7E3DA",
  terrazzo: "#DDE2F0",
  tiles: "#C7CEDA",
  carpet: "#B9A58C",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string; token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const design = await prisma.design.findUnique({ where: { token }, select: { name: true } });
  return { title: design?.name ? `${design.name} — saved design` : "Saved design", robots: { index: false, follow: false } };
}

export default async function SavedDesignPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  const t = await getTranslations("designer");
  const tc = await getTranslations("common");
  const design = await prisma.design.findUnique({
    where: { token },
    include: {
      versions: { orderBy: { version: "desc" }, take: 5 },
      renders: { orderBy: { createdAt: "desc" } },
      comments: { include: { author: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 8 },
    },
  });
  if (!design) notFound();

  const parsed = designConfigSchema.safeParse(design.config);
  if (!parsed.success) notFound();
  const config = parsed.data as DesignConfig;
  const preset = STYLE_PRESETS.find((item) => item.slug === config.style.preset);
  const snapshot = (design.priceSnapshot ?? {}) as {
    total?: number;
    guaranteedDays?: number;
    costPerSqft?: number;
    executionCost?: number;
    designFee?: number;
    pmFee?: number;
    addOns?: number;
  };

  return (
    <>
      <PageHero
        eyebrow={locale === "ur" ? "محفوظ ڈیزائن" : "SAVED DESIGN"}
        title={design.name || t("title")}
        sub={`${config.room.width} × ${config.room.length} ft · ${roomArea(config)} ${t("sqft")} · ${config.room.type}`}
      >
        <div className="flex flex-wrap gap-2">
          <span className="chip"><Ruler className="size-3" aria-hidden="true" />{roomArea(config)} {t("sqft")}</span>
          <span className="chip"><Layers className="size-3" aria-hidden="true" />{config.furniture.length} {t("placedItems")}</span>
          <span className="chip"><CalendarCheck className="size-3" aria-hidden="true" />{snapshot.guaranteedDays ?? "—"} {tc("days")}</span>
          <CopyLinkButton label={t("copyLink")} copiedLabel={tc("copied")} />
        </div>
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <FloorPlan2D config={config} />
            <p className="mt-2 text-xs text-muted">{t("renderNote")}</p>

            {design.renders.length ? (
              <div className="mt-6">
                <h2 className="display-md">{t("createHd")}</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {design.renders.map((render) => (
                    <a key={render.id} href={render.url} target="_blank" rel="noopener noreferrer" className="card overflow-hidden">
                      <img src={render.url} alt={design.name} width={render.width} height={render.height} className="w-full object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-6">
              <h2 className="display-md">{t("billOfQuantities")}</h2>
              <BOMTable config={config} locale={locale} />
              <p className="mt-2 text-xs text-muted">{t("indicative")}</p>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="card p-5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{t("livePrice")}</p>
              <p className="mt-1 font-display text-[2.4rem] leading-none text-ink">{formatRs(snapshot.total ?? 0)}</p>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-muted">{t("execution")}</dt><dd>{formatRs(snapshot.executionCost ?? 0)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">{t("designFee")}</dt><dd>{formatRs(snapshot.designFee ?? 0)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">{t("pmFee")}</dt><dd>{formatRs(snapshot.pmFee ?? 0)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">{t("addOns")}</dt><dd>{formatRs(snapshot.addOns ?? 0)}</dd></div>
              </dl>
              <p className="mt-3 border-t border-line pt-3 text-xs text-muted">
                {t("costPerSqft")}: <strong className="text-ink">{formatRs(snapshot.costPerSqft ?? 0)}</strong>
              </p>
              <Link href={`/contact?design=${design.token}`} className="btn btn-cta mt-4 w-full">{t("sendQuote")}</Link>
              <Link href={`/design?style=${config.style.preset}`} className="btn btn-ghost mt-2 w-full">{t("edit")}</Link>
            </div>

            <div className="card p-5">
              <h2 className="font-display text-lg">{t("stylePreset")}</h2>
              <p className="mt-1 text-sm text-muted">{preset ? pick(locale, preset.nameEn, preset.nameUr) : config.style.preset}</p>
              <div className="mt-2 flex gap-1.5">
                <span className="size-8 rounded-full border border-black/10" style={{ backgroundColor: config.style.wallColor }} title={config.style.wallColor} />
                <span className="size-8 rounded-full border border-black/10" style={{ backgroundColor: FLOOR_SWATCH[config.style.floor] ?? "#E7E3DA" }} title={config.style.floor} />
              </div>
              <ul className="mt-3 space-y-1 text-xs text-muted">
                <li>{t("floor")}: {config.style.floor}</li>
                <li>{t("wallFinish")}: {config.style.wallFinish}</li>
                <li>{t("ceiling")}: {config.style.ceiling}</li>
                <li>{t("package")}: {packageLabel(config.style.packageId, locale)}</li>
              </ul>
            </div>

            {design.versions.length > 1 ? (
              <div className="card p-5">
                <h2 className="font-display text-lg">{t("versions")}</h2>
                <ul className="mt-2 space-y-1 text-xs text-muted">
                  {design.versions.map((version) => (
                    <li key={version.id} className="flex justify-between">
                      <span>{t("versionNote", { version: version.version })}</span>
                      <span>{version.createdAt.toLocaleDateString("en-PK")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {design.comments.length ? (
              <div className="card p-5">
                <h2 className="font-display text-lg">{t("comments")}</h2>
                <ul className="mt-2 space-y-2 text-xs">
                  {design.comments.map((comment) => (
                    <li key={comment.id} className="rounded-lg bg-card p-2">
                      <p className="font-semibold text-ink">{comment.author.name}</p>
                      <p className="mt-1 text-muted">{comment.body}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="card p-5 text-xs text-muted">
              <p className="flex items-center gap-2 font-semibold text-ink"><BadgeCheck className="size-4 text-turquoise" aria-hidden="true" />{pick(locale, "Private link", "نجی لنک")}</p>
              <p className="mt-1">{locale === "ur" ? "یہ لنک صرف ان لوگوں کے لیے ہے جنہیں آپ بھیجیں۔" : "Only people you share this link with can open it."}</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
