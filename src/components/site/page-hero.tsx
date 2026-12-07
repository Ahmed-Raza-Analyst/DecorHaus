import { cn } from "@/lib/utils";

export function PageHero({
  eyebrow,
  title,
  sub,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden border-b border-line bg-card/55", className)}>
      <div className="kashi-band absolute inset-x-0 top-0" aria-hidden="true" />
      <div className="container-page py-10 pt-12 md:py-14 md:pt-16">
        {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
        <h1 className="display-lg max-w-3xl text-ink">{title}</h1>
        {sub ? <p className="lede mt-4">{sub}</p> : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </section>
  );
}
