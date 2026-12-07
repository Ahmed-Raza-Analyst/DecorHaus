import { Compass, Box, Palette, HardHat, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  compass: Compass,
  box: Box,
  palette: Palette,
  "hard-hat": HardHat,
};

export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? Compass;
  return <Icon className={className} aria-hidden="true" />;
}
