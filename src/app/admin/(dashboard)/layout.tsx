import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth/session";
import { Logo } from "@/components/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoutButton } from "@/components/admin/logout-button";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStaff();

  return (
    <div className="min-h-screen bg-bg lg:grid lg:grid-cols-[236px_1fr]">
      <aside className="hidden bg-cobalt-deep p-4 text-white lg:flex lg:flex-col">
        <Link href="/admin" className="flex items-center gap-2 px-2 py-2">
          <Logo size={32} />
          <span className="font-display text-lg">Décor<span className="text-turquoise">Haus</span></span>
        </Link>
        <p className="px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Studio admin</p>
        <AdminNav className="mt-4 flex-col overflow-y-auto" />
        <div className="mt-auto border-t border-white/10 pt-3">
          <p className="px-2 text-xs font-semibold text-white">{session.name}</p>
          <p className="px-2 text-[10px] uppercase tracking-wider text-white/45">{session.role.replace("_", " ")}</p>
          <div className="mt-2 px-1"><LogoutButton /></div>
          <Link href="/" className="mt-2 block px-2 text-[11px] text-white/45 hover:text-white">View website →</Link>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 bg-cobalt-deep text-white lg:hidden">
          <div className="flex items-center justify-between px-4 py-2">
            <Link href="/admin" className="flex items-center gap-2">
              <Logo size={28} />
              <span className="font-display text-base">DécorHaus admin</span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-white/60">{session.name}</span>
              <LogoutButton />
            </div>
          </div>
          <AdminNav className="overflow-x-auto px-2 pb-2" />
        </header>
        <main className="p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
