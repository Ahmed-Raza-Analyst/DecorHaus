import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatKarachiDate } from "@/lib/utils";

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const [posts, projects, pages, faqs] = await Promise.all([
    prisma.blogPost.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.showcaseProject.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.contentPage.findMany({ orderBy: { slug: "asc" } }),
    prisma.faq.findMany({ orderBy: [{ group: "asc" }, { sort: "asc" }], take: 6 }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Website</p>
        <h1 className="mt-1 font-display text-3xl">Content</h1>
        <p className="text-sm text-muted">Owner-supplied copy lives here. English and Urdu fields are separate; leave Urdu blank to reuse English.</p>
      </div>

      {ok ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Content {ok}.</p> : null}
      {error ? <p className="rounded-lg bg-pomegranate/10 px-3 py-2 text-xs font-semibold text-pomegranate">{error === "missing" ? "Slug, title and body are required." : "Could not save. The slug may already be used."}</p> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <div><h2 className="font-display text-xl">Ideas / blog</h2><p className="text-xs text-muted">{posts.length} recent posts</p></div>
            <Link href="/admin/content/blog/new" className="btn btn-primary btn-sm">New post</Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {posts.map((post) => (
              <li key={post.id} className="flex items-center justify-between gap-2 py-2">
                <div><Link href={`/admin/content/blog/${post.id}`} className="text-sm font-semibold text-cobalt hover:underline">{post.titleEn}</Link><p className="text-[10px] text-muted">{post.category} · {post.status} · {formatKarachiDate(post.createdAt)}</p></div>
                <span className="text-[10px] text-muted">{post.slug}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <div><h2 className="font-display text-xl">Projects</h2><p className="text-xs text-muted">{projects.length} recent projects</p></div>
            <Link href="/admin/content/project/new" className="btn btn-primary btn-sm">New project</Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {projects.map((project) => (
              <li key={project.id} className="flex items-center justify-between gap-2 py-2">
                <div><Link href={`/admin/content/project/${project.id}`} className="text-sm font-semibold text-cobalt hover:underline">{project.titleEn}</Link><p className="text-[10px] text-muted">{project.area} · {project.style} · {project.published ? "Published" : "Hidden"}</p></div>
                {project.featured ? <span className="rounded bg-[#B98A2E]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#8a651f]">Featured</span> : null}
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <div><h2 className="font-display text-xl">Pages</h2><p className="text-xs text-muted">Legal and policy pages</p></div>
            <Link href="/admin/content/page/new" className="btn btn-primary btn-sm">New page</Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {pages.map((page) => (
              <li key={page.id} className="flex items-center justify-between gap-2 py-2">
                <Link href={`/admin/content/page/${page.id}`} className="text-sm font-semibold text-cobalt hover:underline">{page.titleEn}</Link>
                <span className="text-[10px] text-muted">/{page.slug} · {page.status}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <div><h2 className="font-display text-xl">FAQs</h2><p className="text-xs text-muted">Shown on the FAQ page and service pages</p></div>
            <Link href="/admin/content/faq/new" className="btn btn-primary btn-sm">New FAQ</Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {faqs.map((faq) => (
              <li key={faq.id} className="flex items-center justify-between gap-2 py-2">
                <Link href={`/admin/content/faq/${faq.id}`} className="line-clamp-2 text-sm font-semibold text-cobalt hover:underline">{faq.questionEn}</Link>
                <span className="shrink-0 text-[10px] text-muted">{faq.group} · {faq.published ? "Live" : "Hidden"}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
