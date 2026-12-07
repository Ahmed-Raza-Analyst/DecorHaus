import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/db";
import { getSiteSettings } from "@/lib/settings";
import { nextKarachiDates } from "@/lib/booking/availability";
import { pick } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { BookingForm } from "@/components/site/booking-form";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ area?: string; design?: string }>;
}) {
  const { locale } = await params;
  const { area: areaSlug, design: designToken } = await searchParams;
  const t = await getTranslations("contact");
  const tc = await getTranslations("common");
  const [settings, areas, services, packages, design] = await Promise.all([
    getSiteSettings(),
    prisma.serviceArea.findMany({ orderBy: [{ featured: "desc" }, { sort: "asc" }] }),
    prisma.service.findMany({ orderBy: { sort: "asc" } }),
    prisma.package.findMany({ orderBy: { sort: "asc" } }),
    designToken ? prisma.design.findUnique({ where: { token: designToken }, select: { token: true, name: true } }) : Promise.resolve(null),
  ]);

  const initialArea = areaSlug
    ? areas.find((area) => area.slug === areaSlug || area.nameEn.toLowerCase() === areaSlug.toLowerCase())
    : undefined;
  const days = nextKarachiDates(14, locale);

  return (
    <>
      <PageHero eyebrow={tc("freeVisit")} title={t("title")} sub={t("subtitle")} />

      <section className="section">
        <div className="container-page grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <BookingForm
            days={days}
            locale={locale}
            whatsapp={settings.contact.whatsapp}
            initialArea={initialArea ? pick(locale, initialArea.nameEn, initialArea.nameUr) : undefined}
            design={design ?? undefined}
            areas={areas.map((area) => ({ value: pick(locale, area.nameEn, area.nameUr), label: pick(locale, area.nameEn, area.nameUr) }))}
            services={services.map((service) => ({ value: pick(locale, service.titleEn, service.titleUr), label: pick(locale, service.titleEn, service.titleUr) }))}
            packages={packages.map((pkg) => ({ value: pkg.slug, label: pick(locale, pkg.nameEn, pkg.nameUr) }))}
          />

          <aside className="space-y-3">
            <div className="card p-5">
              <h2 className="font-display text-xl">{t("studioTitle")}</h2>
              <ul className="mt-3 space-y-3 text-sm">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-cobalt" aria-hidden="true" />
                  <span>{settings.contact.address}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="mt-0.5 size-4 shrink-0 text-cobalt" aria-hidden="true" />
                  <span>{settings.contact.hours}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Phone className="mt-0.5 size-4 shrink-0 text-cobalt" aria-hidden="true" />
                  <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="hover:text-cobalt">{settings.contact.phone}</a>
                </li>
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 size-4 shrink-0 text-cobalt" aria-hidden="true" />
                  <a href={`mailto:${settings.contact.email}`} className="hover:text-cobalt">{settings.contact.email}</a>
                </li>
              </ul>
              <a href={settings.contact.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm mt-4 w-full">
                <MapPin className="size-4" aria-hidden="true" />
                {t("map")}
              </a>
            </div>

            <div className="card p-5">
              <h2 className="font-display text-xl">{t("whatsappTitle")}</h2>
              <p className="mt-1 text-sm text-muted">{locale === "ur" ? "تیز ترین جواب۔ کام کے دنوں میں۔" : "Fastest reply. On working days."}</p>
              <a
                href={`https://wa.me/${settings.contact.whatsapp}?text=${encodeURIComponent("Assalam-o-Alaikum DécorHaus, I would like to book a free site visit.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-cta mt-3 w-full"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {tc("whatsapp")}
              </a>
            </div>

            <div className="rounded-2xl bg-cobalt-deep p-5 text-white">
              <p className="eyebrow !text-turquoise">{tc("freeVisit")}</p>
              <p className="mt-2 text-sm text-white/80">
                {locale === "ur"
                  ? "16 کراچی علاقوں میں مفت وزٹ۔ کوئی پابندی نہیں، تحریری قیمت کی رینج۔"
                  : "Free visits across 16 Karachi areas. No obligation, written price range."}
              </p>
              <p className="mt-3 text-[11px] text-white/60">
                {locale === "ur" ? "وقت پاکستان کے معیاری وقت میں ہے۔" : "Times are Pakistan Standard Time."}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
