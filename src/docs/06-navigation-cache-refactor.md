# Prompt 06 — Cache de Dados entre Telas (Navegação Sidebar)

Objetivo: manter dados em cache ao navegar entre telas do dashboard, reduzindo refetch desnecessário e melhorando percepção de performance.

Importante: este documento descreve como refatorar. Nao aplicar mudancas fora do escopo descrito.

---

## Resultado esperado

Ao navegar entre:
- Contas
- Categorias
- Lancamentos
- Recorrencias

os dados devem:
- reaproveitar cache em memoria
- evitar loading completo em navegacao curta
- refazer requisicao apenas quando o dado estiver stale (expirado) ou invalidado por mutacao

---

## Custo e impacto (resumo)

Custo de implementacao:
- Baixo a medio para contas/categorias
- Medio para lancamentos e recorrencias (mais filtros e invalidacoes)

Custo em runtime:
- Baixo consumo adicional de memoria (cache em memoria no cliente)
- Menor carga de rede em navegacoes frequentes

Risco principal:
- Exibir dado levemente desatualizado se staleTime for muito alto

Mitigacao:
- Usar invalidacao em mutacoes
- Definir staleTime moderado

---

## Abordagem recomendada

Usar TanStack Query (React Query) para centralizar:
- cache de consultas
- loading/error states
- invalidacao pos-mutacao

Motivo:
- Projeto ja usa Client Components para telas do dashboard
- Estado local por pagina hoje e descartado a cada unmount
- Query cache persiste entre trocas de rota no ciclo da sessao

---

## Etapa 0 — Ler guias da versao do Next

Antes de codar, consultar documentacao local da versao instalada para confirmar convencoes atuais:
- node_modules/next/dist/docs/

Foco:
- comportamento de App Router
- cache e navegacao em Client Components
- recomendacoes para providers no layout

---

## Etapa 1 — Instalar dependencia

Adicionar pacote:

```bash
npm install @tanstack/react-query
```

Opcional para debug local:

```bash
npm install @tanstack/react-query-devtools
```

---

## Etapa 2 — Criar provider global de query

Criar arquivo:
- src/providers/QueryProvider.tsx

Responsabilidades:
- criar QueryClient unico com useState
- configurar defaults de query/mutation
- envolver children com QueryClientProvider

Configuracao inicial sugerida:
- staleTime: 60_000 (1 min)
- gcTime: 10 * 60_000 (10 min)
- refetchOnWindowFocus: false
- retry: 1

Exemplo base:

```tsx
"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"

export default function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 10 * 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  )

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
```

---

## Etapa 3 — Montar provider no layout raiz

Atualizar:
- src/app/layout.tsx

Acao:
- envolver a arvore principal com QueryProvider
- manter providers existentes (tema, toaster, etc.)

Ordem recomendada:
- providers globais de infra no topo
- UI providers em seguida

---

## Etapa 4 — Padronizar query keys

Criar arquivo:
- src/lib/query-keys.ts

Criar fabrica de keys para evitar divergencia:

```ts
export const queryKeys = {
  accounts: (slug: string) => ["accounts", slug] as const,
  categories: (slug: string) => ["categories", slug] as const,
  transactions: (slug: string, filters: Record<string, unknown>) =>
    ["transactions", slug, filters] as const,
  recurringTransactions: (slug: string) => ["recurring-transactions", slug] as const,
}
```

Regra:
- incluir slug sempre
- em filtros, usar objeto estavel (memoizado) para evitar chaves instaveis

---

## Etapa 5 — Criar hooks por dominio

Criar pasta:
- src/hooks/queries/

Arquivos sugeridos:
- useAccountsQuery.ts
- useCategoriesQuery.ts
- useTransactionsQuery.ts
- useRecurringTransactionsQuery.ts

Cada hook deve:
- ler workspaceSlug (ou receber por parametro)
- usar enabled: Boolean(slug)
- encapsular queryKey + queryFn
- retornar query pronta para UI

Exemplo (contas):

```tsx
import { useQuery } from "@tanstack/react-query"
import { getAccounts } from "@/api/accounts"
import { queryKeys } from "@/lib/query-keys"

export function useAccountsQuery(slug?: string) {
  return useQuery({
    queryKey: slug ? queryKeys.accounts(slug) : ["accounts", "no-slug"],
    queryFn: () => getAccounts(slug as string),
    enabled: Boolean(slug),
  })
}
```

---

## Etapa 6 — Migrar Contas e Categorias (fase 1)

Arquivos:
- src/app/(dashboard)/accounts/page.tsx
- src/app/(dashboard)/categories/page.tsx

