"use client";

import { useEffect, useState } from "react";
import { Menu, X, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LanguageSwitch } from "./language-switch";

export type NavItem = { href: string; label: string };

export function MobileMenu({
  items,
  bookLabel,
  phone,
  locale,
  menuLabel,
  closeLabel,
  portalLabel,
}: {
  items: NavItem[];
  bookLabel: string;
  phone: string;
  locale: string;
  menuLabel: string;
  closeLabel: string;
  portalLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={menuLabel}
        aria-expanded={open}
        className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink lg:hidden"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={menuLabel}>
          <button
            type="button"
            className="absolute inset-0 bg-cobalt-deep/60 backdrop-blur-sm"
            aria-label={closeLabel}
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 end-0 flex w-[min(88vw,380px)] flex-col bg-bg p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-display text-xl">DécorHaus</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={closeLabel}
                className="inline-flex size-11 items-center justify-center rounded-full border border-line"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-3 text-lg font-medium text-ink hover:bg-card"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-3 pt-6">
              <LanguageSwitch locale={locale} />
              <Link href="/portal" onClick={() => setOpen(false)} className="text-sm font-semibold text-cobalt">
                {portalLabel}
              </Link>
              <Link href="/contact" onClick={() => setOpen(false)} className="btn btn-cta w-full">
                {bookLabel}
              </Link>
              <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn btn-ghost w-full">
                <Phone className="size-4" aria-hidden="true" />
                {phone}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
