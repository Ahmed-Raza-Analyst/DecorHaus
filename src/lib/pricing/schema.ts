import { z } from "zod";

export const PACKAGE_IDS = ["ESSENTIAL", "SIGNATURE", "PREMIUM", "DESIGN_ONLY"] as const;
export type PackageId = (typeof PACKAGE_IDS)[number];

export const packageIdSchema = z.enum(PACKAGE_IDS);

export const pmTierSchema = z.object({
  upTo: z.number().positive().nullable(),
  rate: z.number().min(0).max(1),
});

export const addOnSchema = z.object({
  id: z.string().min(1),
  labelEn: z.string().min(1),
  labelUr: z.string().min(1),
  price: z.number().int().nonnegative(),
});

export const pricingSettingsSchema = z.object({
  version: z.number().int().positive(),
  rates: z.object({
    ESSENTIAL: z.number().int().positive(),
    SIGNATURE: z.number().int().positive(),
    PREMIUM: z.number().int().positive(),
  }),
  designFeePerRoom: z.number().int().positive(),
  designFeePerSqft: z.number().int().positive(),
  pmTiers: z.array(pmTierSchema).min(1),
  pmMode: z.enum(["WHOLE", "MARGINAL"]).default("MARGINAL"),
  addOns: z.array(addOnSchema),
  guaranteePerDay: z.number().int().positive(),
});

export type PricingSettings = z.infer<typeof pricingSettingsSchema>;
export type AddOn = z.infer<typeof addOnSchema>;

export const lineItemSchema = z.object({
  description: z.string().min(1),
  qty: z.number().positive(),
  unit: z.string().min(1),
  unitPrice: z.number().int().nonnegative(),
  supplierId: z.string().optional(),
  productId: z.string().optional(),
});

export const quoteInputSchema = z.object({
  areaSqft: z.number().min(50).max(5000),
  rooms: z.number().int().min(1).max(12),
  packageId: packageIdSchema,
  addOnIds: z.array(z.string()).default([]),
  lineItems: z.array(lineItemSchema).optional(),
});

export type QuoteInput = z.infer<typeof quoteInputSchema>;
export type LineItem = z.infer<typeof lineItemSchema>;

export const DEFAULT_PRICING_SETTINGS: PricingSettings = {
  version: 1,
  rates: { ESSENTIAL: 550, SIGNATURE: 900, PREMIUM: 1500 },
  designFeePerRoom: 15000,
  designFeePerSqft: 60,
  pmTiers: [
    { upTo: 300000, rate: 0.15 },
    { upTo: 1000000, rate: 0.12 },
    { upTo: null, rate: 0.1 },
  ],
  pmMode: "MARGINAL",
  addOns: [
    { id: "false-ceiling", labelEn: "False ceiling with cove lighting", labelUr: "کوئو لائٹنگ کے ساتھ فالس چھت", price: 45000 },
    { id: "feature-wall", labelEn: "Wood or kashi feature wall", labelUr: "لکڑی یا کاشی فیچر وال", price: 18000 },
    { id: "wardrobe", labelEn: "Modular wardrobe upgrade", labelUr: "ماڈیولر الماری اپ گریڈ", price: 65000 },
    { id: "lighting-plan", labelEn: "Load-shedding lighting plan", labelUr: "لوڈ شیڈنگ لائٹنگ پلان", price: 22000 },
    { id: "curtains", labelEn: "Made-to-measure curtains", labelUr: "ناپ کے پردے", price: 25000 },
  ],
  guaranteePerDay: 2000,
};
