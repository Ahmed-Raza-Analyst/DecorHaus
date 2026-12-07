"use client";

import { useState } from "react";
import { MoveHorizontal } from "lucide-react";

export function BeforeAfterSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  altBefore,
  altAfter,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  altBefore: string;
  altAfter: string;
}) {
  const [value, setValue] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-card">
        <img src={after} alt={altAfter} width={800} height={600} className="absolute inset-0 size-full object-cover" loading="lazy" />
        <div className="absolute inset-0 overflow-hidden" style={{ width: `${value}%` }}>
          <img src={before} alt={altBefore} width={800} height={600} className="size-full object-cover" loading="lazy" />
        </div>
        <span className="absolute start-3 top-3 rounded-full bg-cobalt-deep/80 px-2.5 py-1 text-[10px] font-bold text-white">
          {beforeLabel}
        </span>
        <span className="absolute end-3 top-3 rounded-full bg-cobalt/90 px-2.5 py-1 text-[10px] font-bold text-white">
          {afterLabel}
        </span>
        <span
          className="absolute inset-y-0 w-0.5 bg-white/90 shadow"
          style={{ left: `${value}%` }}
          aria-hidden="true"
        />
      </div>
      <label className="flex items-center gap-3 text-xs font-semibold text-muted">
        <MoveHorizontal className="size-4" aria-hidden="true" />
        <span className="sr-only">
          {beforeLabel} / {afterLabel}
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
          className="w-full accent-[var(--cobalt)]"
          aria-label={`${beforeLabel} / ${afterLabel}`}
        />
      </label>
    </div>
  );
}
