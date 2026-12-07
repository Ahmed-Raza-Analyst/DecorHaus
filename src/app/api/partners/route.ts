import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  type: z.enum(["SUPPLIER", "TRADE"]),
  name: z.string().min(2).max(80),
  phone: z.string().regex(/^[0-9+\-\s]{10,16}$/),
  email: z.string().email().max(120).optional().or(z.literal("")),
  category: z.string().min(2).max(80),
  area: z.string().max(80).optional(),
  message: z.string().max(1200).optional(),
});

export async function POST(request: Request) {
  try {
    const data = schema.parse(await request.json());
    await prisma.partnerApplication.create({
      data: {
        type: data.type,
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        category: data.category,
        area: data.area || null,
        message: data.message || null,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "invalid", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
