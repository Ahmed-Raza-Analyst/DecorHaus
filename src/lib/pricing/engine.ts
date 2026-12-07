import {
  DEFAULT_PRICING_SETTINGS,
  packageIdSchema,
  pricingSettingsSchema,
  quoteInputSchema,
  type PackageId,
  type PricingSettings,
  type QuoteInput,
} from "./schema";

export type PriceBreakdown = {
  packageId: PackageId;
  areaSqft: number;
  rooms: number;
  executionCost: number;
  designFee: number;
  designFeeBasis: "PER_ROOM" | "PER_SQFT";
  pmFee: number;
  pmRate: number;
  pmMode: "WHOLE" | "MARGINAL";
  addOns: number;
  addOnLines: { id: string; labelEn: string; labelUr: string; price: number }[];
  total: number;
  range: { min: number; max: number };
  guaranteedDays: number;
  instalment: number | null;
  milestones: { label: string; percent: number; amount: number }[];
  costPerSqft: number;
  settingsVersion: number;
  guaranteePerDay: number;
  baseDays: number;
};

const BASE_DAYS: Record<Exclude<PackageId, "DESIGN_ONLY">, number> = {
  ESSENTIAL: 10,
  SIGNATURE: 14,
  PREMIUM: 21,
};

export function computePmFee(executionCost: number, settings: PricingSettings): { fee: number; rate: number } {
  const tiers = [...settings.pmTiers].sort((a, b) => (a.upTo ?? Infinity) - (b.upTo ?? Infinity));

  if (settings.pmMode === "WHOLE") {
    const tier = tiers.find((t) => executionCost < (t.upTo ?? Infinity)) ?? tiers[tiers.length - 1];
    return { fee: Math.round(executionCost * tier.rate), rate: tier.rate };
  }

  let fee = 0;
  let previous = 0;
  for (const tier of tiers) {
    const ceiling = tier.upTo ?? Infinity;
    const portion = Math.min(executionCost, ceiling) - previous;
    if (portion > 0) fee += portion * tier.rate;
    if (executionCost <= ceiling) break;
    previous = ceiling;
  }
  return { fee: Math.round(fee), rate: executionCost > 0 ? fee / executionCost : 0 };
}

export function guaranteedDays(areaSqft: number, baseDays: number): number {
  const factor = Math.max(1, Math.sqrt(areaSqft / 150));
  return Math.max(1, Math.round(baseDays * factor));
}

export function computeQuote(rawInput: QuoteInput, rawSettings: PricingSettings = DEFAULT_PRICING_SETTINGS): PriceBreakdown {
  const input = quoteInputSchema.parse(rawInput);
  const settings = pricingSettingsSchema.parse(rawSettings);

  const packageRate = input.packageId === "DESIGN_ONLY" ? 0 : settings.rates[input.packageId];
  const lineItemTotal = input.lineItems?.reduce((sum, line) => sum + Math.round(line.qty * line.unitPrice), 0);
  const executionCost = input.lineItems?.length ? (lineItemTotal ?? 0) : Math.round(input.areaSqft * packageRate);

  const perRoom = input.rooms * settings.designFeePerRoom;
  const perSqft = Math.round(input.areaSqft * settings.designFeePerSqft);
  const designFee = Math.min(perRoom, perSqft);
  const designFeeBasis = perRoom <= perSqft ? "PER_ROOM" : "PER_SQFT";

  const { fee: pmFee, rate: pmRate } = input.packageId === "DESIGN_ONLY" ? { fee: 0, rate: 0 } : computePmFee(executionCost, settings);

  const selectedAddOns = settings.addOns.filter((addOn) => input.addOnIds.includes(addOn.id));
  const addOns = selectedAddOns.reduce((sum, addOn) => sum + addOn.price, 0);

  const total = input.packageId === "DESIGN_ONLY" ? designFee + addOns : executionCost + designFee + pmFee + addOns;

  const baseDays = input.packageId === "DESIGN_ONLY" ? 0 : BASE_DAYS[input.packageId];
  const days = baseDays === 0 ? 0 : guaranteedDays(input.areaSqft, baseDays);

  return {
    packageId: input.packageId,
    areaSqft: input.areaSqft,
    rooms: input.rooms,
    executionCost,
    designFee,
    designFeeBasis,
    pmFee,
    pmRate: Number(pmRate.toFixed(4)),
    pmMode: settings.pmMode,
    addOns,
    addOnLines: selectedAddOns.map(({ id, labelEn, labelUr, price }) => ({ id, labelEn, labelUr, price })),
    total,
    range: { min: Math.round(total * 0.9), max: Math.round(total * 1.1) },
    guaranteedDays: days,
    instalment: total > 100000 ? Math.round(total / 3) : null,
    milestones: [
      { label: "Start", percent: 40, amount: Math.round(total * 0.4) },
      { label: "Midpoint", percent: 40, amount: Math.round(total * 0.4) },
      { label: "Handover", percent: 20, amount: Math.round(total * 0.2) },
    ],
    costPerSqft: Math.round(total / input.areaSqft),
    settingsVersion: settings.version,
    guaranteePerDay: settings.guaranteePerDay,
    baseDays,
  };
}

export function supplierCommission(unitPrice: number, qty: number, commissionRate: number): number {
  return Math.round(unitPrice * qty * commissionRate);
}

export function packageIdFromSlug(slug: string): PackageId {
  return packageIdSchema.parse(slug.replace(/-/g, "_").toUpperCase());
}

export { packageIdSchema, pricingSettingsSchema, quoteInputSchema };
export type { PackageId, PricingSettings, QuoteInput };
