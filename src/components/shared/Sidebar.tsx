import Link from "next/link"

export default function Sidebar() {
  return (
    <aside className="flex w-56 flex-col border-r bg-white px-4 py-6">
      <div className="mb-8">
        <span className="text-lg font-bold tracking-tight">staq finance</span>
      </div>
      <nav className="flex flex-col gap-1">
        <Link
          href="/"
          className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted transition-colors"
        >
          Dashboard
        </Link>
        <Link
          href="/accounts"
          className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted transition-colors"
        >
          Contas
        </Link>
        <Link
          href="/categories"
          className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted transition-colors"
        >
          Categorias
        </Link>
        <Link
          href="/transactions"
          className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted transition-colors"
        >
          Lançamentos
        </Link>
      </nav>
    </aside>
  )
}
