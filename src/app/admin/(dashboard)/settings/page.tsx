import { requireOwner } from "@/lib/auth/session";
import { getPricingSettings, getSiteSettings } from "@/lib/settings";
import { savePricingSettings, saveSiteSettings } from "@/app/admin/actions";
import { formatRs } from "@/lib/pricing/format";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireOwner();
  const { ok, error } = await searchParams;
  const [settings, pricing] = await Promise.all([getSiteSettings(), getPricingSettings()]);
  const envReady = [
    { label: "WhatsApp Cloud API token", ready: Boolean(process.env.WHATSAPP_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN) },
    { label: "Resend email key", ready: Boolean(process.env.RESEND_API_KEY) },
    { label: "SMTP URL", ready: Boolean(process.env.SMTP_URL) },
    { label: "OpenAI key (AI renders)", ready: Boolean(process.env.OPENAI_API_KEY) },
    { label: "Stability key (AI renders)", ready: Boolean(process.env.STABILITY_API_KEY) },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Owner only</p>
        <h1 className="mt-1 font-display text-3xl">Settings</h1>
        <p className="text-sm text-muted">Contact details, guarantees, feature flags and pricing. Pricing changes create a new version.</p>
      </div>

      {ok ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{ok === "pricing" ? `Pricing v${pricing.version} is now live.` : "Site settings saved."}</p> : null}
      {error ? <p className="rounded-lg bg-pomegranate/10 px-3 py-2 text-xs font-semibold text-pomegranate">PM tiers must be valid JSON.</p> : null}

      <form action={saveSiteSettings} className="card space-y-4 p-5 md:p-6">
        <h2 className="font-display text-xl">Studio and contact</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field"><span>Phone</span><input name="phone" defaultValue={settings.contact.phone} /></label>
          <label className="field"><span>WhatsApp (digits)</span><input name="whatsapp" defaultValue={settings.contact.whatsapp} /></label>
          <label className="field"><span>Email</span><input type="email" name="email" defaultValue={settings.contact.email} /></label>
          <label className="field"><span>Hours</span><input name="hours" defaultValue={settings.contact.hours} /></label>
        </div>
        <label className="field"><span>Studio address</span><input name="address" defaultValue={settings.contact.address} /></label>
        <label className="field"><span>Map URL</span><input name="mapUrl" defaultValue={settings.contact.mapUrl} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field"><span>Instagram URL</span><input name="instagram" defaultValue={settings.social.instagram} /></label>
          <label className="field"><span>Facebook URL</span><input name="facebook" defaultValue={settings.social.facebook} /></label>
        </div>

        <h3 className="border-t border-line pt-4 font-display text-lg">Guarantee and payment</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="field"><span>Late day credit (Rs)</span><input type="number" name="guaranteePerDay" defaultValue={settings.guarantee.perDay} /></label>
          <label className="field"><span>Essential warranty (months)</span><input type="number" name="warrantyEssential" defaultValue={settings.guarantee.warrantyMonths.ESSENTIAL ?? 6} /></label>
          <label className="field"><span>Signature warranty (months)</span><input type="number" name="warrantySignature" defaultValue={settings.guarantee.warrantyMonths.SIGNATURE ?? 6} /></label>
          <label className="field"><span>Premium warranty (months)</span><input type="number" name="warrantyPremium" defaultValue={settings.guarantee.warrantyMonths.PREMIUM ?? 12} /></label>
          <label className="field"><span>Travel fee (Rs)</span><input type="number" name="travelFee" defaultValue={settings.travelFee} /></label>
          <label className="field"><span>Milestone split (%)</span><input name="milestoneSplit" defaultValue={settings.paymentTerms.milestoneSplit.join(", ")} /></label>
          <label className="field"><span>Instalments</span><input type="number" name="instalments" defaultValue={settings.paymentTerms.instalments} /></label>
          <label className="field"><span>Instalment minimum total</span><input type="number" name="instalmentMinTotal" defaultValue={settings.paymentTerms.instalmentMinTotal} /></label>
        </div>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2"><input type="checkbox" name="aiRender" defaultChecked={settings.flags.aiRender} className="size-4 accent-[var(--pomegranate)]" />AI photo-real renders</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" name="onlinePayments" defaultChecked={settings.flags.onlinePayments} className="size-4 accent-[var(--pomegranate)]" />Online payments</label>
        </div>

        <h3 className="border-t border-line pt-4 font-display text-lg">Integrations and analytics</h3>
        <p className="text-xs text-muted">Provider keys stay in environment variables. Enter only public IDs and sender details here.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field"><span>WhatsApp Cloud API number</span><input name="whatsappApiNumber" defaultValue={settings.integrations.whatsappApiNumber} placeholder="923001234567" /></label>
          <label className="field"><span>WhatsApp template name</span><input name="whatsappTemplate" defaultValue={settings.integrations.whatsappTemplate} /></label>
          <label className="field"><span>Email provider</span>
            <select name="emailProvider" defaultValue={settings.integrations.emailProvider}>
              <option value="log">Log only (development)</option>
              <option value="resend">Resend</option>
              <option value="smtp">SMTP</option>
            </select>
          </label>
          <label className="field"><span>Email from address</span><input type="email" name="emailFrom" defaultValue={settings.integrations.emailFrom} /></label>
          <label className="field"><span>GA4 measurement ID</span><input name="ga4Id" defaultValue={settings.integrations.ga4Id} placeholder="G-XXXXXXXXXX" /></label>
          <label className="field"><span>Meta Pixel ID</span><input name="metaPixelId" defaultValue={settings.integrations.metaPixelId} placeholder="1234567890" /></label>
          <label className="field"><span>AI render provider</span>
            <select name="aiRenderProvider" defaultValue={settings.integrations.aiRenderProvider}>
              <option value="none">Disabled</option>
              <option value="openai">OpenAI</option>
              <option value="stability">Stability AI</option>
            </select>
          </label>
        </div>
        <ul className="grid gap-1 text-xs sm:grid-cols-2">
          {envReady.map((item) => (
            <li key={item.label} className="flex items-center justify-between rounded-lg bg-bg px-3 py-2">
              <span>{item.label}</span>
              <span className={item.ready ? "font-semibold text-emerald-700" : "text-muted"}>{item.ready ? "Configured" : "Not set"}</span>
            </li>
          ))}
        </ul>
        <button className="btn btn-primary">Save site settings</button>
      </form>

      <form action={savePricingSettings} className="card space-y-4 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl">Pricing</h2>
          <p className="text-xs text-muted">Current live version: v{pricing.version}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="field"><span>Essential (Rs/sqft)</span><input type="number" name="rateEssential" defaultValue={pricing.rates.ESSENTIAL} /></label>
          <label className="field"><span>Signature (Rs/sqft)</span><input type="number" name="rateSignature" defaultValue={pricing.rates.SIGNATURE} /></label>
          <label className="field"><span>Premium (Rs/sqft)</span><input type="number" name="ratePremium" defaultValue={pricing.rates.PREMIUM} /></label>
          <label className="field"><span>Design fee per room</span><input type="number" name="designFeePerRoom" defaultValue={pricing.designFeePerRoom} /></label>
          <label className="field"><span>Design fee per sqft</span><input type="number" name="designFeePerSqft" defaultValue={pricing.designFeePerSqft} /></label>
          <label className="field"><span>Guarantee per day</span><input type="number" name="guaranteePerDay" defaultValue={pricing.guaranteePerDay} /></label>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
          <label className="field"><span>PM mode</span><select name="pmMode" defaultValue={pricing.pmMode}><option value="MARGINAL">Marginal</option><option value="WHOLE">Whole</option></select></label>
          <label className="field"><span>PM tiers (JSON)</span><textarea name="pmTiers" rows={4} defaultValue={JSON.stringify(pricing.pmTiers, null, 2)} className="font-mono text-xs" /></label>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Add-ons</legend>
          <div className="mt-2 space-y-2">
            {pricing.addOns.map((addOn) => (
              <div key={addOn.id} className="grid gap-2 rounded-xl border border-line p-2 sm:grid-cols-[1fr_1fr_110px]">
                <input name={`addon-${addOn.id}-labelEn`} defaultValue={addOn.labelEn} className="input h-8 text-xs" aria-label="English label" />
                <input name={`addon-${addOn.id}-labelUr`} dir="rtl" defaultValue={addOn.labelUr} className="input h-8 text-xs" aria-label="Urdu label" />
                <input type="number" name={`addon-${addOn.id}-price`} defaultValue={addOn.price} className="input h-8 text-xs" aria-label="Price" />
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-2 rounded-xl bg-bg p-2 sm:grid-cols-[1fr_1fr_1fr_110px]">
            <input name="newAddonId" placeholder="New add-on id" className="input h-8 text-xs" />
            <input name="newAddonLabelEn" placeholder="English label" className="input h-8 text-xs" />
            <input name="newAddonLabelUr" dir="rtl" placeholder="Urdu label" className="input h-8 text-xs" />
            <input type="number" name="newAddonPrice" placeholder="Price" className="input h-8 text-xs" />
          </div>
        </fieldset>

        <p className="text-[11px] text-muted">Existing quotes keep their snapshot. New quotes use the new version. Current total sample: {formatRs(pricing.rates.SIGNATURE)}/sqft.</p>
        <button className="btn btn-primary">Publish new pricing version</button>
      </form>
    </div>
  );
}
