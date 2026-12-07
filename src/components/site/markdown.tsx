import { cn } from "@/lib/utils";

export function Markdown({ content, className }: { content: string; className?: string }) {
  const blocks = content.split(/\n\n+/);
  return (
    <div className={cn("prose-decor", className)}>
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith("## ")) {
          return <h2 key={index}>{trimmed.slice(3)}</h2>;
        }
        if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
          return (
            <p key={index} className="rounded-xl border border-pomegranate/30 bg-pomegranate/8 p-3 text-sm font-semibold text-pomegranate">
              {trimmed.slice(1, -1)}
            </p>
          );
        }
        if (trimmed.startsWith("- ")) {
          const items = trimmed.split("\n").filter((line) => line.trim().startsWith("- "));
          return (
            <ul key={index}>
              {items.map((item, i) => (
                <li key={i}>{item.replace(/^-\s*/, "")}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{trimmed}</p>;
      })}
    </div>
  );
}
