import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

function dateParam(value: string | null, fallback: Date) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const date = new Date(`${value}T00:00:00+05:00`);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

function cell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role === "CUSTOMER") return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const url = new URL(request.url);
  const from = dateParam(url.searchParams.get("from"), new Date(Date.now() - 90 * 86400000));
  const to = new Date(dateParam(url.searchParams.get("to"), new Date()).getTime() + 86400000);
  const range = { gte: from, lt: to };

  const [leads, quotes, projects, payments, commissions] = await Promise.all([
    prisma.lead.findMany({ where: { createdAt: range }, orderBy: { createdAt: "asc" } }),
    prisma.quote.findMany({ where: { createdAt: range }, orderBy: { createdAt: "asc" } }),
    prisma.project.findMany({ where: { createdAt: range }, orderBy: { createdAt: "asc" } }),
    prisma.payment.findMany({ where: { createdAt: range }, orderBy: { createdAt: "asc" } }),
    prisma.purchase.findMany({ where: { createdAt: range }, include: { supplier: true, project: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const rows: string[][] = [];
  rows.push(["DécorHaus report", `${from.toISOString().slice(0, 10)} to ${new Date(to.getTime() - 86400000).toISOString().slice(0, 10)}`]);
  rows.push([]);
  rows.push(["Leads"]);
  rows.push(["Reference", "Created", "Name", "Phone", "Area", "Source", "Status"]);
  for (const lead of leads) {
    rows.push([lead.ref, lead.createdAt.toISOString(), lead.name, lead.phone, lead.area, lead.source, lead.status]);
  }
  rows.push([]);
  rows.push(["Quotes"]);
  rows.push(["Number", "Created", "Status", "Execution", "Design fee", "PM fee", "Total"]);
  for (const quote of quotes) {
    rows.push([quote.number, quote.createdAt.toISOString(), quote.status, String(quote.executionCost), String(quote.designFee), String(quote.pmFee), String(quote.total)]);
  }
  rows.push([]);
  rows.push(["Projects"]);
  rows.push(["Code", "Created", "Status", "Guaranteed", "Handover", "Delay days (our side)", "Delay days (customer)"]);
  for (const project of projects) {
    rows.push([
      project.code,
      project.createdAt.toISOString(),
      project.status,
      project.guaranteedDate.toISOString(),
      project.handoverDate?.toISOString() ?? "",
      String(project.delayDaysOurSide),
      String(project.delayDaysCustomer),
    ]);
  }
  rows.push([]);
  rows.push(["Payments"]);
  rows.push(["Number", "Created", "Method", "Status", "Amount", "Reference"]);
  for (const payment of payments) {
    rows.push([payment.number, payment.createdAt.toISOString(), payment.method, payment.status, String(payment.amount), payment.reference ?? ""]);
  }
  rows.push([]);
  rows.push(["Supplier commissions"]);
  rows.push(["Date", "Supplier", "Project", "Description", "Commission rate", "Commission amount", "Status"]);
  for (const purchase of commissions) {
    rows.push([
      purchase.createdAt.toISOString(),
      purchase.supplier.name,
      purchase.project.code,
      purchase.description,
      String(purchase.commissionRate),
      String(purchase.commissionAmount),
      purchase.status,
    ]);
  }

  const csv = rows.map((row) => row.map(cell).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="decorhaus-report-${from.toISOString().slice(0, 10)}.csv"`,
    },
  });
}
