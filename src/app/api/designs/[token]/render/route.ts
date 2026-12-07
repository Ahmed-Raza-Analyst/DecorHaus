import { NextResponse } from "next/server";
import { z } from "zod";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";

const bodySchema = z.object({
  dataUrl: z.string().startsWith("data:image/png;base64,"),
  width: z.number().int().min(200).max(4000).optional(),
  height: z.number().int().min(200).max(4000).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const body = bodySchema.parse(await request.json());
    const base64 = body.dataUrl.split(",")[1] ?? "";
    const buffer = Buffer.from(base64, "base64");
    if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "invalid_image" }, { status: 400 });
    }

    const design = await prisma.design.findUnique({ where: { token } });
    if (!design) return NextResponse.json({ error: "not_found" }, { status: 404 });

    const directory = path.join(process.cwd(), "public", "uploads", "renders");
    await mkdir(directory, { recursive: true });
    const filename = `${token}-${Date.now()}.png`;
    await writeFile(path.join(directory, filename), buffer);

    const render = await prisma.render.create({
      data: {
        designId: design.id,
        url: `/uploads/renders/${filename}`,
        width: body.width ?? 1600,
        height: body.height ?? 1200,
        kind: "HD",
      },
    });

    return NextResponse.json({ url: render.url, id: render.id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "invalid_image" }, { status: 400 });
    }
    return NextResponse.json({ error: "render_failed" }, { status: 500 });
  }
}
