import Link from "next/link";
import { prisma } from "@/lib/db";
import { getPricingSettings } from "@/lib/settings";
import { formatRs } from "@/lib/pricing/format";
import { createQuote } from "@/app/admin/actions";

export default async function NewQuotePage({ searchParams }: { searchParams: Promise<{ leadId?: string; error?: string }> }) {
  const { leadId, error } = await searchParams;
  const [leads, settings] = await Promise.all([
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    getPricingSettings(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link href="/admin/quotes" className="text-xs font-semibold text-muted hover:text-cobalt">← All quotes</Link>
        <h1 className="mt-2 font-display text-3xl">Build a quote</h1>
        <p className="text-sm text-muted">Uses pricing settings v{settings.version}. You can adjust the rates in Settings.</p>
      </div>
      {error ? <p className="rounded-lg bg-pomegranate/10 px-3 py-2 text-xs font-semibold text-pomegranate">Check the area, rooms and package values.</p> : null}

      <form action={createQuote} className="card space-y-5 p-5 md:p-6">
        <label className="field">
          <span>Lead</span>
          <select name="leadId" defaultValue={leadId ?? ""}>
            <option value="">No lead (internal quote)</option>
            {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name} · {lead.area} · {lead.ref}</option>)}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">
            <span>Area (sqft)</span>
            <input type="number" name="areaSqft" min={50} max={5000} defaultValue={150} required />
          </label>
          <label className="field">
            <span>Rooms</span>
            <input type="number" name="rooms" min={1} max={12} defaultValue={1} required />
          </label>
        </div>

        <label className="field">
          <span>Package</span>
          <select name="packageId" defaultValue="SIGNATURE">
            <option value="ESSENTIAL">Essential — {formatRs(settings.rates.ESSENTIAL)}/sqft</option>
            <option value="SIGNATURE">Signature — {formatRs(settings.rates.SIGNATURE)}/sqft</option>
            <option value="PREMIUM">Premium — {formatRs(settings.rates.PREMIUM)}/sqft</option>
            <option value="DESIGN_ONLY">Design only — fee based</option>
          </select>
        </label>

        <fieldset>
          <legend className="text-sm font-semibold">Add-ons</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {settings.addOns.map((addOn) => (
              <label key={addOn.id} className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 text-sm">
                <span className="inline-flex items-center gap-2">
                  <input type="checkbox" name="addOnIds" value={addOn.id} className="size-4 accent-[var(--pomegranate)]" />
                  {addOn.labelEn}
                </span>
                <span className="text-xs font-semibold text-muted">{formatRs(addOn.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span>Notes for the client</span>
          <textarea name="notes" rows={3} placeholder="Scope assumptions, exclusions, validity…" />
        </label>

        <button className="btn btn-primary w-full">Create draft quote</button>
      </form>
    </div>
  );
}
