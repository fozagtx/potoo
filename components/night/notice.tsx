import { cn } from "@/lib/utils"

export function Notice({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-tile p-5", className)}>
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-[15px] text-muted">{children}</div>}
    </div>
  )
}
