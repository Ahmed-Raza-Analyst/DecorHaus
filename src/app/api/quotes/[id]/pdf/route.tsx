import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate } from "@/lib/utils";

export const runtime = "nodejs";

const styles = StyleSheet.create({
  page: { padding: 36, fontFamily: "Helvetica", fontSize: 9, color: "#12203A" },
  header: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 2, borderBottomColor: "#1B3A8C", paddingBottom: 10 },
  brand: { fontSize: 22, fontWeight: 700, color: "#1B3A8C" },
  muted: { color: "#667085" },
  section: { marginTop: 14 },
  label: { fontSize: 7, color: "#667085", textTransform: "uppercase", letterSpacing: 1 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#DDE3EC", paddingVertical: 4 },
  th: { fontSize: 7, color: "#667085", textTransform: "uppercase" },
  total: { flexDirection: "row", justifyContent: "space-between", marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#1B3A8C", fontSize: 12, fontWeight: 700 },
  box: { backgroundColor: "#F5F7FB", padding: 8, borderRadius: 4, marginTop: 10 },
});

type Line = { description: string; qty: number; unit: string; unitPrice: number };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const { id } = await params;
  const quote = await prisma.quote.findUnique({ where: { id }, include: { lead: true, user: true } });
  if (!quote) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (session.role === "CUSTOMER" && quote.userId !== session.id && quote.lead?.userId !== session.id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const lines = Array.isArray(quote.lines) ? (quote.lines as Line[]) : [];
  const client = quote.lead?.name ?? quote.user?.name ?? "Client";
  const phone = quote.lead?.phone ?? quote.user?.phone ?? "";
  const area = quote.lead?.area ?? "";

  const doc = (
    <Document title={`${quote.number} — DécorHaus`} author="DécorHaus">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>DécorHaus</Text>
            <Text style={styles.muted}>Interior design and build · Karachi</Text>
          </View>
          <View>
            <Text style={styles.label}>Quotation</Text>
            <Text style={{ fontSize: 11, fontWeight: 700 }}>{quote.number}</Text>
            <Text style={styles.muted}>{formatKarachiDate(quote.createdAt)}</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 14 }}>
          <View>
            <Text style={styles.label}>Prepared for</Text>
            <Text style={{ fontSize: 11, fontWeight: 700 }}>{client}</Text>
            <Text style={styles.muted}>{phone}</Text>
            <Text style={styles.muted}>{area}</Text>
          </View>
          <View>
            <Text style={styles.label}>Valid until</Text>
            <Text>{formatKarachiDate(quote.validUntil)}</Text>
            <Text style={[styles.label, { marginTop: 6 }]}>Status</Text>
            <Text>{quote.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: "#1B3A8C" }]}>
            <Text style={[styles.th, { flex: 4 }]}>Description</Text>
            <Text style={[styles.th, { flex: 1, textAlign: "right" }]}>Qty</Text>
            <Text style={[styles.th, { flex: 1.4, textAlign: "right" }]}>Rate</Text>
            <Text style={[styles.th, { flex: 1.4, textAlign: "right" }]}>Amount</Text>
          </View>
          {lines.map((line, index) => (
            <View key={index} style={styles.row}>
              <Text style={{ flex: 4 }}>{line.description}</Text>
              <Text style={{ flex: 1, textAlign: "right", color: "#667085" }}>{line.qty} {line.unit}</Text>
              <Text style={{ flex: 1.4, textAlign: "right", color: "#667085" }}>{formatRs(line.unitPrice)}</Text>
              <Text style={{ flex: 1.4, textAlign: "right" }}>{formatRs(Math.round(line.qty * line.unitPrice))}</Text>
            </View>
          ))}
        </View>

        <View style={{ marginTop: 10, marginLeft: "52%" }}>
          <View style={styles.row}><Text style={{ flex: 1, color: "#667085" }}>Execution</Text><Text style={{ flex: 1, textAlign: "right" }}>{formatRs(quote.executionCost)}</Text></View>
          <View style={styles.row}><Text style={{ flex: 1, color: "#667085" }}>Design fee</Text><Text style={{ flex: 1, textAlign: "right" }}>{formatRs(quote.designFee)}</Text></View>
          <View style={styles.row}><Text style={{ flex: 1, color: "#667085" }}>Project management</Text><Text style={{ flex: 1, textAlign: "right" }}>{formatRs(quote.pmFee)}</Text></View>
          <View style={styles.row}><Text style={{ flex: 1, color: "#667085" }}>Add-ons</Text><Text style={{ flex: 1, textAlign: "right" }}>{formatRs(quote.addOns)}</Text></View>
          <View style={styles.total}><Text>Total</Text><Text>{formatRs(quote.total)}</Text></View>
        </View>

        <View style={styles.box}>
          <Text style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>How payment works</Text>
          <Text style={styles.muted}>40% to start, 40% at midpoint, 20% before handover. Materials are purchased against verified payments. No hidden charges.</Text>
        </View>

        <View style={styles.box}>
          <Text style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>Terms</Text>
          <Text style={styles.muted}>This quotation is valid until the date above. Scope changes are priced separately in writing. Handover dates exclude client-side delays and force majeure. Warranty follows the package terms.</Text>
        </View>

        <Text style={{ position: "absolute", bottom: 24, left: 36, right: 36, textAlign: "center", fontSize: 7, color: "#98A2B3" }}>
          DécorHaus · Shop 12, Main Bahadurabad Road, Karachi · hello@decorhaus.pk · +92 300 1234567
        </Text>
      </Page>
    </Document>
  );

  const buffer = await renderToBuffer(doc);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${quote.number}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
