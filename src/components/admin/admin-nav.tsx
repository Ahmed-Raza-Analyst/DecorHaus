"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Clock,
  FileText,
  HandCoins,
  HardHat,
  Images,
  LayoutDashboard,
  Palette,
  Settings,
  Star,
  Truck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/admin/availability", label: "Availability", icon: Clock },
  { href: "/admin/quotes", label: "Quotes", icon: FileText },
  { href: "/admin/projects", label: "Projects", icon: Wrench },
  { href: "/admin/designs", label: "Designs", icon: Palette },
  { href: "/admin/payments", label: "Payments", icon: Wallet },
  { href: "/admin/suppliers", label: "Suppliers", icon: Truck },
  { href: "/admin/purchases", label: "Purchases", icon: HardHat },
  { href: "/admin/commissions", label: "Commissions", icon: HandCoins },
  { href: "/admin/trades", label: "Trades", icon: Wrench },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/content", label: "Content", icon: Images },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={cn("flex gap-1", className)} aria-label="Admin">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/8 hover:text-white",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
