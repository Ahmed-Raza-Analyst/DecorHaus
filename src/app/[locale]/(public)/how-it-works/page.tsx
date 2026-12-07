import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSiteSettings } from "@/lib/settings";
import { formatRs } from "@/lib/pricing";
import { PageHero } from "@/components/site/page-hero";
import { ArrowRight, CalendarCheck, ShieldCheck, TimerReset } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "process" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function HowItWorksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("process");
  const tc = await getTranslations("common");
  const settings = await getSiteSettings();

  const steps = [
    { day: "0", title: t("step1Title"), body: t("step1Body") },
    { day: "1", title: t("step2Title"), body: t("step2Body") },
    { day: "2–4", title: t("step3Title"), body: t("step3Body") },
    { day: "5–7", title: t("step4Title"), body: t("step4Body") },
    { day: "8+", title: t("step5Title"), body: t("step5Body") },
    { day: "—", title: t("step6Title"), body: t("step6Body") },
  ];

  return (
    <>
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")} />

      <section className="section">
        <div className="container-page">
          <ol className="relative space-y-4 border-s-2 border-line ps-6 md:ms-4">
            {steps.map((step, index) => (
              <li key={step.title} className="relative">
                <span className="absolute -start-[2.15rem] top-1 flex size-6 items-center justify-center rounded-full bg-cobalt text-[11px] font-bold text-white">
                  {index + 1}
                </span>
                <div className="card p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-turquoise">
                    {step.day === "—" ? (locale === "ur" ? "حوالگی" : "HANDOVER") : t("day", { day: step.day })}
                  </p>
                  <h2 className="mt-1 font-display text-xl text-ink">{step.title}</h2>
                  <p className="mt-2 text-sm text-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section bg-card/60">
        <div className="container-page grid gap-5 md:grid-cols-2">
          <div className="card p-6">
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-pomegranate/10 text-pomegranate">
              <TimerReset className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 display-md">{t("guaranteeTitle")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t("guaranteeBody")}</p>
            <p className="mt-4 rounded-xl bg-bg px-4 py-3 font-display text-2xl text-ink">
              {formatRs(settings.guarantee.perDay)} <span className="font-sans text-sm text-muted">{locale === "ur" ? "فی دن" : "per day"}</span>
            </p>
            <Link href="/guarantee" className="btn btn-ghost btn-sm mt-4">
              {t("termsLink")}
            </Link>
          </div>
          <div className="card p-6">
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 display-md">{t("warrantyTitle")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t("warrantyBody")}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                { label: locale === "ur" ? "اسنشل" : "Essential", months: settings.guarantee.warrantyMonths.ESSENTIAL ?? 6 },
                { label: locale === "ur" ? "سگنیچر" : "Signature", months: settings.guarantee.warrantyMonths.SIGNATURE ?? 6 },
                { label: locale === "ur" ? "پریمیم" : "Premium", months: settings.guarantee.warrantyMonths.PREMIUM ?? 12 },
              ].map((row) => (
                <li key={row.label} className="flex items-center justify-between rounded-lg bg-bg px-3 py-2">
                  <span className="text-muted">{row.label}</span>
                  <span className="font-semibold">{row.months} {locale === "ur" ? "ماہ" : "months"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page rounded-[24px] bg-cobalt-deep p-7 text-white md:p-10">
          <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <p className="eyebrow !text-turquoise">{locale === "ur" ? "پہلا قدم" : "FIRST STEP"}</p>
              <h2 className="display-md mt-2 text-white">{locale === "ur" ? "مفت وزٹ سے شروع کریں" : "Start with a free visit"}</h2>
              <p className="mt-2 text-sm text-white/75">
                {locale === "ur" ? "کوئی پابندی نہیں۔ ہم ناپ لے کر تحریری رینج دیں گے۔" : "No obligation. We measure and give you a written range."}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/contact" className="btn btn-cta">
                <CalendarCheck className="size-4" aria-hidden="true" />
                {tc("bookVisit")}
              </Link>
              <Link href="/design" className="btn border-white/25 text-white hover:bg-white/10">
                {tc("learnMore")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
