import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { PartnerForm } from "@/components/site/partner-form";
import { Boxes, Wrench } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "partners" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function PartnersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("partners");
  const tc = await getTranslations("common");

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />
      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-4">
            <div className="card p-5">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt">
                <Boxes className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-display text-xl">{t("supplierTitle")}</h2>
              <p className="mt-2 text-sm text-muted">{t("supplierBody")}</p>
            </div>
            <div className="card p-5">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-pomegranate/10 text-pomegranate">
                <Wrench className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-display text-xl">{t("tradeTitle")}</h2>
              <p className="mt-2 text-sm text-muted">{t("tradeBody")}</p>
            </div>
          </div>
          <div>
            <h2 className="display-md mb-4">{t("formTitle")}</h2>
            <PartnerForm />
          </div>
        </div>
      </section>
    </>
  );
}
