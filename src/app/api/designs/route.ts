import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getPricingSettings } from "@/lib/settings";
import { computeQuote } from "@/lib/pricing";
import { designConfigSchema, roomArea } from "@/lib/designer/catalogue";
import { getSession } from "@/lib/auth/session";

const bodySchema = z.object({
  config: designConfigSchema,
  name: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const { config, name } = bodySchema.parse(json);
    const session = await getSession();
    const settings = await getPricingSettings();
    const quote = computeQuote(
      {
        areaSqft: Math.max(50, roomArea(config)),
        rooms: 1,
        packageId: config.style.packageId,
        addOnIds: config.style.addOnIds,
      },
      settings,
    );

    const token = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    const designName = (name ?? config.name ?? "").trim() || "Untitled design";
    const configJson = JSON.parse(JSON.stringify(config)) as object;

    const design = await prisma.design.create({
      data: {
        token,
        userId: session?.role === "CUSTOMER" ? session.id : null,
        name: designName,
        roomType: config.room.type,
        config: configJson,
        priceSnapshot: {
          total: quote.total,
          executionCost: quote.executionCost,
          designFee: quote.designFee,
          pmFee: quote.pmFee,
          addOns: quote.addOns,
          guaranteedDays: quote.guaranteedDays,
          costPerSqft: quote.costPerSqft,
          areaSqft: roomArea(config),
          pricingVersion: settings.version,
        },
        status: "SAVED",
        versions: { create: { version: 1, config: configJson } },
      },
    });

    return NextResponse.json({ token: design.token, id: design.id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "invalid_design", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
