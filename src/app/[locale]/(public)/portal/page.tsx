import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CalendarDays, CheckCircle2, Clock, FileText, Home, LogOut, Palette, Receipt, ShieldCheck, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";
import { PortalLogin } from "@/components/site/portal-login";
import {
  acceptQuote,
  approveDesign,
  decideChangeOrder,
  declineQuote,
  leaveReview,
  requestDesignChange,
  requestTouchup,
  signOut,
  submitReceipt,
  updateProfile,
} from "./actions";

export const dynamic = "force-dynamic";

const ACTIVE_BOOKING = ["PENDING", "CONFIRMED", "RESCHEDULED"] as const;

export default async function PortalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations("portal");
  const session = await getSession();

  if (!session) {
    return (
      <section className="section">
        <div className="wrap">
          <PortalLogin
            title={t("loginTitle")}
            body={t("loginBody")}
            sendCode={t("sendCode")}
            codeLabel={t("code")}
            verify={t("verify")}
            codeSent={t("codeSent")}
            devCodeTemplate={t.raw("devCode")}
          />
        </div>
      </section>
    );
  }

  if (session.role !== "CUSTOMER") {
    return (
      <section className="section">
        <div className="wrap max-w-xl text-center">
          <h1 className="font-display text-3xl text-ink">{t("title")}</h1>
          <p className="mt-2 text-sm text-muted">You are signed in as staff. Open the admin dashboard to manage the studio.</p>
          <Link href="/admin" className="btn btn-primary mt-5">Open admin</Link>
        </div>
      </section>
    );
  }

  const user = await prisma.user.findUnique({ where: { id: session.id } });
  const [bookings, designs, quotes, projects, payments] = await Promise.all([
    prisma.booking.findMany({
      where: { OR: [{ userId: session.id }, { lead: { userId: session.id } }] },
      include: { lead: true, staff: true },
      orderBy: { date: "asc" },
    }),
    prisma.design.findMany({ where: { userId: session.id }, orderBy: { updatedAt: "desc" } }),
    prisma.quote.findMany({
      where: { OR: [{ userId: session.id }, { lead: { userId: session.id } }] },
      include: { changeOrders: true, project: true, lead: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      where: { userId: session.id },
      include: {
        milestones: { orderBy: { sort: "asc" } },
        updates: { orderBy: { createdAt: "desc" }, take: 8 },
        review: true,
        quote: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { OR: [{ userId: session.id }, { project: { userId: session.id } }] },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // eslint-disable-next-line react-hooks/purity -- server component renders per request
  const now = Date.now();
  const nextBooking = bookings.find((booking) => booking.date.getTime() >= now - 86400000 && ACTIVE_BOOKING.includes(booking.status as (typeof ACTIVE_BOOKING)[number]));
  const activeProject = projects.find((project) => project.status !== "COMPLETED" && project.status !== "CANCELLED") ?? projects[0];
  const verified = payments.filter((payment) => payment.status === "VERIFIED").reduce((sum, payment) => sum + payment.amount, 0);
  const contractTotal = activeProject?.quote.total ?? quotes.find((quote) => quote.status === "ACCEPTED")?.total ?? 0;
  const amountDue = Math.max(0, contractTotal - verified);
  const latestUpdate = activeProject?.updates[0];

  return (
    <section className="section">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">{t("title")}</span>
            <h1 className="mt-2 font-display text-4xl text-ink">{user?.name || session.name}</h1>
            <p className="mt-1 text-sm text-muted">{user?.phone ?? session.email}</p>
          </div>
          <form action={signOut}>
            <button type="submit" className="btn btn-ghost btn-sm"><LogOut className="size-4" />{t("logout")}</button>
          </form>
        </div>

        <nav aria-label={t("dashboard")} className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
          {[
            ["#overview", t("dashboard")],
            ["#designs", t("designs")],
            ["#quotes", t("quotes")],
            ["#project", t("project")],
            ["#payments", t("payments")],
            ["#profile", t("profile")],
          ].map(([href, label]) => (
            <a key={href} href={href} className="chip">{label}</a>
          ))}
        </nav>

        <div id="overview" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5">
            <CalendarDays className="size-5 text-cobalt" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{t("nextVisit")}</p>
            <p className="mt-1 font-display text-xl text-ink">
              {nextBooking ? `${formatKarachiDate(nextBooking.date, locale)} · ${nextBooking.slot}` : "—"}
            </p>
            {nextBooking ? <p className="mt-1 text-xs text-muted">{nextBooking.ref} · {nextBooking.visitType}</p> : null}
          </div>
          <div className="card p-5">
            <Home className="size-5 text-cobalt" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{t("projectStatus")}</p>
            <p className="mt-1 font-display text-xl text-ink">{activeProject ? activeProject.status.replaceAll("_", " ") : t("noProject")}</p>
            {activeProject ? <p className="mt-1 text-xs text-muted">{activeProject.code}</p> : null}
          </div>
          <div className="card p-5">
            <Receipt className="size-5 text-cobalt" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{t("amountDue")}</p>
            <p className="mt-1 font-display text-xl text-ink">{formatRs(amountDue)}</p>
            <p className="mt-1 text-[11px] text-muted">{t("amountDueNote")}</p>
          </div>
          <div className="card p-5">
            <Clock className="size-5 text-cobalt" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{t("latestMessage")}</p>
            <p className="mt-1 line-clamp-3 text-sm text-ink">{latestUpdate?.body ?? "—"}</p>
          </div>
        </div>

        <section id="designs" className="mt-10">
          <h2 className="font-display text-2xl text-ink">{t("designs")}</h2>
          {designs.length === 0 ? (
            <p className="mt-2 text-sm text-muted">{t("noDesigns")}</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {designs.map((design) => (
                <div key={design.id} className="card p-4">
                  <p className="font-semibold text-ink">{design.name}</p>
                  <p className="mt-1 text-xs text-muted">{design.roomType.replaceAll("_", " ")} · {design.status}</p>
                  <p className="mt-2 text-xs text-muted">{formatKarachiDate(design.updatedAt, locale)}</p>
                  <Link href={`/design/s/${design.token}`} className="btn btn-ghost btn-sm mt-3"><Palette className="size-4" />{t("openDesign")}</Link>
                  <form action={approveDesign} className="mt-2">
                    <input type="hidden" name="designId" value={design.id} />
                    <button type="submit" className="btn btn-primary btn-sm w-full" disabled={design.status === "APPROVED"}>
                      <CheckCircle2 className="size-4" />{design.status === "APPROVED" ? t("approved") : t("approveDesign")}
                    </button>
                  </form>
                  <form action={requestDesignChange} className="mt-2 grid gap-2">
                    <input type="hidden" name="designId" value={design.id} />
                    <input name="body" className="input" placeholder={t("requestChangePlaceholder")} required minLength={3} />
                    <button type="submit" className="btn btn-ghost btn-sm">{t("requestChange")}</button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </section>

        <section id="quotes" className="mt-10">
          <h2 className="font-display text-2xl text-ink">{t("quotes")}</h2>
          {quotes.length === 0 ? (
            <p className="mt-2 text-sm text-muted">{t("noQuotes")}</p>
          ) : (
            <div className="mt-4 grid gap-3">
              {quotes.map((quote) => (
                <div key={quote.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{quote.number}</p>
                      <p className="mt-1 text-xs text-muted">
                        {quote.status} · {formatKarachiDate(quote.createdAt, locale)} · {quote.project ? quote.project.code : "No project yet"}
                      </p>
                    </div>
                    <p className="font-display text-2xl text-ink">{formatRs(quote.total)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a href={`/api/quotes/${quote.id}/pdf`} className="btn btn-ghost btn-sm"><FileText className="size-4" />PDF</a>
                    {quote.status === "SENT" || quote.status === "DRAFT" ? (
                      <>
                        <form action={acceptQuote} className="flex flex-wrap items-end gap-2">
                          <input type="hidden" name="quoteId" value={quote.id} />
                          <label className="field min-w-48">
                            <span>{t("acceptName")}</span>
                            <input name="acceptedName" defaultValue={user?.name ?? ""} className="input" required minLength={3} />
                          </label>
                          <button type="submit" className="btn btn-primary btn-sm"><CheckCircle2 className="size-4" />{t("acceptQuote")}</button>
                        </form>
                        <form action={declineQuote}>
                          <input type="hidden" name="quoteId" value={quote.id} />
                          <button type="submit" className="btn btn-ghost btn-sm">{t("declineQuote")}</button>
                        </form>
                      </>
                    ) : null}
                  </div>
                  {quote.changeOrders.length > 0 ? (
                    <div className="mt-4 border-t border-line pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("changeOrders")}</p>
                      {quote.changeOrders.map((change) => (
                        <div key={change.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span>{change.description} · {formatRs(change.amount)} · {change.status}</span>
                          {change.status === "PENDING" ? (
                            <span className="flex gap-2">
                              <form action={decideChangeOrder}>
                                <input type="hidden" name="changeOrderId" value={change.id} />
                                <input type="hidden" name="decision" value="ACCEPTED" />
                                <button className="btn btn-ghost btn-sm" type="submit">{t("approveChange")}</button>
                              </form>
                              <form action={decideChangeOrder}>
                                <input type="hidden" name="changeOrderId" value={change.id} />
                                <input type="hidden" name="decision" value="DECLINED" />
                                <button className="btn btn-ghost btn-sm" type="submit">{t("declineChange")}</button>
                              </form>
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        <section id="project" className="mt-10">
          <h2 className="font-display text-2xl text-ink">{t("project")}</h2>
          {!activeProject ? (
            <p className="mt-2 text-sm text-muted">{t("noProject")}</p>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
              <div className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">{activeProject.name}</p>
                    <p className="text-xs text-muted">{activeProject.code} · {activeProject.area}</p>
                  </div>
                  <span className="chip">{activeProject.status.replaceAll("_", " ")}</span>
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">{t("timeline")}</p>
                <ol className="mt-2 grid gap-3">
                  {activeProject.milestones.map((milestone) => (
                    <li key={milestone.id} className="flex items-start gap-3 text-sm">
                      {milestone.completedAt ? <CheckCircle2 className="mt-0.5 size-4 text-turquoise" /> : <Clock className="mt-0.5 size-4 text-muted" />}
                      <span>
                        <span className="font-semibold text-ink">{milestone.title}</span>
                        <span className="block text-xs text-muted">{formatKarachiDate(milestone.dueDate, locale)}{milestone.completedAt ? ` · done ${formatKarachiDate(milestone.completedAt, locale)}` : ""}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                {activeProject.updates.length ? (
                  <>
                    <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted">{t("progressPhotos")}</p>
                    <div className="mt-2 grid gap-2">
                      {activeProject.updates.map((update) => (
                        <div key={update.id} className="rounded-lg bg-card p-3 text-sm">
                          <p>{update.body}</p>
                          <p className="mt-1 text-[11px] text-muted">{formatKarachiDate(update.createdAt, locale)}</p>
                          {update.photoUrl ? <a href={update.photoUrl} className="text-xs font-semibold text-cobalt underline" target="_blank" rel="noreferrer">View photo</a> : null}
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
              <div className="grid gap-3">
                <div className="card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("guaranteedDate")}</p>
                  <p className="mt-1 font-display text-2xl text-ink">{formatKarachiDate(activeProject.guaranteedDate, locale)}</p>
                  <p className="mt-2 text-xs text-muted">{t("delayDeduction")}: {formatRs(activeProject.deduction)}</p>
                  <p className="mt-1 text-xs text-muted">Warranty: see your handover pack. {t("warranty")} is issued at handover.</p>
                  <form action={requestTouchup} className="mt-3 grid gap-2">
                    <input type="hidden" name="projectId" value={activeProject.id} />
                    <input name="note" placeholder="What needs a touch-up?" className="input" />
                    <button type="submit" className="btn btn-ghost btn-sm">{t("requestTouchup")}</button>
                  </form>
                </div>
                {activeProject.status === "COMPLETED" ? (
                  <div className="card p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("leaveReview")}</p>
                    {activeProject.review ? (
                      <p className="mt-2 text-sm text-muted">{t("reviewThanks")}</p>
                    ) : (
                      <form action={leaveReview} className="mt-2 grid gap-2">
                        <input type="hidden" name="projectId" value={activeProject.id} />
                        <select name="rating" className="input" defaultValue="5">
                          {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} ★</option>)}
                        </select>
                        <textarea name="body" className="input" placeholder="How was the process?" required minLength={10} />
                        <button type="submit" className="btn btn-primary btn-sm"><Star className="size-4" />{t("leaveReview")}</button>
                      </form>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </section>

        <section id="payments" className="mt-10">
          <h2 className="font-display text-2xl text-ink">{t("payments")}</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="card p-5">
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Number</th><th>Date</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <tr><td colSpan={5} className="text-muted">No payments yet.</td></tr>
                    ) : payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>{payment.number}</td>
                        <td>{formatKarachiDate(payment.createdAt, locale)}</td>
                        <td>{payment.method}{payment.reference ? ` · ${payment.reference}` : ""}</td>
                        <td>{formatRs(payment.amount)}</td>
                        <td><span className={`badge ${payment.status === "VERIFIED" ? "badge-green" : ""}`}>{payment.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted">{t("scheduleNote")}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("uploadReceipt")}</p>
              {activeProject ? (
                <form action={submitReceipt} className="mt-2 grid gap-2">
                  <input type="hidden" name="projectId" value={activeProject.id} />
                  <input name="amount" type="number" min={1} placeholder="Amount (Rs)" className="input" required />
                  <select name="method" className="input" defaultValue="BANK">
                    <option value="BANK">Bank transfer</option>
                    <option value="JAZZCASH">JazzCash</option>
                    <option value="EASYPAISA">Easypaisa</option>
                    <option value="CARD">Card</option>
                    <option value="CASH">Cash</option>
                  </select>
                  <input name="reference" placeholder="Reference / TRX" className="input" />
                  <button type="submit" className="btn btn-primary btn-sm">{t("uploadReceipt")}</button>
                  <p className="text-[11px] text-muted">{t("receiptNote")}</p>
                </form>
              ) : <p className="mt-2 text-sm text-muted">{t("noProject")}</p>}
            </div>
          </div>
        </section>

        <section id="profile" className="mt-10">
          <h2 className="font-display text-2xl text-ink">{t("profile")}</h2>
          <div className="card mt-4 p-5">
            <form action={updateProfile} className="grid gap-3 sm:grid-cols-2">
              <label className="field"><span>Name</span><input name="name" defaultValue={user?.name ?? ""} className="input" /></label>
              <label className="field"><span>Email</span><input name="email" type="email" defaultValue={user?.email ?? ""} className="input" /></label>
              <label className="field"><span>{t("language")}</span>
                <select name="locale" defaultValue={user?.locale ?? locale} className="input">
                  <option value="en">English</option>
                  <option value="ur">اردو</option>
                </select>
              </label>
              <div className="field"><span>{t("notifications")}</span>
                <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="notifyEmail" defaultChecked={user?.notifyEmail ?? true} />{t("emailNotifications")}</label>
                <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="notifyWhatsapp" defaultChecked={user?.notifyWhatsapp ?? true} />{t("whatsappNotifications")}</label>
              </div>
              <button type="submit" className="btn btn-primary btn-sm w-fit">Save</button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-xs text-muted">
              <ShieldCheck className="size-4 text-turquoise" />
              <span>{t("deleteConfirm")}</span>
              <button type="button" className="btn btn-ghost btn-sm" disabled>Delete account</button>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
