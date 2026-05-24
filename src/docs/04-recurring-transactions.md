# Prompt 04 — Recurring Transactions (listagem + criação + execução manual)

Você é um assistente de programação. Os prompts anteriores já foram implementados:
- **Prompt 01:** foundation, autenticação, dashboard.
- **Prompt 02:** páginas de Accounts e Categories.
- **Prompt 03:** página de Transactions com filtros e criação.

---

## Contexto da API

### Endpoints utilizados neste prompt

#### `GET /api/workspaces/{slug}/recurring-transactions`
```json
// Response 200
[
  {
	"id": "uuid",
	"accountId": "uuid",
	"categoryId": "uuid | null",
	"description": "Aluguel",
	"type": 2,
	"amountCents": 150000,
	"startDate": "2025-01-01",
	"endDate": "2025-12-31",   // null = sem fim
	"frequency": 1,             // 1 = Monthly, 2 = Weekly
	"interval": 1,
	"nextRunOn": "2025-08-01",
	"isActive": true,
	"createdAt": "2025-01-01T00:00:00Z"
  }
]
// Erros: 401, 403, 404
```

#### `POST /api/workspaces/{slug}/recurring-transactions`
```json
// Request
{
  "accountId": "uuid",
  "categoryId": "uuid",   // opcional
  "description": "Aluguel",
  "type": 2,
  "amountCents": 150000,
  "startDate": "2025-01-01",
  "endDate": "2025-12-31",   // opcional
  "frequency": 1,             // 1 = Monthly, 2 = Weekly
  "interval": 1               // >= 1
}
// Response 201 — mesma estrutura do GET
// Erros: 400, 401, 403, 404 (accountId ou categoryId não encontrados no tenant)
```

#### `POST /api/workspaces/{slug}/recurring-transactions/run?until=YYYY-MM-DD`
- Materializa lançamentos pendentes até a data `until` para todas as recorrências ativas.
- Idempotente — pode ser chamado múltiplas vezes sem duplicar lançamentos.
```json
// Response 200
{
  "generatedCount": 3   // número de lançamentos criados nesta execução
}
// Erros: 400 (until inválido ou ausente), 401, 403, 404
```

---

## Tipos a adicionar (`src/types/recurring-transaction.ts`)

```typescript
export type Frequency = 1 | 2  // 1 = Monthly, 2 = Weekly

export interface RecurringTransactionResponse {
  id: string
  accountId: string
  categoryId: string | null
  description: string
  type: TransactionType          // importar de types/transaction.ts
  amountCents: number
  startDate: string              // "YYYY-MM-DD"
  endDate: string | null
  frequency: Frequency
  interval: number
  nextRunOn: string
  isActive: boolean
  createdAt: string
}

export interface CreateRecurringTransactionRequest {
  accountId: string
  categoryId?: string | null
  description: string
  type: TransactionType
  amountCents: number
  startDate: string
  endDate?: string | null
  frequency: Frequency
  interval: number
}

export interface RunRecurringTransactionsResponse {
  generatedCount: number
}
```

---

## Funções de API a adicionar (`src/api/recurring-transactions.ts`)

- `getRecurringTransactions(slug: string): Promise<RecurringTransactionResponse[]>`
- `createRecurringTransaction(slug: string, data: CreateRecurringTransactionRequest): Promise<RecurringTransactionResponse>`
- `runRecurringTransactions(slug: string, until: string): Promise<RunRecurringTransactionsResponse>`

---

## Tarefa

### 1. Adicionar link na Sidebar

Adicionar link para `/recurring-transactions` — Recorrências.

### 2. Página de Recorrências (`src/app/(dashboard)/recurring-transactions/page.tsx`)

- `"use client"`
- Ao montar:
  1. Chama `POST /api/workspaces/{slug}/recurring-transactions/run?until=<hoje>` silenciosamente para materializar lançamentos pendentes
  2. Busca a lista de recorrências com `GET`
- Estado de loading

#### 2.1. Botão "Executar recorrências"

- Abre um **Dialog** de confirmação com um campo de data (`until`) pré-preenchido com a data de hoje
- Ao confirmar: chama `POST .../run?until=<data>`, exibe toast com o resultado: "X lançamento(s) gerado(s)." ou "Nenhum lançamento pendente."
- Botão com loading state durante a execução

#### 2.2. Tabela de recorrências

Colunas: **Descrição** | **Conta** | **Categoria** | **Tipo** | **Valor** | **Frequência** | **Próxima execução** | **Ativa**

- Tipo: badge colorido (verde = Receita, vermelho = Despesa)
- Valor: formatado com `formatCents`
- Frequência: exibir como texto ("Mensal", "Semanal") + intervalo ("a cada 2 meses")
- Próxima execução: formatada com `date-fns`
- Ativa: badge (ativo / inativo)
- Categoria nula: exibir "Sem categoria"
- Lista vazia: "Nenhuma recorrência cadastrada."

#### 2.3. Botão "Nova recorrência"

Abre um **Dialog** com formulário de criação:

- React Hook Form + Zod
- Schema Zod:
  - `accountId`: string UUID, obrigatório
  - `categoryId`: string UUID, opcional
  - `description`: string, 1–255 chars, obrigatório
  - `type`: `1 | 2`, obrigatório
  - `amountCents`: number > 0 (inserido em reais, convertido para centavos)
  - `startDate`: string `YYYY-MM-DD`, obrigatório
  - `endDate`: string `YYYY-MM-DD`, opcional — se informado, deve ser >= `startDate`
  - `frequency`: `1 | 2`, obrigatório
  - `interval`: number >= 1, obrigatório
- Campos do formulário:
  - `<Select>` de conta (obrigatório)
  - `<Select>` de categoria (opcional)
  - Input de descrição
  - `<Select>` de tipo: Receita / Despesa
  - Input de valor em reais
  - Input de data de início
  - Input de data de fim (opcional)
  - `<Select>` de frequência: Mensal / Semanal
  - Input numérico de intervalo (padrão: 1)
- Ao submeter: chama `POST /api/workspaces/{slug}/recurring-transactions`
  - Sucesso: fecha dialog, atualiza lista, exibe toast
  - Erro `404`: "Conta ou categoria não encontrada."
  - Erro `400`: exibir erros de validação

---

## Regras importantes

- O `workspaceSlug` é sempre lido do Zustand store.
- O endpoint `run` é chamado silenciosamente na montagem da página — não bloquear a UI caso falhe.
- Contas e categorias carregadas para o formulário vêm de `GET /accounts` e `GET /categories` localmente.
- O valor monetário é inserido em reais e convertido para centavos antes do envio.
- TypeScript estrito — sem `any`.
