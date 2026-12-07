import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/db";
import { getSiteSettings, whatsappLink } from "@/lib/settings";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { Link } from "@/i18n/navigation";
import { MessageCircle } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function FaqPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const { q } = await searchParams;
  const t = await getTranslations("faq");
  const tc = await getTranslations("common");
  const [settings, all] = await Promise.all([
    getSiteSettings(),
    prisma.faq.findMany({ where: { published: true }, orderBy: [{ group: "asc" }, { sort: "asc" }] }),
  ]);

  const faqs = all.filter((faq) => {
    if (!q) return true;
    const haystack = `${faq.questionEn} ${faq.questionUr} ${faq.answerEn} ${faq.answerUr}`.toLowerCase();
    return haystack.includes(q.toLowerCase());
  });
  const groups = [...new Set(faqs.map((faq) => faq.group))];
  const action = locale === "ur" ? "/ur/faq" : "/faq";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: pick(locale, faq.questionEn, faq.questionUr),
      acceptedAnswer: { "@type": "Answer", text: pick(locale, faq.answerEn, faq.answerUr) },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero eyebrow={tc("brand")} title={t("title")} sub={t("subtitle")}>
        <form action={action} method="get" className="flex max-w-lg gap-2">
          <label htmlFor="faq-q" className="sr-only">{t("searchPlaceholder")}</label>
          <input
            id="faq-q"
            name="q"
            defaultValue={q ?? ""}
            placeholder={t("searchPlaceholder")}
            className="min-h-[46px] flex-1 rounded-full border border-line bg-bg px-4 text-sm"
          />
          <button type="submit" className="btn btn-primary btn-sm">{tc("search")}</button>
        </form>
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-[1fr_300px]">
          <div className="space-y-8">
            {groups.length ? (
              groups.map((group) => (
                <div key={group}>
                  <h2 className="display-md mb-3">{group}</h2>
                  <FaqAccordion
                    items={faqs
                      .filter((faq) => faq.group === group)
                      .map((faq) => ({
                        id: faq.id,
                        question: pick(locale, faq.questionEn, faq.questionUr),
                        answer: pick(locale, faq.answerEn, faq.answerUr),
                      }))}
                  />
                </div>
              ))
            ) : (
              <p className="rounded-2xl border border-line bg-card p-8 text-sm text-muted">{t("empty")}</p>
            )}
          </div>

          <aside className="card h-fit p-5 lg:sticky lg:top-28">
            <h2 className="font-display text-lg">{t("stillQuestions")}</h2>
            <p className="mt-1 text-sm text-muted">
              {locale === "ur" ? "واٹس ایپ پر پوچھیں، ہم کام کے دنوں میں جواب دیتے ہیں۔" : "Ask on WhatsApp. We answer on working days."}
            </p>
            <a
              href={whatsappLink(settings.contact.whatsapp, "Assalam-o-Alaikum DécorHaus, I have a question about interior design.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-cta mt-4 w-full"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              {t("askWhatsapp")}
            </a>
            <Link href="/contact" className="btn btn-ghost mt-2 w-full">{tc("bookVisit")}</Link>
          </aside>
        </div>
      </section>
    </>
  );
}
