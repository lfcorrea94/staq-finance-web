# Prompt 03 — Transactions (listagem + filtros + criação)

Você é um assistente de programação. Os prompts anteriores já foram implementados:
- **Prompt 01:** foundation, autenticação, dashboard.
- **Prompt 02:** páginas de Accounts e Categories com listagem e criação.

---

## Contexto da API

### Endpoints utilizados neste prompt

#### `GET /api/workspaces/{slug}/transactions`
Query string (todos opcionais):

| Parâmetro    | Tipo   | Descrição                                      |
|--------------|--------|------------------------------------------------|
| `from`       | string | Data inicial no formato `YYYY-MM-DD`           |
| `to`         | string | Data final no formato `YYYY-MM-DD`             |
| `accountId`  | string | UUID da conta                                  |
| `categoryId` | string | UUID da categoria                              |
| `type`       | number | `1` = Income, `2` = Expense                    |

```json
// Response 200 — ordenado por Date DESC
[
  {
	"id": "uuid",
	"accountId": "uuid",
	"categoryId": "uuid | null",
	"date": "2025-07-10",
	"description": "Supermercado",
	"type": 2,
	"amountCents": 15000,
	"createdAt": "2025-07-10T18:00:00Z"
  }
]
// Erros: 401, 403, 404
```

#### `POST /api/workspaces/{slug}/transactions`
```json
// Request
{
  "accountId": "uuid",
  "categoryId": "uuid",   // opcional — omitir ou null para "Sem categoria"
  "date": "2025-07-10",
  "description": "Supermercado",
  "type": 2,
  "amountCents": 15000
}
// Response 201
{
  "id": "uuid",
  "accountId": "uuid",
  "categoryId": "uuid | null",
  "date": "2025-07-10",
  "description": "Supermercado",
  "type": 2,
  "amountCents": 15000,
  "createdAt": "2025-07-10T18:00:00Z"
}
// Erros: 400 (validação), 401, 403, 404 (accountId ou categoryId não encontrados no tenant)
```

---

## Tipos a adicionar (`src/types/transaction.ts`)

```typescript
export type TransactionType = 1 | 2  // 1 = Income, 2 = Expense

export interface TransactionResponse {
  id: string
  accountId: string
  categoryId: string | null
  date: string            // "YYYY-MM-DD"
  description: string
  type: TransactionType
  amountCents: number
  createdAt: string
}

export interface CreateTransactionRequest {
  accountId: string
  categoryId?: string | null
  date: string
  description: string
  type: TransactionType
  amountCents: number
}

export interface TransactionFilters {
  from?: string
  to?: string
  accountId?: string
  categoryId?: string
  type?: TransactionType
}
```

---

## Funções de API a adicionar (`src/api/transactions.ts`)

- `getTransactions(slug: string, filters?: TransactionFilters): Promise<TransactionResponse[]>`
- `createTransaction(slug: string, data: CreateTransactionRequest): Promise<TransactionResponse>`

---

## Tarefa

### 1. Adicionar link na Sidebar

Adicionar link para `/transactions` — Lançamentos.

### 2. Utilitário de formatação (`src/lib/money.ts`)

```typescript
// Converte centavos para string formatada em BRL
// Ex: 15000 → "R$ 150,00"
export function formatCents(cents: number, currency = 'BRL'): string
```

### 3. Página de Transactions (`src/app/(dashboard)/transactions/page.tsx`)

- `"use client"`
- Ao montar, busca contas e categorias (necessárias para o formulário e os filtros) em paralelo com `Promise.all`
- Busca lançamentos com os filtros ativos
- Estado de loading

#### 3.1. Painel de filtros

Exibir acima da tabela, com os campos:
- **Período:** dois inputs `date` (`from` e `to`)
- **Conta:** `<Select>` com as contas do workspace (opção "Todas as contas" sem valor)
- **Categoria:** `<Select>` com as categorias (opção "Todas as categorias" + "Sem categoria" com valor especial)
- **Tipo:** `<Select>` com opções: Todos / Receita / Despesa
- Botão **Filtrar** — aplica os filtros e re-busca
- Botão **Limpar** — reseta filtros e re-busca

#### 3.2. Tabela de lançamentos

Colunas: **Data** | **Descrição** | **Conta** | **Categoria** | **Tipo** | **Valor**

- Data: formatada com `date-fns` (`dd/MM/yyyy`)
- Tipo: badge colorido (verde = Receita, vermelho = Despesa)
- Valor: formatado com `formatCents`, colorido conforme tipo
- Categoria nula: exibir "Sem categoria" em texto secundário
- Lista vazia: exibir mensagem "Nenhum lançamento encontrado."

#### 3.3. Botão "Novo lançamento"

Abre um **Dialog** com formulário de criação:

- React Hook Form + Zod
- Schema Zod:
  - `accountId`: string UUID, obrigatório
  - `categoryId`: string UUID, opcional (null = sem categoria)
  - `date`: string `YYYY-MM-DD`, obrigatório
  - `description`: string, 1–255 chars, obrigatório
  - `type`: `1 | 2`, obrigatório
  - `amountCents`: number inteiro > 0, obrigatório
- Campos do formulário:
  - `<Select>` de conta (obrigatório)
  - `<Select>` de categoria (opcional — incluir opção "Sem categoria")
  - Input de data (type="date")
  - Input de descrição
  - `<Select>` de tipo: Receita / Despesa
  - Input de valor em **reais** (ex: `150,00`) — converter para centavos antes de enviar (`Math.round(valor * 100)`)
- Ao submeter: chama `POST /api/workspaces/{slug}/transactions`
  - Sucesso: fecha dialog, atualiza lista, exibe toast
  - Erro `404`: exibir "Conta ou categoria não encontrada."
  - Erro `400`: exibir erros de validação

### 4. Instalar componentes shadcn/ui necessários

```bash
npx shadcn@latest add select badge
```

---

## Regras importantes

- **NÃO** implemente Recurring Transactions ainda.
- O `workspaceSlug` é sempre lido do Zustand store.
- Contas e categorias carregadas para o formulário/filtros devem vir do estado local da página (não de um store global).
- O valor monetário no formulário é inserido em reais (ex: `150,00`) e convertido para centavos antes do envio.
- Tratar todos os estados: loading, erro de rede, lista vazia.
- TypeScript estrito — sem `any`.
