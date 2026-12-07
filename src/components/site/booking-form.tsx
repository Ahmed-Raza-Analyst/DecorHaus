"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { minutesToSlot, slotLabel, slotToMinutes } from "@/lib/booking/availability";
import { cn } from "@/lib/utils";
import { CalendarCheck, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Download, Loader2, MessageCircle, Pencil } from "lucide-react";

type Day = { date: string; weekday: string; day: string; month: string };
type Option = { value: string; label: string };

type BookingResult = { reference: string; date: string; slot: string; area: string };

export function BookingForm({
  days,
  areas,
  services,
  packages,
  initialArea,
  design,
  locale,
  whatsapp,
}: {
  days: Day[];
  areas: Option[];
  services: Option[];
  packages: Option[];
  initialArea?: string;
  design?: { token: string; name: string };
  locale: string;
  whatsapp: string;
}) {
  const t = useTranslations("contact");
  const tb = useTranslations("booking");
  const tc = useTranslations("common");

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    area: initialArea ?? "",
    service: "",
    propertyType: "Flat",
    budgetBand: "",
    packageSlug: "",
    visitType: "HOME" as "HOME" | "VIDEO" | "STUDIO",
    notes: "",
    consent: false,
    website: "",
  });
  const [date, setDate] = useState(days[0]?.date ?? "");
  const [slot, setSlot] = useState("");
  const [slots, setSlots] = useState<{ time: string; available: boolean; remaining: number }[]>([]);
  const [closed, setClosed] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BookingResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/availability?date=${date}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data: { closed: boolean; slots: { time: string; available: boolean; remaining: number }[] }) => {
        setClosed(Boolean(data.closed));
        setSlots(Array.isArray(data.slots) ? data.slots : []);
      })
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) setSlots([]);
      })
      .finally(() => setLoadingSlots(false));
    return () => controller.abort();
  }, [date, refresh]);

  function selectDate(value: string) {
    setDate(value);
    setSlot("");
    setLoadingSlots(true);
    setError(null);
  }

  const groups = useMemo(() => {
    const buckets: Record<string, typeof slots> = { morning: [], afternoon: [], evening: [] };
    for (const item of slots) {
      const hour = Number(item.time.slice(0, 2));
      if (hour < 12) buckets.morning.push(item);
      else if (hour < 17) buckets.afternoon.push(item);
      else buckets.evening.push(item);
    }
    return buckets;
  }, [slots]);

  const stepValid = step === 0 ? Boolean(form.area && form.service) : step === 1 ? Boolean(slot) : Boolean(form.name.trim().length >= 2 && /^[0-9+\-\s]{10,16}$/.test(form.phone) && form.consent);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function longDate(value: string) {
    return new Date(`${value}T12:00:00+05:00`).toLocaleDateString(locale === "ur" ? "ur-PK" : "en-PK", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Asia/Karachi",
    });
  }

  async function submit() {
    if (!stepValid) return;
    setStatus("submitting");
    setError(null);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, date, slot, designToken: design?.token, consent: true }),
      });
      const data = (await response.json()) as BookingResult & { error?: string };
      if (response.status === 409) {
        setError(t("slotTaken"));
        setStatus("idle");
        setStep(1);
        setLoadingSlots(true);
        setRefresh((value) => value + 1);
        return;
      }
      if (!response.ok) throw new Error(data.error ?? "failed");
      setResult(data);
      setStatus("success");
    } catch {
      setError(tc("error"));
      setStatus("idle");
    }
  }

  function downloadIcs() {
    if (!result) return;
    const startMinutes = slotToMinutes(result.slot) ?? 660;
    const start = `${result.date.replace(/-/g, "")}T${result.slot.replace(":", "")}00`;
    const end = `${result.date.replace(/-/g, "")}T${minutesToSlot(startMinutes + 60).replace(":", "")}00`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//DecorHaus//Site visit//EN",
      "BEGIN:VEVENT",
      `UID:${result.reference}@decorhaus.pk`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
      `DTSTART;TZID=Asia/Karachi:${start}`,
      `DTEND;TZID=Asia/Karachi:${end}`,
      "SUMMARY:DécorHaus free site visit",
      `LOCATION:${result.area}, Karachi`,
      `DESCRIPTION:Reference ${result.reference}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `decorhaus-${result.reference}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (status === "success" && result) {
    const message = `${t("confirmedTitle")} — ${result.reference}. ${longDate(result.date)} ${slotLabel(result.slot, locale)}.`;
    return (
      <div className="card p-6 md:p-8">
        <CheckCircle2 className="size-10 text-turquoise" aria-hidden="true" />
        <h2 className="mt-3 display-md">{t("confirmedTitle")}</h2>
        <p className="mt-2 text-sm text-muted">{t("confirmedBody", { ref: result.reference, date: longDate(result.date), slot: slotLabel(result.slot, locale) })}</p>
        <dl className="mt-5 grid gap-2 rounded-xl bg-bg p-4 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-muted">{tb("reference")}</dt><dd className="font-semibold">{result.reference}</dd></div>
          <div><dt className="text-xs text-muted">{t("preferredDate")}</dt><dd className="font-semibold">{longDate(result.date)}</dd></div>
          <div><dt className="text-xs text-muted">{t("timeSlot")}</dt><dd className="font-semibold">{slotLabel(result.slot, locale)}</dd></div>
          <div><dt className="text-xs text-muted">{tc("area")}</dt><dd className="font-semibold">{result.area}</dd></div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={downloadIcs} className="btn btn-ghost btn-sm">
            <Download className="size-4" aria-hidden="true" />
            {t("downloadIcs")}
          </button>
          <a href={`${locale === "ur" ? "/ur" : ""}/booking/${result.reference}?phone=${encodeURIComponent(form.phone)}`} className="btn btn-ghost btn-sm">
            <CalendarDays className="size-4" aria-hidden="true" />
            {locale === "ur" ? "وزٹ میں تبدیلی" : "Manage or reschedule"}
          </a>
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-cta btn-sm"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            {t("whatsappConfirm")}
          </a>
        </div>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setResult(null);
            setStep(0);
            setSlot("");
            setForm((current) => ({ ...current, name: "", phone: "", email: "", notes: "", consent: false }));
          }}
          className="mt-4 text-xs font-semibold text-cobalt underline"
        >
          {t("requestAnother")}
        </button>
      </div>
    );
  }

  return (
    <form
      className="card p-5 md:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (step < 2) {
          if (stepValid) setStep(step + 1);
          return;
        }
        void submit();
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{t("stepOf", { current: step + 1, total: 3 })}</p>
        <div className="flex gap-1" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span key={index} className={cn("h-1.5 w-8 rounded-full", index <= step ? "bg-cobalt" : "bg-line")} />
          ))}
        </div>
      </div>
      <h2 className="mt-2 font-display text-2xl">
        {step === 0 ? t("visitDetails") : step === 1 ? t("stepWhen") : t("yourDetails")}
      </h2>

      {design ? (
        <a href={`${locale === "ur" ? "/ur" : ""}/design/s/${design.token}`} className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-turquoise/40 bg-turquoise/10 px-3 py-2 text-xs">
          <span className="font-semibold text-ink">{t("designAttached")}</span>
          <span className="text-cobalt underline">{design.name} · {t("viewDesign")}</span>
        </a>
      ) : null}

      {step === 0 ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="field">
            <span>{tc("area")} *</span>
            <select value={form.area} onChange={(event) => update("area", event.target.value)} required>
              <option value="">{t("select")}</option>
              {areas.map((area) => <option key={area.value} value={area.value}>{area.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t("service")} *</span>
            <select value={form.service} onChange={(event) => update("service", event.target.value)} required>
              <option value="">{t("select")}</option>
              {services.map((service) => <option key={service.value} value={service.value}>{service.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t("propertyType")}</span>
            <select value={form.propertyType} onChange={(event) => update("propertyType", event.target.value)}>
              {[
                ["Flat", t("propertyFlat")],
                ["House", t("propertyHouse")],
                ["Cafe", t("propertyCafe")],
                ["Salon", t("propertySalon")],
                ["Clinic", t("propertyClinic")],
                ["Office", t("propertyOffice")],
                ["Shop", t("propertyShop")],
              ].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t("budget")}</span>
            <select value={form.budgetBand} onChange={(event) => update("budgetBand", event.target.value)}>
              <option value="">{t("select")}</option>
              {[t("budget1"), t("budget2"), t("budget3"), t("budget4"), t("budget5")].map((label) => <option key={label} value={label}>{label}</option>)}
            </select>
          </label>
          <label className="field sm:col-span-2">
            <span>{t("package")} <span className="font-normal text-muted">({tc("optional")})</span></span>
            <select value={form.packageSlug} onChange={(event) => update("packageSlug", event.target.value)}>
              <option value="">{t("select")}</option>
              {packages.map((pkg) => <option key={pkg.value} value={pkg.value}>{pkg.label}</option>)}
            </select>
          </label>
          <div className="sm:col-span-2">
            <p className="text-sm font-semibold">{t("visitType")}</p>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {([["HOME", t("visitHome")], ["VIDEO", t("visitVideo")], ["STUDIO", t("visitStudio")]] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => update("visitType", value)}
                  className={cn("min-h-[42px] rounded-lg border px-2 text-xs font-semibold", form.visitType === value ? "border-cobalt bg-cobalt text-white" : "border-line hover:border-cobalt")}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="mt-4">
          <p className="text-sm font-semibold">{t("chooseDate")}</p>
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-2">
            {days.map((day) => (
              <button
                key={day.date}
                type="button"
                onClick={() => selectDate(day.date)}
                aria-pressed={date === day.date}
                className={cn(
                  "min-w-[62px] rounded-xl border px-2 py-2 text-center",
                  date === day.date ? "border-cobalt bg-cobalt text-white" : "border-line bg-bg hover:border-cobalt",
                )}
              >
                <span className="block text-[10px] uppercase opacity-75">{day.weekday}</span>
                <span className="block font-display text-xl leading-tight">{day.day}</span>
                <span className="block text-[10px] opacity-75">{day.month}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm font-semibold">{t("chooseSlot")}</p>
            <p className="inline-flex items-center gap-1 text-[11px] text-muted"><Clock className="size-3" aria-hidden="true" />{t("calendarHint")}</p>
          </div>

          {loadingSlots ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Loader2 className="size-4 animate-spin" />{t("loadingSlots")}</p>
          ) : closed ? (
            <p className="mt-3 rounded-xl border border-line bg-bg p-4 text-sm text-muted">{t("closedDay")}</p>
          ) : slots.length === 0 ? (
            <p className="mt-3 rounded-xl border border-line bg-bg p-4 text-sm text-muted">{t("noSlots")}</p>
          ) : (
            <div className="mt-3 space-y-3">
              {(["morning", "afternoon", "evening"] as const).map((key) =>
                groups[key].length ? (
                  <div key={key}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{t(key)}</p>
                    <div className="mt-1 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                      {groups[key].map((item) => (
                        <button
                          key={item.time}
                          type="button"
                          disabled={!item.available}
                          onClick={() => setSlot(item.time)}
                          aria-pressed={slot === item.time}
                          className={cn(
                            "min-h-[40px] rounded-lg border text-xs font-semibold",
                            slot === item.time
                              ? "border-cobalt bg-cobalt text-white"
                              : item.available
                                ? "border-line bg-bg hover:border-cobalt"
                                : "cursor-not-allowed border-line bg-card text-muted line-through opacity-60",
                          )}
                        >
                          {slotLabel(item.time, locale)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null,
              )}
            </div>
          )}
          {slots.length === 0 && !loadingSlots ? (
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm mt-3">
              <MessageCircle className="size-4" aria-hidden="true" />
              {tc("whatsapp")}
            </a>
          ) : null}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-bg p-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5 text-cobalt" aria-hidden="true" />{longDate(date)}</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-3.5 text-cobalt" aria-hidden="true" />{slotLabel(slot, locale)}</span>
              <span>{form.area} · {form.service}</span>
            </div>
            <div className="mt-1 flex gap-3">
              <button type="button" onClick={() => setStep(0)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-cobalt"><Pencil className="size-3" />{t("visitDetails")}</button>
              <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-cobalt"><Pencil className="size-3" />{t("stepWhen")}</button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field">
              <span>{tc("name")} *</span>
              <input value={form.name} onChange={(event) => update("name", event.target.value)} required autoComplete="name" />
            </label>
            <label className="field">
              <span>{tc("phone")} *</span>
              <input value={form.phone} onChange={(event) => update("phone", event.target.value)} required inputMode="tel" autoComplete="tel" placeholder="0300 1234567" pattern="[0-9+\-\s]{10,16}" />
            </label>
          </div>
          <label className="field">
            <span>{tc("email")} <span className="font-normal text-muted">({tc("optional")})</span></span>
            <input type="email" value={form.email} onChange={(event) => update("email", event.target.value)} autoComplete="email" />
          </label>
          <label className="field">
            <span>{tc("notes")} <span className="font-normal text-muted">({tc("optional")})</span></span>
            <textarea value={form.notes} onChange={(event) => update("notes", event.target.value)} rows={4} maxLength={1200} placeholder={t("notesPlaceholder")} />
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-xs text-muted">
            <input type="checkbox" checked={form.consent} onChange={(event) => update("consent", event.target.checked)} required className="mt-0.5 size-4 accent-[var(--pomegranate)]" />
            {t("consent")}
          </label>
          <div className="hidden" aria-hidden="true">
            <label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => update("website", event.target.value)} /></label>
          </div>
        </div>
      ) : null}

      {error ? <p className="mt-3 rounded-lg bg-pomegranate/10 px-3 py-2 text-xs font-semibold text-pomegranate" role="alert">{error}</p> : null}
      {!stepValid ? <p className="mt-3 text-[11px] text-muted">{t("requiredHint")}</p> : null}

      <div className="mt-5 flex items-center justify-between gap-2">
        <button type="button" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className={cn("btn btn-ghost btn-sm", step === 0 && "invisible")}>
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          {t("backStep")}
        </button>
        {step < 2 ? (
          <button type="submit" disabled={!stepValid} className="btn btn-primary btn-sm">
            {t("nextStep")}
            <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        ) : (
          <button type="submit" disabled={!stepValid || status === "submitting"} className="btn btn-cta btn-sm">
            {status === "submitting" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CalendarCheck className="size-4" aria-hidden="true" />}
            {status === "submitting" ? tc("sending") : t("confirmVisit")}
          </button>
        )}
      </div>
    </form>
  );
}
