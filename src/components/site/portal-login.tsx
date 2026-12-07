"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole, MessageCircle } from "lucide-react";

type Props = {
  title: string;
  body: string;
  sendCode: string;
  codeLabel: string;
  verify: string;
  codeSent: string;
  devCodeTemplate: string;
};

export function PortalLogin({ title, body, sendCode, codeLabel, verify, codeSent, devCodeTemplate }: Props) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [devCode, setDevCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "request_failed");
      setStep("code");
      setMessage(codeSent);
      if (data.devCode) setDevCode(String(data.devCode));
    } catch {
      setError("Could not send the code. Check the number and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "verify_failed");
      router.refresh();
    } catch {
      setError("That code did not work. Request a new one and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card p-6 sm:p-8">
        <span className="eyebrow">DécorHaus</span>
        <h1 className="mt-2 font-display text-3xl text-ink">{title}</h1>
        <p className="mt-2 text-sm text-muted">{body}</p>

        {step === "phone" ? (
          <form onSubmit={requestCode} className="mt-6 grid gap-4">
            <div className="field">
              <label htmlFor="portal-phone">Mobile number</label>
              <input
                id="portal-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                placeholder="0300 1234567"
                className="input"
                required
              />
            </div>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
              {sendCode}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="mt-6 grid gap-4">
            {message ? <p className="rounded-lg bg-card p-3 text-xs text-muted">{message}</p> : null}
            {devCode ? <p className="rounded-lg border border-dashed border-turquoise p-3 text-xs font-semibold text-cobalt">{devCodeTemplate.replace("{code}", devCode)}</p> : null}
            <div className="field">
              <label htmlFor="portal-code">{codeLabel}</label>
              <input
                id="portal-code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                className="input tracking-[0.4em]"
                required
              />
            </div>
            <button type="submit" disabled={busy || code.length !== 6} className="btn btn-primary">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}
              {verify}
            </button>
            <button type="button" onClick={() => setStep("phone")} className="text-xs font-semibold text-cobalt underline">
              Change number
            </button>
          </form>
        )}
        {error ? <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p> : null}
      </div>
    </div>
  );
}