Substituir:
- useEffect + useState de listagem

Por:
- useAccountsQuery / useCategoriesQuery

Mutacoes de criacao:
- usar useMutation
- onSuccess:
  - invalidar query correspondente
  - opcionalmente atualizar cache com setQueryData

Exemplo de invalidacao:

```tsx
queryClient.invalidateQueries({ queryKey: queryKeys.accounts(slug) })
```

Comportamento UX desejado:
- voltar para a tela e ver dados imediatamente (cache hit)
- refetch silencioso apenas quando stale

---

## Etapa 7 — Migrar Lancamentos (fase 2)

Arquivo:
- src/app/(dashboard)/transactions/page.tsx

Pontos criticos:
- query depende de filtros
- filtros draft e applied devem continuar separados

Implementacao:
- queryKey inclui slug + filtros aplicados
- queryFn usa getTransactions(slug, filtrosAplicados)
- manter filtros na UI como hoje

Cuidados:
- memoizar objeto de filtros aplicados
- evitar criar novo objeto por render sem necessidade

Mutacao de criacao de lancamento:
- invalidar queries de transactions
- considerar invalidar dashboard se houver cards agregados

---

## Etapa 8 — Migrar Recorrencias (fase 3)

Arquivo:
- src/app/(dashboard)/recurring-transactions/page.tsx

Separar fluxos:
- consulta de recorrencias via useQuery
- acao run recorrencias via useMutation
- criacao de recorrencia via useMutation

Ao concluir run/criacao:
- invalidar recorrencias
- invalidar lancamentos (run pode gerar novos itens)
- invalidar dashboard se houver resumo financeiro

---

## Etapa 9 — Invalidacao cruzada (consistencia)

Definir matriz minima:
- createAccount -> invalida accounts
- createCategory -> invalida categories
- createTransaction -> invalida transactions e dashboard
- createRecurringTransaction -> invalida recurringTransactions
- runRecurringTransactions -> invalida recurringTransactions, transactions e dashboard

Se houver dependencia entre telas, prefira invalidar por dominio antes de invalidar tudo.

---

## Etapa 10 — Otimizacoes de navegacao

1) Prefetch de rotas no menu
- Next Link geralmente prefetch em viewport no desktop
- manter comportamento padrao e validar em mobile

2) Prefetch de dados (opcional)
- no hover/focus de item da sidebar, chamar prefetchQuery da rota alvo
- usar apenas para telas com alta frequencia de acesso

3) keepPreviousData
- em telas com filtro, manter dados anteriores durante troca de filtro para evitar flicker

---

## Etapa 11 — Estados de UI recomendados

Com React Query:
- isPending/isLoading para primeira carga
- isFetching para refetch em background
- error para estado de falha

Regra de UX:
- nao esconder dados existentes durante refetch
- mostrar indicador discreto de atualizacao em background

---

## Etapa 12 — Testes manuais (checklist)

1. Abrir Contas, ir para Categorias, voltar para Contas
2. Verificar se nao aparece loading completo toda vez
3. Criar conta e confirmar atualizacao da lista
4. Abrir Lancamentos com filtro aplicado e navegar para outra tela
5. Voltar e confirmar persistencia do ultimo resultado em cache
6. Executar recorrencias e validar atualizacao em Recorrencias e Lancamentos
7. Recarregar navegador e confirmar comportamento esperado (cache reinicia)

---

## Etapa 13 — Rollout seguro

Ordem de PR sugerida:
1. Infra de QueryProvider + query keys
2. Migracao Contas/Categorias
3. Migracao Lancamentos
4. Migracao Recorrencias
5. Ajustes finos (prefetch e staleTime)

Beneficio:
- reduz risco de regressao
- facilita rollback parcial

---

## Parametros iniciais sugeridos

Valores iniciais por dominio:
- accounts/categories: staleTime 5 min
- transactions: staleTime 30 a 60 s
- recurringTransactions: staleTime 60 s
- dashboard (se houver): staleTime 30 s

Ajustar apos observar uso real.

---

## Criterios de aceite desta refatoracao

- Navegacao entre telas reaproveita cache e evita refetch total em curto intervalo
- Mutacoes invalidam apenas consultas necessarias
- Estados de loading/erro continuam corretos
- Sem quebra de regras de negocio ou contratos de API
- Build, lint e fluxo principal funcionando

---

## Observacoes finais

- Esta refatoracao nao substitui cache HTTP do backend; complementa no cliente.
- Para sessao muito longa, considerar persistencia opcional de cache (apenas se houver necessidade real).
- Evitar staleTime alto em dados de decisao financeira sem invalidacao adequada.
