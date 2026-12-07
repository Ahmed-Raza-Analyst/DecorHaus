import { Link } from "@/i18n/navigation";
import { formatRs, type PriceBreakdown } from "@/lib/pricing";
import { cn, pick } from "@/lib/utils";
import { Check, Sparkles } from "lucide-react";

export type PackageLike = {
  slug: string;
  nameEn: string;
  nameUr: string;
  descriptionEn: string;
  descriptionUr: string;
  ratePerSqft: number;
  baseDays: number;
  inclusionsEn: unknown;
  inclusionsUr: unknown;
  popular: boolean;
};

export function PackageCard({
  pkg,
  quote,
  locale,
  compact = false,
}: {
  pkg: PackageLike;
  quote: PriceBreakdown;
  locale: string;
  compact?: boolean;
}) {
  const inclusions = (locale === "ur" ? pkg.inclusionsUr : pkg.inclusionsEn) as string[];
  const name = pick(locale, pkg.nameEn, pkg.nameUr);

  return (
    <article
      className={cn(
        "relative flex flex-col rounded-[20px] border bg-card p-5",
        pkg.popular ? "border-cobalt shadow-[0_20px_60px_-40px_var(--cobalt)]" : "border-line",
      )}
    >
      {pkg.popular ? (
        <span className="absolute -top-3 start-5 inline-flex items-center gap-1 rounded-full bg-cobalt px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          <Sparkles className="size-3" aria-hidden="true" />
          {locale === "ur" ? "مقبول" : "Most popular"}
        </span>
      ) : null}

      <h3 className="font-display text-2xl text-ink">{name}</h3>
      <p className="mt-1 text-sm text-muted">{pick(locale, pkg.descriptionEn, pkg.descriptionUr)}</p>

      <div className="mt-4">
        <p className="font-display text-[2.1rem] leading-none text-ink tabular">{formatRs(quote.total)}</p>
        <p className="mt-1 text-xs text-muted">
          {locale === "ur" ? "150 مربع فٹ کمرے کے لیے" : "for a 150 sq ft room"} ·{" "}
          {pkg.ratePerSqft ? `${formatRs(pkg.ratePerSqft)} ${locale === "ur" ? "فی مربع فٹ" : "per sq ft"}` : locale === "ur" ? "صرف ڈیزائن" : "design only"}
        </p>
      </div>

      <ul className={cn("mt-4 space-y-1.5 text-sm", compact && "space-y-1")}>
        {inclusions.slice(0, compact ? 4 : 8).map((item) => (
          <li key={item} className="flex items-start gap-2 text-muted">
            <Check className="mt-1 size-3.5 shrink-0 text-turquoise" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
        <span>
          {locale === "ur" ? "ضمانت شدہ دن" : "Guaranteed days"}: <strong className="text-ink">{quote.guaranteedDays || "—"}</strong>
        </span>
        <span>
          {locale === "ur" ? "فی مربع فٹ" : "All-in / sq ft"}: <strong className="text-ink">{formatRs(quote.costPerSqft)}</strong>
        </span>
      </div>

      <Link href={`/contact?package=${pkg.slug}`} className={cn("btn mt-4 w-full", pkg.popular ? "btn-cta" : "btn-primary")}>
        {locale === "ur" ? "اس پیکج سے شروع کریں" : "Start with this package"}
      </Link>
    </article>
  );
}
