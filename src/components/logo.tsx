import { cn } from "@/lib/utils";

export function Logo({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="DécorHaus kashi star logo"
      className={cn("shrink-0", className)}
    >
      <rect width="64" height="64" rx="15" fill="#1F4FA8" />
      <path
        d="M32 8 37.6 21.4 51 16.2 45.8 29.6 59 32 45.8 34.4 51 47.8 37.6 42.6 32 56 26.4 42.6 13 47.8 18.2 34.4 5 32 18.2 29.6 13 16.2 26.4 21.4Z"
        fill="#FFFFFF"
      />
      <circle cx="32" cy="32" r="6.4" fill="#E2533F" />
      <circle cx="32" cy="32" r="2.6" fill="#FFFFFF" />
    </svg>
  );
}
