"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Wallet, Tags, ReceiptText, Repeat2 } from "lucide-react"
import { cn } from "@/lib/utils"

const navGroups = [
  {
    label: "Visão geral",
    items: [
      {
        href: "/",
        label: "Dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Operação",
    items: [
      {
        href: "/accounts",
        label: "Contas",
        icon: Wallet,
      },
      {
        href: "/categories",
        label: "Categorias",
        icon: Tags,
      },
      {
        href: "/transactions",
        label: "Lançamentos",
        icon: ReceiptText,
      },
      {
        href: "/recurring-transactions",
        label: "Recorrências",
        icon: Repeat2,
      },
    ],
  },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-full border-b border-sidebar-border bg-sidebar/90 px-4 py-4 md:w-72 md:border-r md:border-b-0 md:px-5 md:py-6">
      <div className="mb-4 flex items-center justify-between md:mb-8 md:block">
        <div>
          <p className="font-heading text-lg font-semibold tracking-tight text-sidebar-foreground">
            staq finance
          </p>
          <p className="text-xs text-muted-foreground">Controle financeiro inteligente</p>
        </div>
      </div>

      <nav className="flex gap-3 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
        {navGroups.map((group) => (
          <div key={group.label} className="min-w-max md:min-w-0">
            <p className="mb-2 hidden px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase md:block">
              {group.label}
            </p>
            <div className="flex items-center gap-2 md:flex-col md:items-stretch">
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href)

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                      isActive
                        ? "border-sidebar-primary/30 bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                        : "border-transparent text-sidebar-foreground hover:border-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  )
}
