import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { getSiteSettings } from "@/lib/settings";
import { Logo } from "@/components/logo";
import { MapPin, Phone, Mail } from "lucide-react";
import { InstagramIcon, FacebookIcon } from "./social-icons";

export async function SiteFooter({ locale }: { locale: string }) {
  const t = await getTranslations("footer");
  const tc = await getTranslations("common");
  const settings = await getSiteSettings();
  const areas = await prisma.serviceArea.findMany({ orderBy: { sort: "asc" }, take: 8 });

  return (
    <footer className="mt-20 bg-cobalt-deep text-white">
      <div className="kashi-band" aria-hidden="true" />
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3">
            <Logo size={42} />
            <span className="font-display text-2xl">
              Décor<span className="text-turquoise">Haus</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">{t("brandLine")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold text-white/85">
              {tc("meaningDecor")}
            </span>
            <span className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold text-white/85">
              {tc("meaningHaus")}
            </span>
          </div>
          <div className="mt-5 flex gap-2">
            <a
              href={settings.social.instagram}
              className="inline-flex size-10 items-center justify-center rounded-full border border-white/20 hover:border-turquoise"
              aria-label="Instagram"
            >
              <InstagramIcon className="size-4" />
            </a>
            <a
              href={settings.social.facebook}
              className="inline-flex size-10 items-center justify-center rounded-full border border-white/20 hover:border-turquoise"
              aria-label="Facebook"
            >
              <FacebookIcon className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h2 className="font-display text-base text-white">{t("explore")}</h2>
          <ul className="mt-3 space-y-2 text-sm text-white/75">
            {[
              { href: "/services", label: tc("learnMore") },
              { href: "/design", label: "3D designer" },
              { href: "/pricing", label: "Pricing" },
              { href: "/packages", label: "Packages" },
              { href: "/projects", label: "Projects" },
              { href: "/styles", label: "Styles" },
            ].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-turquoise">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-base text-white">{t("company")}</h2>
          <ul className="mt-3 space-y-2 text-sm text-white/75">
            {[
              { href: "/about", label: "About" },
              { href: "/how-it-works", label: "Process and guarantee" },
              { href: "/ideas", label: "Ideas" },
              { href: "/faq", label: "FAQ" },
              { href: "/reviews", label: "Reviews" },
              { href: "/partners", label: "Partner with us" },
              { href: "/portal", label: t("portal") },
            ].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-turquoise">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-base text-white">{t("contact")}</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-white/75">
            <li>
              <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="inline-flex items-start gap-2 hover:text-turquoise">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span dir="ltr">{settings.contact.phone}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${settings.contact.email}`} className="inline-flex items-start gap-2 hover:text-turquoise">
                <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {settings.contact.email}
              </a>
            </li>
            <li className="inline-flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{settings.contact.address}</span>
            </li>
          </ul>
          <h3 className="mt-5 font-display text-base text-white">{t("areas")}</h3>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/65">
            {areas.map((area) => (
              <li key={area.id}>
                <Link href={`/areas/${area.slug}`} className="hover:text-turquoise">
                  {locale === "ur" ? area.nameUr : area.nameEn}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/areas" className="font-semibold text-turquoise">
                {tc("viewAll")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/12">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-white/60 md:flex-row md:items-center md:justify-between">
          <p>{t("rights", { year: 2026 })}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/terms" className="hover:text-turquoise">{t("terms")}</Link>
            <Link href="/privacy" className="hover:text-turquoise">{t("privacy")}</Link>
            <Link href="/guarantee" className="hover:text-turquoise">{t("guarantee")}</Link>
            <Link href="/refunds" className="hover:text-turquoise">{t("refunds")}</Link>
            <Link href="/admin/login" className="hover:text-turquoise">{t("staff")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
