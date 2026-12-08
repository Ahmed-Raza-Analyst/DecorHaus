"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function LanguageSwitch({ locale, compact = false }: { locale: string; compact?: boolean }) {
  const pathname = usePathname();
  const next = locale === "ur" ? "en" : "ur";
  const label = locale === "ur" ? "English" : "Urdu";

  return (
    <Link
      href={pathname}
      locale={next}
      lang={next === "ur" ? "ur" : "en"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-cobalt hover:text-cobalt",
        compact && "px-2.5 py-1",
      )}
      aria-label={locale === "ur" ? "Switch to English" : "View this page in Urdu"}
    >
      <span aria-hidden="true" className="text-[11px]">🌐</span>
      {label}
    </Link>
  );
}
