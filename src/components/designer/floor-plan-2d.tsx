import { CATALOGUE_BY_ID, footprint, type DesignConfig } from "@/lib/designer/catalogue";
import { cn } from "@/lib/utils";

const FLOOR_COLOURS: Record<string, string> = {
  wood: "#C9A66B",
  marble: "#E7E3DA",
  terrazzo: "#DDE2F0",
  tiles: "#C7CEDA",
  carpet: "#B9A58C",
};

export function FloorPlan2D({ config, className }: { config: DesignConfig; className?: string }) {
  const { width, length } = config.room;
  const pad = 2.2;
  const wall = 0.35;

  return (
    <svg
      viewBox={`${-pad} ${-pad} ${width + pad * 2} ${length + pad * 2}`}
      className={cn("w-full rounded-xl border border-line bg-bg", className)}
      role="img"
      aria-label="2D floor plan of the designed room"
    >
      <defs>
        <pattern id="plan-grid" width="2" height="2" patternUnits="userSpaceOnUse">
          <path d="M2 0H0V2" fill="none" stroke="#1F4FA8" strokeOpacity="0.08" strokeWidth="0.05" />
        </pattern>
      </defs>

      <rect x="0" y="0" width={width} height={length} fill={FLOOR_COLOURS[config.style.floor] ?? "#E7E3DA"} />
      <rect x="0" y="0" width={width} height={length} fill="url(#plan-grid)" />

      {config.openings.map((opening) => {
        const horizontal = opening.wall === "north" || opening.wall === "south";
        const x = horizontal ? width / 2 + opening.offset : opening.wall === "west" ? 0 : width;
        const y = horizontal ? (opening.wall === "north" ? 0 : length) : length / 2 + opening.offset;
        return (
          <g key={opening.id}>
            <line
              x1={horizontal ? x - opening.width / 2 : x}
              y1={horizontal ? y : y - opening.width / 2}
              x2={horizontal ? x + opening.width / 2 : x}
              y2={horizontal ? y : y + opening.width / 2}
              stroke="#FFFFFF"
              strokeWidth={wall + 0.1}
            />
            {opening.kind === "door" ? (
              <path
                d={`M ${x} ${y} a ${opening.width} ${opening.width} 0 0 1 ${horizontal ? opening.width : 0} ${horizontal ? 0 : opening.width}`}
                fill="none"
                stroke="#1F4FA8"
                strokeWidth="0.08"
                strokeDasharray="0.2 0.15"
              />
            ) : (
              <line
                x1={horizontal ? x - opening.width / 2 : x}
                y1={horizontal ? y : y - opening.width / 2}
                x2={horizontal ? x + opening.width / 2 : x}
                y2={horizontal ? y : y + opening.width / 2}
                stroke="#27A9B8"
                strokeWidth="0.12"
              />
            )}
          </g>
        );
      })}

      <rect x="0" y="0" width={width} height={length} fill="none" stroke="#141A33" strokeWidth={wall} />

      {config.furniture.map((item) => {
        const def = CATALOGUE_BY_ID[item.catalogueId];
        if (!def) return null;
        const fp = footprint(def, item.rotation, item.scale);
        const cx = width / 2 + item.x;
        const cy = length / 2 + item.z;
        const fill =
          def.kind === "rug"
            ? config.style.preset.includes("coastal")
              ? "#27A9B8"
              : "#8C3B2E"
            : def.colour === "upholstery"
              ? "#D9A05B"
              : def.colour === "plant"
                ? "#2E6B57"
                : def.colour === "screen"
                  ? "#141A33"
                  : "#8C5A3B";
        return (
          <g key={item.id} transform={`rotate(${item.rotation} ${cx} ${cy})`} opacity={def.kind === "rug" ? 0.35 : 0.9}>
            <rect
              x={cx - fp.w / 2}
              y={cy - fp.d / 2}
              width={fp.w}
              height={fp.d}
              rx={def.kind === "rug" ? 0.2 : 0.12}
              fill={fill}
              stroke="#141A33"
              strokeOpacity="0.35"
              strokeWidth="0.05"
            />
            {fp.w > 2.4 && fp.d > 1.4 ? (
              <text
                x={cx}
                y={cy + 0.18}
                textAnchor="middle"
                fontSize="0.48"
                fill="#FFFFFF"
                style={{ fontFamily: "var(--font-figtree), sans-serif", fontWeight: 600 }}
                transform={`rotate(${-item.rotation} ${cx} ${cy})`}
              >
                {def.labelEn.split(" ").slice(0, 2).join(" ")}
              </text>
            ) : null}
          </g>
        );
      })}

      <g fill="#4B5370" fontSize="0.55" style={{ fontFamily: "var(--font-figtree), sans-serif" }}>
        <text x={width / 2} y={-0.7} textAnchor="middle">{width} ft</text>
        <text x={-0.8} y={length / 2} textAnchor="middle" transform={`rotate(-90 -0.8 ${length / 2})`}>{length} ft</text>
      </g>
      <g transform={`translate(${width - 1.2} ${-1.1})`}>
        <path d="M0 0 L0 -1 L0.35 -0.55 L0 -1 L-0.35 -0.55Z" fill="#1F4FA8" />
        <text x="0" y="0.55" textAnchor="middle" fontSize="0.45" fill="#1F4FA8" style={{ fontFamily: "var(--font-figtree), sans-serif" }}>N</text>
      </g>
    </svg>
  );
}
