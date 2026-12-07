import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Users, Waves, Zap, Home, Wrench, Quote } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("title"), description: t("missionBody") };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("about");
  const tc = await getTranslations("common");
  const suppliers = await prisma.supplier.findMany({  });
  const categories = [...new Set(suppliers.map((supplier) => supplier.category))].sort();

  const karachiPoints = [
    { icon: Waves, text: locale === "ur" ? "نمی کے خلاف اینٹی فنگل پینٹ اور سیل شدہ لکڑی" : "Anti-fungal paint and sealed wood against humidity" },
    { icon: Zap, text: locale === "ur" ? "لوڈ شیڈنگ کے لیے یو پی ایس فرینڈلی لائٹنگ" : "UPS-friendly lighting for load-shedding" },
    { icon: Home, text: locale === "ur" ? "چھوٹے فلیٹس کے لیے اسٹوریج پہلے لے آؤٹ" : "Storage-first layouts for compact flats" },
    { icon: Wrench, text: locale === "ur" ? "کرائے کے گھروں کے لیے کم نقصان والی تنصیب" : "Low-damage installation for rented homes" },
  ];

  const values = [t("value1"), t("value2"), t("value3"), t("value4")];

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={tc("tagline")} />

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="display-md">{t("storyTitle")}</h2>
            <p className="lede mt-3">{t("storyBody")}</p>
          </div>
          <div className="card p-6">
            <Quote className="size-6 text-turquoise" aria-hidden="true" />
            <h2 className="mt-3 font-display text-2xl">{t("missionTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t("missionBody")}</p>
            <div className="mt-5 flex gap-2">
              <span className="chip">{tc("meaningDecor")}</span>
              <span className="chip">{tc("meaningHaus")}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page">
          <h2 className="display-md">{t("karachiTitle")}</h2>
          <p className="lede mt-3">{t("karachiBody")}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {karachiPoints.map((point) => (
              <li key={point.text} className="flex items-start gap-3 rounded-xl border border-line bg-bg p-4 text-sm text-muted">
                <point.icon className="mt-0.5 size-5 shrink-0 text-cobalt" aria-hidden="true" />
                {point.text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <h2 className="display-md">{t("valuesTitle")}</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value, index) => (
              <li key={value} className="card p-5">
                <span className="font-display text-3xl text-cobalt/25">{String(index + 1).padStart(2, "0")}</span>
                <p className="mt-2 text-sm font-medium text-ink">{value}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page grid gap-6 md:grid-cols-2">
          <div className="card p-6">
            <Users className="size-6 text-cobalt" aria-hidden="true" />
            <h2 className="mt-3 display-md">{t("teamTitle")}</h2>
            <p className="mt-2 text-sm text-muted">{t("teamBody")}</p>
            <div className="mt-4 rounded-xl border border-dashed border-line bg-bg p-5 text-sm text-muted">
              {locale === "ur"
                ? "ٹیم پروفائلز یہاں ظاہر ہوں گے جب مالک ایڈمن پینل میں اصل لوگ شامل کرے گا۔"
                : "Team profiles appear here when the owner adds real people in the admin panel."}
            </div>
          </div>
          <div className="card p-6">
            <h2 className="display-md">{t("networkTitle")}</h2>
            <p className="mt-2 text-sm text-muted">{t("networkBody")}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {categories.map((category) => (
                <li key={category} className="chip bg-bg">{category}</li>
              ))}
            </ul>
            <Link href="/partners" className="btn btn-ghost btn-sm mt-5">
              {locale === "ur" ? "پارٹنر بنیں" : "Partner with us"}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
