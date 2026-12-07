"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Loader2, XCircle } from "lucide-react";

type Slot = { time: string; available: boolean; remaining: number };

export function ManageBooking({ reference, phone, initialDate, initialSlot }: { reference: string; phone: string; initialDate: string; initialSlot: string }) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [slot, setSlot] = useState(initialSlot);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch(`/api/availability?date=${date}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (active) setSlots(data.slots ?? []);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [date]);

  async function submit(action: "reschedule" | "cancel") {
    setMessage("");
    setError("");
    const response = await fetch(`/api/bookings/${reference}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, action, date, slot }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error === "slot_taken" ? "That slot is already booked. Choose another." : "We could not update the booking. Check the details and try again.");
      return;
    }
    setMessage(action === "cancel" ? "Booking cancelled." : `Booking moved to ${date} at ${slot}.`);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <h2 className="font-display text-2xl">Manage this visit</h2>
      <p className="mt-1 text-sm text-muted">Reschedule to any free slot, or cancel. We send a WhatsApp confirmation after every change.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="field"><span>New date</span><input type="date" value={date} onChange={(event) => { setDate(event.target.value); setLoading(true); }} className="input" /></label>
        <label className="field"><span>New time</span>
          <select value={slot} onChange={(event) => setSlot(event.target.value)} className="input">
            {slots.filter((item) => item.available || item.time === initialSlot).map((item) => <option key={item.time} value={item.time}>{item.time}</option>)}
            {loading ? <option>Loading…</option> : null}
          </select>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => void submit("reschedule")} disabled={!date || !slot} className="btn btn-primary btn-sm">
          {loading ? <Loader2 className="size-4 animate-spin" /> : <CalendarDays className="size-4" />}
          Reschedule visit
        </button>
        <button type="button" onClick={() => void submit("cancel")} className="btn btn-ghost btn-sm"><XCircle className="size-4" />Cancel visit</button>
      </div>
      {message ? <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{message}</p> : null}
      {error ? <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
