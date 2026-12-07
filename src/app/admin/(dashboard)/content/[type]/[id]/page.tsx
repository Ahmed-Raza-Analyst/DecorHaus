import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { deleteContent, saveContent } from "@/app/admin/actions";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- polymorphic editor record
type AnyRecord = Record<string, any>;

export default async function ContentEditorPage({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { type, id } = await params;
  const { error } = await searchParams;
  if (!["blog", "project", "page", "faq"].includes(type)) notFound();
  const isNew = id === "new";
  const session = await getSession();

  let record: AnyRecord | null = null;
  if (!isNew) {
    if (type === "blog") record = await prisma.blogPost.findUnique({ where: { id } });
    if (type === "project") record = await prisma.showcaseProject.findUnique({ where: { id } });
    if (type === "page") record = await prisma.contentPage.findUnique({ where: { id } });
    if (type === "faq") record = await prisma.faq.findUnique({ where: { id } });
    if (!record) notFound();
  }

  const images = type === "project" && record ? (record.images as { src: string }[]).map((image) => image.src).join("\n") : "";
  const materials = type === "project" && record ? (record.materials as { nameEn: string; nameUr: string }[]).map((material) => `${material.nameEn} | ${material.nameUr}`).join("\n") : "";
  const beforeAfter = type === "project" && record ? (record.beforeAfter as { before?: string; after?: string }) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/admin/content" className="text-xs font-semibold text-muted hover:text-cobalt">← Content</Link>
      <div>
        <p className="eyebrow">{type}</p>
        <h1 className="mt-1 font-display text-3xl">{isNew ? "New" : "Edit"} {type === "blog" ? "post" : type}</h1>
      </div>
      {error ? <p className="rounded-lg bg-pomegranate/10 px-3 py-2 text-xs font-semibold text-pomegranate">Could not save. Check required fields and slug uniqueness.</p> : null}

      <form action={saveContent} className="card space-y-4 p-5 md:p-6">
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="id" value={id} />

        {type === "blog" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Slug</span><input name="slug" defaultValue={record?.slug ?? ""} required placeholder="small-lounge-ideas" /></label>
              <label className="field"><span>Category</span><input name="category" defaultValue={record?.category ?? "Guides"} /></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Title (English)</span><input name="titleEn" defaultValue={record?.titleEn ?? ""} required /></label>
              <label className="field"><span>Title (Urdu)</span><input name="titleUr" dir="rtl" defaultValue={record?.titleUr ?? ""} /></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Excerpt (English)</span><textarea name="excerptEn" rows={2} defaultValue={record?.excerptEn ?? ""} /></label>
              <label className="field"><span>Excerpt (Urdu)</span><textarea name="excerptUr" dir="rtl" rows={2} defaultValue={record?.excerptUr ?? ""} /></label>
            </div>
            <label className="field"><span>Cover image URL</span><input name="coverUrl" defaultValue={record?.coverUrl ?? ""} placeholder="/illustrations/..." /></label>
            <label className="field"><span>Body (English, Markdown)</span><textarea name="bodyEn" rows={12} defaultValue={record?.bodyEn ?? ""} required /></label>
            <label className="field"><span>Body (Urdu, Markdown)</span><textarea name="bodyUr" dir="rtl" rows={12} defaultValue={record?.bodyUr ?? ""} /></label>
            <label className="field"><span>Status</span><select name="status" defaultValue={record?.status ?? "PUBLISHED"}><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option></select></label>
          </>
        ) : null}

        {type === "project" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Slug</span><input name="slug" defaultValue={record?.slug ?? ""} required /></label>
              <label className="field"><span>Category</span><input name="category" defaultValue={record?.category ?? "Residential"} /></label>
              <label className="field"><span>Area</span><input name="area" defaultValue={record?.area ?? "Clifton"} /></label>
              <label className="field"><span>Style</span><input name="style" defaultValue={record?.style ?? "Warm minimal"} /></label>
              <label className="field"><span>Budget band</span><input name="budgetBand" defaultValue={record?.budgetBand ?? "Rs 3–5 lakh"} /></label>
              <label className="field"><span>Days promised / delivered</span><div className="flex gap-2"><input type="number" name="daysPromised" defaultValue={record?.daysPromised ?? 14} className="input" /><input type="number" name="daysDelivered" defaultValue={record?.daysDelivered ?? 14} className="input" /></div></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Title (English)</span><input name="titleEn" defaultValue={record?.titleEn ?? ""} required /></label>
              <label className="field"><span>Title (Urdu)</span><input name="titleUr" dir="rtl" defaultValue={record?.titleUr ?? ""} /></label>
            </div>
            <label className="field"><span>Description (English)</span><textarea name="descriptionEn" rows={5} defaultValue={record?.descriptionEn ?? ""} /></label>
            <label className="field"><span>Description (Urdu)</span><textarea name="descriptionUr" dir="rtl" rows={5} defaultValue={record?.descriptionUr ?? ""} /></label>
            <label className="field"><span>Image URLs (one per line)</span><textarea name="imageUrls" rows={4} defaultValue={images} placeholder="/illustrations/project-lounge-desi.svg" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Before image URL</span><input name="beforeUrl" defaultValue={beforeAfter?.before ?? ""} /></label>
              <label className="field"><span>After image URL</span><input name="afterUrl" defaultValue={beforeAfter?.after ?? ""} /></label>
            </div>
            <label className="field"><span>Materials (one per line: English | Urdu)</span><textarea name="materials" rows={5} defaultValue={materials} placeholder="Anti-fungal emulsion | اینٹی فنگل ایملشن" /></label>
            <div className="flex gap-5 text-sm">
              <label className="inline-flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={record?.featured ?? false} className="size-4 accent-[var(--pomegranate)]" />Featured</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={record?.published ?? true} className="size-4 accent-[var(--pomegranate)]" />Published</label>
            </div>
          </>
        ) : null}

        {type === "page" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Slug</span><input name="slug" defaultValue={record?.slug ?? ""} required /></label>
              <label className="field"><span>Status</span><select name="status" defaultValue={record?.status ?? "PUBLISHED"}><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option></select></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Title (English)</span><input name="titleEn" defaultValue={record?.titleEn ?? ""} required /></label>
              <label className="field"><span>Title (Urdu)</span><input name="titleUr" dir="rtl" defaultValue={record?.titleUr ?? ""} /></label>
            </div>
            <label className="field"><span>Body (English, Markdown)</span><textarea name="bodyEn" rows={14} defaultValue={record?.bodyEn ?? ""} /></label>
            <label className="field"><span>Body (Urdu, Markdown)</span><textarea name="bodyUr" dir="rtl" rows={14} defaultValue={record?.bodyUr ?? ""} /></label>
          </>
        ) : null}

        {type === "faq" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field"><span>Group</span><input name="group" defaultValue={record?.group ?? "General"} /></label>
              <label className="field"><span>Sort order</span><input type="number" name="sort" defaultValue={record?.sort ?? 0} /></label>
            </div>
            <label className="field"><span>Question (English)</span><input name="questionEn" defaultValue={record?.questionEn ?? ""} required /></label>
            <label className="field"><span>Question (Urdu)</span><input name="questionUr" dir="rtl" defaultValue={record?.questionUr ?? ""} /></label>
            <label className="field"><span>Answer (English)</span><textarea name="answerEn" rows={4} defaultValue={record?.answerEn ?? ""} required /></label>
            <label className="field"><span>Answer (Urdu)</span><textarea name="answerUr" dir="rtl" rows={4} defaultValue={record?.answerUr ?? ""} /></label>
            <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={record?.published ?? true} className="size-4 accent-[var(--pomegranate)]" />Published</label>
          </>
        ) : null}

        <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
          <Link href="/admin/content" className="btn btn-ghost btn-sm">Cancel</Link>
          <button className="btn btn-primary btn-sm">Save {type}</button>
        </div>
      </form>

      {!isNew && session?.role === "OWNER" ? (
        <form action={deleteContent} className="card flex items-center justify-between gap-3 p-4">
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={id} />
          <p className="text-xs text-muted">Delete this {type} permanently. Owner only.</p>
          <button className="btn btn-sm border border-pomegranate/30 text-pomegranate hover:bg-pomegranate/10">Delete</button>
        </form>
      ) : null}
    </div>
  );
}
