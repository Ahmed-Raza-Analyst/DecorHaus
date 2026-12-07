import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type FaqItem = { id?: string; question: string; answer: string; group?: string };

export function FaqAccordion({ items, className }: { items: FaqItem[]; className?: string }) {
  return (
    <div className={cn("divide-y divide-line rounded-2xl border border-line bg-card", className)}>
      {items.map((item, index) => (
        <details key={item.id ?? index} className="group px-5 py-1" open={index === 0}>
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-start font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span>{item.question}</span>
            <Plus className="mt-1 size-4 shrink-0 text-cobalt transition-transform group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p className="pb-4 text-sm leading-relaxed text-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
