import { NextResponse } from "next/server";
import { getAvailability, isDateString, karachiDateString } from "@/lib/booking/availability";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const ip = clientIp(request);
  if (!rateLimit(`availability:${ip}`, 60, 60_000).allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!isDateString(date)) {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }

  const today = karachiDateString();
  const max = new Date(`${today}T12:00:00+05:00`).getTime() + 90 * 86400000;
  if (new Date(`${date}T12:00:00+05:00`).getTime() < new Date(`${today}T12:00:00+05:00`).getTime() || new Date(`${date}T12:00:00+05:00`).getTime() > max) {
    return NextResponse.json({ error: "out_of_range" }, { status: 400 });
  }

  const result = await getAvailability(date);
  return NextResponse.json({ date, ...result }, { headers: { "Cache-Control": "no-store" } });
}
