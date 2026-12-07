import { Link } from "@/i18n/navigation";
import { cn, pick } from "@/lib/utils";
import { ArrowUpRight, CalendarCheck } from "lucide-react";

export type ProjectLike = {
  slug: string;
  titleEn: string;
  titleUr: string;
  category: string;
  area: string;
  budgetBand: string;
  style: string;
  daysPromised: number;
  daysDelivered: number;
  images: unknown;
};

type ImageEntry = { src: string; altEn?: string; altUr?: string; illustration?: boolean };

export function ProjectCard({
  project,
  locale,
  className,
  priority = false,
}: {
  project: ProjectLike;
  locale: string;
  className?: string;
  priority?: boolean;
}) {
  const images = Array.isArray(project.images) ? (project.images as ImageEntry[]) : [];
  const image = images[0];
  const onTime = project.daysDelivered <= project.daysPromised;
  const title = pick(locale, project.titleEn, project.titleUr);

  return (
    <article className={cn("card card-hover group overflow-hidden", className)}>
      <Link href={`/projects/${project.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative aspect-[4/3] overflow-hidden bg-card">
          {image ? (
            <img
              src={image.src}
              alt={pick(locale, image.altEn ?? title, image.altUr ?? title)}
              loading={priority ? "eager" : "lazy"}
              width={800}
              height={600}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : null}
          {image?.illustration ? (
            <span className="absolute bottom-3 start-3 rounded-full bg-cobalt-deep/80 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
              {locale === "ur" ? "خاکہ" : "Illustration"}
            </span>
          ) : null}
          <span className="absolute end-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-bg/90 text-ink">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap gap-1.5">
            <span className="chip">{project.category}</span>
            <span className="chip">{project.area}</span>
          </div>
          <h3 className="mt-3 font-display text-[1.35rem] leading-snug text-ink">{title}</h3>
          <p className="mt-1 text-sm text-muted">{project.style}</p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <CalendarCheck className="size-3.5" aria-hidden="true" />
              {project.daysPromised} {locale === "ur" ? "دن" : "days"}
            </span>
            <span className={cn("font-semibold", onTime ? "text-[#2E6B57]" : "text-pomegranate")}>
              {onTime ? (locale === "ur" ? "وقت پر" : "On time") : `${project.daysDelivered - project.daysPromised}d`}
            </span>
            <span className="font-semibold text-cobalt">{project.budgetBand}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function ProjectMiniRow({ project, locale }: { project: ProjectLike; locale: string }) {
  const images = Array.isArray(project.images) ? (project.images as ImageEntry[]) : [];
  return (
    <Link href={`/projects/${project.slug}`} className="group flex items-center gap-3 rounded-xl border border-line p-2.5 hover:border-cobalt">
      <img
        src={images[0]?.src ?? "/illustrations/hero-room.svg"}
        alt={pick(locale, images[0]?.altEn ?? project.titleEn, images[0]?.altUr ?? project.titleUr)}
        width={72}
        height={56}
        className="h-14 w-[72px] rounded-lg object-cover"
        loading="lazy"
      />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-ink">{pick(locale, project.titleEn, project.titleUr)}</span>
        <span className="block text-xs text-muted">
          {project.area} · {project.budgetBand}
        </span>
      </span>
    </Link>
  );
}
