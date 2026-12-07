import { prisma } from "@/lib/db";
import { minutesToSlot } from "@/lib/booking/availability";
import { addTimeOff, removeTimeOff, saveAvailability } from "@/app/admin/actions";
import { formatKarachiDate } from "@/lib/utils";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function AdminAvailabilityPage() {
  const staff = await prisma.user.findMany({
    where: { role: { in: ["OWNER", "DESIGNER", "PROJECT_MANAGER"] } },
    include: {
      availability: true,
      timeOff: { where: { date: { gte: new Date() } }, orderBy: { date: "asc" } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Capacity</p>
        <h1 className="mt-1 font-display text-3xl">Staff availability</h1>
        <p className="text-sm text-muted">These windows decide which slots clients see on the booking form. Time off removes a whole day.</p>
      </div>

      <div className="space-y-4">
        {staff.map((member) => {
          const byWeekday = new Map(member.availability.map((row) => [row.weekday, row]));
          return (
            <section key={member.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl">{member.name}</h2>
                  <p className="text-[11px] uppercase tracking-wider text-muted">{member.role.replace("_", " ")} · {member.email}</p>
                </div>
                <p className="text-xs text-muted">{member.availability.filter((row) => row.active).length} active days</p>
              </div>

              <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {WEEKDAYS.map((label, weekday) => {
                  const row = byWeekday.get(weekday);
                  return (
                    <form key={weekday} action={saveAvailability} className="rounded-xl border border-line p-3">
                      <input type="hidden" name="staffId" value={member.id} />
                      <input type="hidden" name="weekday" value={weekday} />
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold">{label}</p>
                        <label className="inline-flex items-center gap-1 text-[10px] text-muted">
                          <input type="checkbox" name="active" defaultChecked={row?.active ?? false} className="size-3.5 accent-[var(--pomegranate)]" />
                          Open
                        </label>
                      </div>
                      <div className="mt-2 flex items-center gap-1">
                        <input type="time" name="start" defaultValue={minutesToSlot(row?.startMinute ?? 660)} className="input !h-8 !w-[100px] px-1 text-xs" />
                        <span className="text-[10px] text-muted">to</span>
                        <input type="time" name="end" defaultValue={minutesToSlot(row?.endMinute ?? 1200)} className="input !h-8 !w-[100px] px-1 text-xs" />
                        <select name="slotMinutes" defaultValue={String(row?.slotMinutes ?? 60)} className="input !h-8 !w-[72px] px-1 text-[10px]">
                          {[30, 45, 60, 90].map((value) => <option key={value} value={value}>{value}m</option>)}
                        </select>
                        <button className="btn btn-ghost !min-h-8 !px-2 text-[10px]">Save</button>
                      </div>
                    </form>
                  );
                })}
              </div>

              <div className="mt-4 border-t border-line pt-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Time off</h3>
                  <form action={addTimeOff} className="flex flex-wrap items-center gap-1">
                    <input type="hidden" name="staffId" value={member.id} />
                    <input type="date" name="date" required className="input !h-8 !w-32 text-xs" />
                    <input name="reason" placeholder="Reason" className="input !h-8 !w-36 text-xs" />
                    <button className="btn btn-ghost btn-sm !min-h-8 text-[10px]">Add</button>
                  </form>
                </div>
                {member.timeOff.length === 0 ? <p className="mt-2 text-xs text-muted">No upcoming time off.</p> : (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {member.timeOff.map((entry) => (
                      <li key={entry.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-bg px-3 py-1 text-[11px]">
                        {formatKarachiDate(entry.date, "en", { day: "numeric", month: "short" })}{entry.reason ? ` · ${entry.reason}` : ""}
                        <form action={removeTimeOff}>
                          <input type="hidden" name="id" value={entry.id} />
                          <button className="text-pomegranate" aria-label="Remove time off">×</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
