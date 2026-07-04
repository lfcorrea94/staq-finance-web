import type { ReactNode } from "react"
import { AlertTriangle, Inbox, LoaderCircle } from "lucide-react"
import { cn } from "@/lib/utils"

type DataStateVariant = "loading" | "error" | "empty"

interface DataStateProps {
  variant: DataStateVariant
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export default function DataState({
  variant,
  title,
  description,
  action,
  className,
}: DataStateProps) {
  const icon =
    variant === "loading" ? (
      <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
    ) : variant === "error" ? (
      <AlertTriangle className="size-5 text-destructive" aria-hidden="true" />
    ) : (
      <Inbox className="size-5 text-primary/80" aria-hidden="true" />
    )

  return (
    <div
      className={cn(
        "rounded-xl border border-border/80 bg-muted/35 px-4 py-5",
        className
      )}
      role={variant === "error" ? "alert" : undefined}
      aria-live={variant === "error" ? "polite" : undefined}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-card p-2 shadow-sm">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          ) : null}
          {variant === "loading" ? (
            <div className="mt-3 space-y-2">
              <div className="data-skeleton h-2 w-11/12" />
              <div className="data-skeleton h-2 w-8/12" />
            </div>
          ) : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
    </div>
  )
}
