import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRICING_SETTINGS,
  computePmFee,
  computeQuote,
  formatLakh,
  formatRs,
  guaranteedDays,
  supplierCommission,
} from "@/lib/pricing";

const base: { areaSqft: number; rooms: number; addOnIds: string[] } = { areaSqft: 150, rooms: 1, addOnIds: [] };

describe("pricing worked check (whole-amount tiers)", () => {
  const whole = { ...DEFAULT_PRICING_SETTINGS, pmMode: "WHOLE" as const };

  it("Essential", () => {
    const q = computeQuote({ ...base, packageId: "ESSENTIAL" }, whole);
    expect(q.executionCost).toBe(82500);
    expect(q.designFee).toBe(9000);
    expect(q.pmFee).toBe(12375);
    expect(q.total).toBe(103875);
    expect(q.guaranteedDays).toBe(10);
  });

  it("Signature", () => {
    const q = computeQuote({ ...base, packageId: "SIGNATURE" }, whole);
    expect(q.executionCost).toBe(135000);
    expect(q.designFee).toBe(9000);
    expect(q.pmFee).toBe(20250);
    expect(q.total).toBe(164250);
    expect(q.guaranteedDays).toBe(14);
  });

  it("Premium", () => {
    const q = computeQuote({ ...base, packageId: "PREMIUM" }, whole);
    expect(q.executionCost).toBe(225000);
    expect(q.designFee).toBe(9000);
    expect(q.pmFee).toBe(33750);
    expect(q.total).toBe(267750);
    expect(q.guaranteedDays).toBe(21);
  });
});

describe("project management tiers", () => {
  it("uses marginal bands by default", () => {
    expect(DEFAULT_PRICING_SETTINGS.pmMode).toBe("MARGINAL");
    const { fee } = computePmFee(300000, DEFAULT_PRICING_SETTINGS);
    expect(fee).toBe(45000);
    const above = computePmFee(300001, DEFAULT_PRICING_SETTINGS).fee;
    expect(above).toBe(45000);
  });

  it("avoids the whole-amount cliff between Rs 2,99,000 and Rs 3,00,000", () => {
    const whole = { ...DEFAULT_PRICING_SETTINGS, pmMode: "WHOLE" as const };
    const below = computePmFee(299000, whole).fee;
    const at = computePmFee(300000, whole).fee;
    expect(below).toBeGreaterThan(at);

    const marginalBelow = computePmFee(299000, DEFAULT_PRICING_SETTINGS).fee;
    const marginalAt = computePmFee(300000, DEFAULT_PRICING_SETTINGS).fee;
    expect(marginalAt).toBeGreaterThanOrEqual(marginalBelow);
  });

  it("applies the 10% rate above Rs 10 lakh marginally", () => {
    const fee = computePmFee(1000000, DEFAULT_PRICING_SETTINGS).fee;
    expect(fee).toBe(300000 * 0.15 + 700000 * 0.12);
  });
});

describe("quote outputs", () => {
  it("design-only bills the design fee only", () => {
    const q = computeQuote({ ...base, packageId: "DESIGN_ONLY" });
    expect(q.executionCost).toBe(0);
    expect(q.pmFee).toBe(0);
    expect(q.total).toBe(9000);
    expect(q.guaranteedDays).toBe(0);
  });

  it("adds add-ons", () => {
    const q = computeQuote({ ...base, packageId: "ESSENTIAL", addOnIds: ["false-ceiling", "curtains"] });
    expect(q.addOns).toBe(70000);
    expect(q.total).toBe(103875 + 70000);
  });

  it("returns a plus or minus 10 percent range", () => {
    const q = computeQuote({ ...base, packageId: "SIGNATURE" });
    expect(q.range.min).toBe(Math.round(q.total * 0.9));
    expect(q.range.max).toBe(Math.round(q.total * 1.1));
  });

  it("offers instalments only above Rs 1 lakh", () => {
    expect(computeQuote({ areaSqft: 80, rooms: 1, packageId: "DESIGN_ONLY", addOnIds: [] }).instalment).toBeNull();
    expect(computeQuote({ ...base, packageId: "ESSENTIAL" }).instalment).not.toBeNull();
  });

  it("uses itemised lines for staff quotes", () => {
    const q = computeQuote({
      areaSqft: 150,
      rooms: 1,
      packageId: "SIGNATURE",
      addOnIds: [],
      lineItems: [
        { description: "Sofa", qty: 1, unit: "pc", unitPrice: 90000 },
        { description: "Paint", qty: 4, unit: "gal", unitPrice: 5000 },
      ],
    });
    expect(q.executionCost).toBe(110000);
    expect(q.designFee).toBe(9000);
  });

  it("scales guaranteed days with area", () => {
    expect(guaranteedDays(150, 10)).toBe(10);
    expect(guaranteedDays(600, 10)).toBe(20);
    expect(guaranteedDays(2400, 21)).toBe(84);
  });

  it("keeps the 40/40/20 milestone split", () => {
    const q = computeQuote({ ...base, packageId: "ESSENTIAL" });
    expect(q.milestones.map((m) => m.percent)).toEqual([40, 40, 20]);
    expect(q.milestones.reduce((s, m) => s + m.amount, 0)).toBe(q.total);
  });

  it("computes supplier commission internally", () => {
    expect(supplierCommission(50000, 2, 0.08)).toBe(8000);
  });
});

describe("formatting", () => {
  it("uses Pakistani digit grouping", () => {
    expect(formatRs(103875)).toBe("Rs 1,03,875");
    expect(formatRs(1500000)).toBe("Rs 15,00,000");
    expect(formatRs(999)).toBe("Rs 999");
  });

  it("uses lakh in headlines", () => {
    expect(formatLakh(150000)).toBe("Rs 1.5 lakh");
    expect(formatLakh(103875)).toBe("Rs 1.04 lakh");
    expect(formatLakh(10000000)).toBe("Rs 1 crore");
  });
});
