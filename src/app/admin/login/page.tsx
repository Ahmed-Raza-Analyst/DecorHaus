import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Staff login", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  const session = await getSession();
  if (session && session.role !== "CUSTOMER") redirect("/admin");

  return (
    <main className="grid min-h-screen place-items-center bg-cobalt-deep p-5">
      <div className="w-full max-w-sm rounded-2xl bg-bg p-6 shadow-2xl md:p-8">
        <Logo />
        <h1 className="mt-5 font-display text-2xl text-ink">Staff sign in</h1>
        <p className="mt-1 text-sm text-muted">Leads, bookings, quotes and projects.</p>
        <div className="mt-5">
          <LoginForm showDemo={process.env.NODE_ENV !== "production"} />
        </div>
        <p className="mt-5 text-center text-[11px] text-muted">DécorHaus internal · Authorised staff only</p>
      </div>
    </main>
  );
}
