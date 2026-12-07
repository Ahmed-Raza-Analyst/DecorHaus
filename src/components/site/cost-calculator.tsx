"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { computeQuote, formatRs, type PackageId, type PricingSettings } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type PackageOption = { id: PackageId; name: string; rate: number };

export function CostCalculator({
  settings,
  packages,
  locale,
  compact = false,
  initialArea = 150,
  initialRooms = 1,
  initialPackage = "SIGNATURE",
}: {
  settings: PricingSettings;
  packages: PackageOption[];
  locale: string;
  compact?: boolean;
  initialArea?: number;
  initialRooms?: number;
  initialPackage?: PackageId;
}) {
  const t = useTranslations("pricing");
  const tp = useTranslations("packages");
  const [area, setArea] = useState(initialArea);
  const [rooms, setRooms] = useState(initialRooms);
  const [packageId, setPackageId] = useState<PackageId>(initialPackage);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);

  const quote = useMemo(
    () => computeQuote({ areaSqft: area, rooms, packageId, addOnIds }, settings),
    [area, rooms, packageId, addOnIds, settings],
  );

  const bookingHref = `/contact?package=${packageId}&area=${area}&rooms=${rooms}&estimate=${quote.total}${
    addOnIds.length ? `&addons=${addOnIds.join(",")}` : ""
  }`;

  const barTotal = Math.max(1, quote.executionCost + quote.designFee + quote.pmFee + quote.addOns);
  const segments = [
    { label: t("execution"), value: quote.executionCost, colour: "var(--cobalt)" },
    { label: t("designFee"), value: quote.designFee, colour: "var(--turquoise)" },
    { label: t("pmFee"), value: quote.pmFee, colour: "var(--cobalt-deep)" },
    { label: t("addOns"), value: quote.addOns, colour: "var(--pomegranate)" },
  ].filter((segment) => segment.value > 0);

  return (
    <div className={cn("card overflow-hidden", compact ? "p-5" : "p-5 md:p-7")}>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="calc-area" className="text-sm font-semibold">
                {t("areaLabel")}
              </label>
              <output htmlFor="calc-area" className="font-display text-lg text-cobalt">
                {area} <span className="text-xs font-sans text-muted">{t("areaLabel").includes("مربع") ? "مربع فٹ" : "sq ft"}</span>
              </output>
            </div>
            <input
              id="calc-area"
              type="range"
              min={80}
              max={2500}
              step={10}
              value={area}
              onChange={(event) => setArea(Number(event.target.value))}
              className="mt-2 w-full accent-[var(--cobalt)]"
            />
            <div className="flex justify-between text-[11px] text-muted">
              <span>80</span>
              <span>2,500</span>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="calc-rooms" className="text-sm font-semibold">
                {t("roomsLabel")}
              </label>
              <output htmlFor="calc-rooms" className="font-display text-lg text-cobalt">
                {rooms}
              </output>
            </div>
            <input
              id="calc-rooms"
              type="range"
              min={1}
              max={8}
              step={1}
              value={rooms}
              onChange={(event) => setRooms(Number(event.target.value))}
              className="mt-2 w-full accent-[var(--cobalt)]"
            />
          </div>

          <fieldset>
            <legend className="text-sm font-semibold">{t("packageLabel")}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {packages.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setPackageId(pkg.id)}
                  aria-pressed={packageId === pkg.id}
                  className={cn(
                    "min-h-[44px] rounded-xl border px-3 py-2 text-start text-sm font-semibold transition-colors",
                    packageId === pkg.id
                      ? "border-cobalt bg-cobalt text-white"
                      : "border-line bg-bg text-ink hover:border-cobalt",
                  )}
                >
                  {pkg.name}
                  <span className={cn("block text-[11px] font-normal", packageId === pkg.id ? "text-white/75" : "text-muted")}>
                    {pkg.rate ? `${formatRs(pkg.rate)} ${tp("perSqft")}` : tp("designOnly")}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold">{t("addOnsLabel")}</legend>
            <div className="mt-2 grid gap-1.5">
              {settings.addOns.map((addOn) => {
                const checked = addOnIds.includes(addOn.id);
                return (
                  <label
                    key={addOn.id}
                    className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1 text-sm hover:bg-bg/60"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setAddOnIds((current) =>
                            current.includes(addOn.id) ? current.filter((id) => id !== addOn.id) : [...current, addOn.id],
                          )
                        }
                        className="size-4 accent-[var(--pomegranate)]"
                      />
                      {locale === "ur" ? addOn.labelUr : addOn.labelEn}
                    </span>
                    <span className="tabular text-xs text-muted">{formatRs(addOn.price)}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="rounded-2xl bg-bg p-4 md:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{t("breakdown")}</p>
          <p className="mt-1 font-display text-[2.4rem] leading-none text-ink tabular">{formatRs(quote.total)}</p>
          <p className="mt-2 text-xs text-muted">
            {t("rangeNote")}: {formatRs(quote.range.min)} – {formatRs(quote.range.max)}
          </p>

          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-line" role="img" aria-label={t("breakdown")}>
            {segments.map((segment) => (
              <span
                key={segment.label}
                style={{ width: `${(segment.value / barTotal) * 100}%`, backgroundColor: segment.colour }}
                title={`${segment.label}: ${formatRs(segment.value)}`}
              />
            ))}
          </div>

          <dl className="mt-4 space-y-2 text-sm">
            {segments.map((segment) => (
              <div key={segment.label} className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: segment.colour }} aria-hidden="true" />
                  {segment.label}
                </dt>
                <dd className="tabular font-medium">{formatRs(segment.value)}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-sm">
            <div>
              <dt className="text-xs text-muted">{t("guaranteedDays")}</dt>
              <dd className="font-display text-xl">{quote.guaranteedDays || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("costPerSqft")}</dt>
              <dd className="font-display text-xl">{formatRs(quote.costPerSqft)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted">{t("monthly")}</dt>
              <dd className="font-semibold">
                {quote.instalment ? `${formatRs(quote.instalment)} × 3` : t("instalmentNote")}
              </dd>
            </div>
          </div>

          <Link href={bookingHref} className="btn btn-cta mt-5 w-full">
            {t("bookWithEstimate")}
          </Link>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">{t("estimateNote")}</p>
        </div>
      </div>
    </div>
  );
}
