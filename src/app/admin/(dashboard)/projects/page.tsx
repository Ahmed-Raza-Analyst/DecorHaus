import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatRs } from "@/lib/pricing/format";
import { formatKarachiDate, cn } from "@/lib/utils";

const tone: Record<string, string> = {
  PLANNING: "bg-cobalt/10 text-cobalt",
  IN_PROGRESS: "bg-turquoise/15 text-[#0f766e]",
  ON_HOLD: "bg-orange-100 text-orange-700",
  HANDOVER_DUE: "bg-[#B98A2E]/15 text-[#8a651f]",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-pomegranate/10 text-pomegranate",
};

export default async function AdminProjectsPage() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: { quote: true, milestones: true, payments: { where: { status: "VERIFIED" } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Delivery</p>
        <h1 className="mt-1 font-display text-3xl">Projects</h1>
        <p className="text-sm text-muted">Milestones, site updates and payments for every job.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => {
          const done = project.milestones.filter((milestone) => milestone.completedAt).length;
          const percent = project.milestones.length ? Math.round((done / project.milestones.length) * 100) : 0;
          const paid = project.payments.reduce((sum, payment) => sum + payment.amount, 0);
          return (
            <Link key={project.id} href={`/admin/projects/${project.id}`} className="card p-4 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{project.code}</p>
                  <h2 className="mt-0.5 font-display text-lg leading-tight">{project.name}</h2>
                  <p className="text-[11px] text-muted">{project.area}</p>
                </div>
                <span className={cn("rounded-full px-2 py-1 text-[9px] font-bold uppercase", tone[project.status])}>{project.status.replace("_", " ")}</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-card">
                <div className="h-full rounded-full bg-turquoise" style={{ width: `${percent}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-muted">
                <span>{done}/{project.milestones.length} milestones</span>
                <span>{percent}%</span>
              </div>
              <div className="mt-3 flex justify-between border-t border-line pt-2 text-xs">
                <span className="text-muted">Handover {formatKarachiDate(project.guaranteedDate)}</span>
                <span className="font-semibold">{formatRs(paid)} / {formatRs(project.quote.total)}</span>
              </div>
            </Link>
          );
        })}
        {projects.length === 0 ? <p className="card p-6 text-sm text-muted md:col-span-2 xl:col-span-3">No projects yet. Accept a quote and convert it to start delivery.</p> : null}
      </div>
    </div>
  );
}
