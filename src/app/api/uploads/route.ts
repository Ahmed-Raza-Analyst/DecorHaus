import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "no_file" }, { status: 400 });
    const extension = MIME_EXT[file.type];
    if (!extension) return NextResponse.json({ error: "unsupported_type" }, { status: 400 });
    if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "too_large" }, { status: 400 });

    const directory = path.join(process.cwd(), "public", "uploads", "designs");
    await mkdir(directory, { recursive: true });
    const filename = `${crypto.randomUUID()}.${extension}`;
    await writeFile(path.join(directory, filename), Buffer.from(await file.arrayBuffer()));

    return NextResponse.json({ url: `/uploads/designs/${filename}` });
  } catch {
    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }
}
