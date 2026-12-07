import { prisma } from "@/lib/db";

export const BOOKING_ROLES = ["OWNER", "DESIGNER", "PROJECT_MANAGER"] as const;
const ACTIVE_STATUSES = ["PENDING", "CONFIRMED", "RESCHEDULED"] as const;

export function isDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00+05:00`).getTime());
}

export function parseKarachiDate(value: string): Date {
  return new Date(`${value}T00:00:00+05:00`);
}

export function karachiDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function karachiWeekday(value: string): number {
  return new Date(`${value}T12:00:00+05:00`).getUTCDay();
}

export function karachiMinutesNow(): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

export function minutesToSlot(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function slotToMinutes(slot: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(slot);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function slotLabel(slot: string, locale: string): string {
  const minutes = slotToMinutes(slot);
  if (minutes === null) return slot;
  const date = new Date(Date.UTC(2026, 0, 1, Math.floor(minutes / 60), minutes % 60));
  return new Intl.DateTimeFormat(locale === "ur" ? "ur-PK" : "en-PK", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(date);
}

export function nextKarachiDates(count: number, locale: string) {
  const today = karachiDateString();
  const base = new Date(`${today}T12:00:00+05:00`);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(base.getTime() + index * 86400000);
    const value = karachiDateString(date);
    return {
      date: value,
      weekday: new Intl.DateTimeFormat(locale === "ur" ? "ur-PK" : "en-PK", {
        weekday: "short",
        timeZone: "Asia/Karachi",
      }).format(date),
      day: new Intl.DateTimeFormat("en-PK", { day: "numeric", timeZone: "Asia/Karachi" }).format(date),
      month: new Intl.DateTimeFormat(locale === "ur" ? "ur-PK" : "en-PK", {
        month: "short",
        timeZone: "Asia/Karachi",
      }).format(date),
    };
  });
}

type AvailabilityResult = {
  closed: boolean;
  slots: { time: string; available: boolean; remaining: number }[];
};

export async function getAvailability(dateValue: string): Promise<AvailabilityResult> {
  const date = parseKarachiDate(dateValue);
  const weekday = karachiWeekday(dateValue);
  const today = karachiDateString();
  const nowMinutes = today === dateValue ? karachiMinutesNow() + 60 : -1;

  const staff = await prisma.user.findMany({
    where: {
      role: { in: [...BOOKING_ROLES] },
      availability: { some: { weekday, active: true } },
    },
    select: {
      id: true,
      availability: { where: { weekday, active: true } },
      timeOff: { where: { date } },
      staffBookings: {
        where: { date, status: { in: [...ACTIVE_STATUSES] } },
        select: { slot: true },
      },
    },
  });

  const available = staff.filter((member) => member.timeOff.length === 0 && member.availability.length > 0);
  if (available.length === 0) return { closed: true, slots: [] };

  const counts = new Map<string, number>();
  for (const member of available) {
    const window = member.availability[0];
    if (!window) continue;
    const booked = new Set(member.staffBookings.map((booking) => booking.slot));
    for (let minute = window.startMinute; minute + window.slotMinutes <= window.endMinute; minute += window.slotMinutes) {
      if (minute <= nowMinutes) continue;
      const time = minutesToSlot(minute);
      if (!booked.has(time)) counts.set(time, (counts.get(time) ?? 0) + 1);
    }
  }

  return {
    closed: false,
    slots: [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([time, remaining]) => ({ time, remaining, available: remaining > 0 })),
  };
}

export async function findFreeStaff(dateValue: string, slot: string, excludeBookingId?: string): Promise<string | null> {
  const slotMinutes = slotToMinutes(slot);
  if (slotMinutes === null) return null;
  const date = parseKarachiDate(dateValue);
  const weekday = karachiWeekday(dateValue);

  const staff = await prisma.user.findMany({
    where: {
      role: { in: [...BOOKING_ROLES] },
      availability: { some: { weekday, active: true } },
    },
    select: {
      id: true,
      availability: { where: { weekday, active: true } },
      timeOff: { where: { date } },
      staffBookings: {
        where: { date, slot, status: { in: [...ACTIVE_STATUSES] }, ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}) },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  for (const member of staff) {
    const window = member.availability[0];
    if (!window || member.timeOff.length > 0 || member.staffBookings.length > 0) continue;
    const aligned = (slotMinutes - window.startMinute) % window.slotMinutes === 0;
    if (aligned && slotMinutes >= window.startMinute && slotMinutes + window.slotMinutes <= window.endMinute) {
      return member.id;
    }
  }
  return null;
}
