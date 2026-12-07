import { cache } from "react";
import { prisma } from "./db";
import { DEFAULT_PRICING_SETTINGS, pricingSettingsSchema, type PricingSettings } from "./pricing";

export type SiteContact = {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapUrl: string;
  hours: string;
  ownerConfirmed: boolean;
};

export type SiteFlags = { aiRender: boolean; onlinePayments: boolean };

export type SiteIntegrations = {
  whatsappApiNumber: string;
  whatsappTemplate: string;
  emailProvider: "resend" | "smtp" | "log";
  emailFrom: string;
  ga4Id: string;
  metaPixelId: string;
  aiRenderProvider: "none" | "openai" | "stability";
};

export type SiteSettings = {
  contact: SiteContact;
  paymentTerms: { milestoneSplit: number[]; instalments: number; instalmentMinTotal: number; instalmentMarkup: number };
  guarantee: { perDay: number; warrantyMonths: Record<string, number> };
  travelFee: number;
  social: { instagram: string; facebook: string };
  flags: SiteFlags;
  integrations: SiteIntegrations;
  notifications: Record<string, string>;
};

const FALLBACK: SiteSettings = {
  contact: {
    phone: "+92 300 1234567",
    whatsapp: "923001234567",
    email: "hello@decorhaus.pk",
    address: "Shop 12, Main Bahadurabad Road, Karachi",
    mapUrl: "https://maps.google.com/?q=Bahadurabad+Karachi",
    hours: "Mon to Sat, 11am to 8pm. Sunday by appointment.",
    ownerConfirmed: false,
  },
  paymentTerms: { milestoneSplit: [40, 40, 20], instalments: 3, instalmentMinTotal: 100000, instalmentMarkup: 0 },
  guarantee: { perDay: 2000, warrantyMonths: { ESSENTIAL: 6, SIGNATURE: 6, PREMIUM: 12 } },
  travelFee: 2000,
  social: { instagram: "https://instagram.com/decorhaus.pk", facebook: "https://facebook.com/decorhaus.pk" },
  flags: { aiRender: false, onlinePayments: true },
  integrations: {
    whatsappApiNumber: "",
    whatsappTemplate: "booking_update",
    emailProvider: "log",
    emailFrom: "hello@decorhaus.pk",
    ga4Id: "",
    metaPixelId: "",
    aiRenderProvider: "none",
  },
  notifications: {},
};

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const rows = await prisma.appSetting.findMany();
    const map = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    return {
      contact: { ...FALLBACK.contact, ...(map.contact as object) },
      paymentTerms: { ...FALLBACK.paymentTerms, ...(map.paymentTerms as object) },
      guarantee: { ...FALLBACK.guarantee, ...(map.guarantee as object) },
      travelFee: typeof map.travelFee === "number" ? map.travelFee : FALLBACK.travelFee,
      social: { ...FALLBACK.social, ...(map.social as object) },
      flags: { ...FALLBACK.flags, ...(map.flags as object) },
      integrations: { ...FALLBACK.integrations, ...(map.integrations as object) },
      notifications: { ...FALLBACK.notifications, ...(map.notifications as object) },
    };
  } catch {
    return FALLBACK;
  }
});

export const getPricingSettings = cache(async (): Promise<PricingSettings> => {
  try {
    const row = await prisma.pricingSettings.findFirst({ where: { active: true }, orderBy: { version: "desc" } });
    if (!row) return DEFAULT_PRICING_SETTINGS;
    return pricingSettingsSchema.parse({
      version: row.version,
      rates: row.rates,
      designFeePerRoom: row.designFeePerRoom,
      designFeePerSqft: row.designFeePerSqft,
      pmTiers: row.pmTiers,
      pmMode: row.pmMode,
      addOns: row.addOns,
      guaranteePerDay: row.guaranteePerDay,
    });
  } catch {
    return DEFAULT_PRICING_SETTINGS;
  }
});

export function whatsappLink(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatKarachiDate(date: Date | string, locale = "en", options?: Intl.DateTimeFormatOptions): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === "ur" ? "ur-PK" : "en-PK", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(value);
}
