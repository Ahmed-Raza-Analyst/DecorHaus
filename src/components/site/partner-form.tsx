"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2 } from "lucide-react";

export function PartnerForm() {
  const t = useTranslations("partners");
  const tc = useTranslations("common");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    setStatus(response.ok ? "success" : "error");
    if (response.ok) event.currentTarget.reset();
  }

  if (status === "success") {
    return (
      <div className="rounded-2xl border border-turquoise/40 bg-turquoise/10 p-6 text-center">
        <CheckCircle2 className="mx-auto size-8 text-turquoise" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-ink">{t("success")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="partner-type">{t("type")}</label>
          <select id="partner-type" name="type" required defaultValue="SUPPLIER">
            <option value="SUPPLIER">{t("typeSupplier")}</option>
            <option value="TRADE">{t("typeTrade")}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="partner-category">{t("category")}</label>
          <input id="partner-category" name="category" required placeholder={t("categoryPlaceholder")} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="partner-name">{tc("name")}</label>
          <input id="partner-name" name="name" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="partner-phone">{tc("phone")}</label>
          <input id="partner-phone" name="phone" required inputMode="tel" pattern="[0-9+\-\s]{10,16}" autoComplete="tel" placeholder="0300 1234567" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="partner-email">{t("email")} <span className="font-normal text-muted">({tc("optional")})</span></label>
          <input id="partner-email" name="email" type="email" autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="partner-area">{tc("area")} <span className="font-normal text-muted">({tc("optional")})</span></label>
          <input id="partner-area" name="area" placeholder="SITE, Tariq Road…" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="partner-message">{t("message")}</label>
        <textarea id="partner-message" name="message" rows={4} />
      </div>
      {status === "error" ? <p className="text-sm text-pomegranate" role="alert">{tc("error")}</p> : null}
      <button type="submit" className="btn btn-cta w-full" disabled={status === "sending"}>
        {status === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {status === "sending" ? tc("sending") : tc("submit")}
      </button>
    </form>
  );
}
