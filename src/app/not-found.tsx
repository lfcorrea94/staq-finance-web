export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 text-center shadow-lg">
        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">Erro 404</p>
        <h1 className="mt-3 text-4xl font-semibold">Página não encontrada</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          O endereço acessado não existe ou foi movido.
        </p>
      </div>
    </div>
  )
}
