import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSiteSettings } from "@/lib/settings";
import { Logo } from "@/components/logo";
import { LanguageSwitch } from "./language-switch";
import { MobileMenu, type NavItem } from "./mobile-menu";
import { Phone, Clock } from "lucide-react";

export async function SiteHeader({ locale }: { locale: string }) {
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");
  const settings = await getSiteSettings();

  const items: NavItem[] = [
    { href: "/services", label: t("services") },
    { href: "/design", label: t("design") },
    { href: "/pricing", label: t("pricing") },
    { href: "/projects", label: t("projects") },
    { href: "/about", label: t("about") },
    { href: "/contact", label: t("contact") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/92 backdrop-blur">
      <div className="bg-cobalt-deep text-white">
        <div className="container-page flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 text-[11.5px] sm:text-xs">
          <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-white/80">
            <Phone className="size-3.5" aria-hidden="true" />
            <span dir="ltr">{settings.contact.phone}</span>
          </a>
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <Clock className="size-3.5" aria-hidden="true" />
            {settings.contact.hours}
          </span>
        </div>
      </div>

      <div className="container-page flex h-[68px] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`DécorHaus — ${tc("tagline")}`}>
          <Logo size={38} />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[1.35rem] tracking-tight text-ink">
              Décor<span className="text-cobalt">Haus</span>
            </span>
            <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-muted sm:block">
              Karachi
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 text-[0.9rem] font-medium text-ink transition-colors hover:bg-card hover:text-cobalt"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            <LanguageSwitch locale={locale} />
            <Link href="/portal" className="text-xs font-semibold text-muted hover:text-cobalt">
              {t("portal")}
            </Link>
          </div>
          <div className="hidden sm:block">
            <Link href="/contact" className="btn btn-cta btn-sm">
              {t("book")}
            </Link>
          </div>
          <MobileMenu
            items={items}
            bookLabel={t("book")}
            phone={settings.contact.phone}
            locale={locale}
            menuLabel={t("menu")}
            closeLabel={t("close")}
            portalLabel={t("portal")}
          />
        </div>
      </div>
    </header>
  );
}
