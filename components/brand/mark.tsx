import { cn } from "@/lib/utils"

/** Potoo's mark: the bird's two huge night eyes and small beak. */
export function Mark({ className, color }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("inline-block", className)} aria-hidden="true">
      <path d="M50 8C22 8 8 28 8 56c0 24 18 38 42 38s42-14 42-38C92 28 78 8 50 8z" fill={color ?? "#111110"} />
      <circle cx="30" cy="46" r="18" fill="#FFC81E" />
      <circle cx="70" cy="46" r="18" fill="#FFC81E" />
      <circle cx="32" cy="47" r="9" fill="#111110" />
      <circle cx="68" cy="47" r="9" fill="#111110" />
      <path d="M42 66h16l-8 10z" fill="#FFC81E" />
    </svg>
  )
}
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-[0.22em] font-display font-semibold tracking-tight", className)}>
      <Mark className="size-[1.05em]" />
      Potoo
    </span>
  )
}
