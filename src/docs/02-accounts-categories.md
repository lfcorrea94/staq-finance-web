# Prompt 02 — Accounts e Categories (listagem + criação)

Você é um assistente de programação. O Prompt 01 (foundation) já foi implementado:
- Projeto Next.js 15 configurado com Tailwind, shadcn/ui, Zustand, Axios e React Hook Form + Zod.
- Fluxo de autenticação (login, register, refresh token) funcionando.
- Middleware de proteção de rotas.
- Dashboard mínimo com dados do usuário e workspace.

---

## Contexto da API

### Endpoints utilizados neste prompt

Todos os endpoints abaixo exigem `Authorization: Bearer {accessToken}` e que o usuário seja membro do workspace. O `workspaceSlug` é sempre lido do Zustand store.

#### `GET /api/workspaces/{slug}/accounts`
```json
// Response 200
[
  { "id": "uuid", "name": "string", "createdAt": "2026-01-01T00:00:00Z" }
]
// Erros: 401, 403, 404
```

#### `POST /api/workspaces/{slug}/accounts`
```json
// Request
{ "name": "string" }
// Response 201
{ "id": "uuid", "name": "string", "createdAt": "2026-01-01T00:00:00Z" }
// Erros: 400 (validação), 401, 403, 404, 409 (nome duplicado no workspace)
```

#### `GET /api/workspaces/{slug}/categories`
```json
// Response 200
[
  { "id": "uuid", "name": "string", "createdAt": "2026-01-01T00:00:00Z" }
]
// Erros: 401, 403, 404
```

#### `POST /api/workspaces/{slug}/categories`
```json
// Request
{ "name": "string" }
// Response 201
{ "id": "uuid", "name": "string", "createdAt": "2026-01-01T00:00:00Z" }
// Erros: 400 (validação), 401, 403, 404, 409 (nome duplicado no workspace)
```

---

## Tipos a adicionar (`src/types/`)

```typescript
// src/types/account.ts
export interface AccountResponse { id: string; name: string; createdAt: string }
export interface CreateAccountRequest { name: string }

// src/types/category.ts
export interface CategoryResponse { id: string; name: string; createdAt: string }
export interface CreateCategoryRequest { name: string }
```

---

## Funções de API a adicionar

```
src/api/
├── accounts.ts    ← getAccounts(slug), createAccount(slug, data)
└── categories.ts  ← getCategories(slug), createCategory(slug, data)
```

Usar o cliente Axios configurado no Prompt 01. O `slug` é sempre passado como parâmetro, nunca hardcoded.

---

## Tarefa

### 1. Adicionar links na Sidebar

Adicionar links de navegação na `<Sidebar>` existente para:
- `/accounts` — Contas
- `/categories` — Categorias

### 2. Página de Contas (`src/app/(dashboard)/accounts/page.tsx`)

- `"use client"`
- Ao montar, busca `GET /api/workspaces/{slug}/accounts`
- Exibe lista de contas em uma tabela (shadcn/ui `Table`) com colunas: **Nome** e **Criado em** (formatado com `date-fns`)
- Lista vazia: exibir mensagem "Nenhuma conta cadastrada."
- Estado de loading enquanto busca
- Botão "Nova conta" que abre um **Dialog** (shadcn/ui) com formulário de criação

#### Formulário de criação (dentro do Dialog)
- React Hook Form + Zod
- Schema: `name` — string, 1–100 chars, obrigatório
- Ao submeter: chama `POST /api/workspaces/{slug}/accounts`
  - Sucesso: fecha dialog, atualiza lista sem recarregar a página, exibe toast de sucesso
  - Erro `409`: exibir mensagem "Já existe uma conta com esse nome."
  - Erro `400`: exibir erros de validação
- Botão de submit com loading state

### 3. Página de Categorias (`src/app/(dashboard)/categories/page.tsx`)

- Mesma estrutura da página de Contas
- Schema Zod: `name` — string, 1–100 chars, obrigatório
- Mensagem de lista vazia: "Nenhuma categoria cadastrada."
- Toast de sucesso ao criar
- Erro `409`: "Já existe uma categoria com esse nome."

### 4. Componente reutilizável `<NameForm>`

Accounts e Categories têm formulários idênticos (apenas o campo `name`). Criar um componente reutilizável:

```
src/components/shared/NameForm.tsx
```

- Recebe `onSubmit: (name: string) => Promise<void>` e `isLoading: boolean`
- Usado internamente por ambas as páginas

### 5. Instalar componentes shadcn/ui necessários

```bash
npx shadcn@latest add table dialog toast
```

---

## Regras importantes

- **NÃO** implemente Transactions ou Recurring ainda.
- Sem paginação no MVP — listar tudo.
- O `workspaceSlug` é sempre lido do Zustand store (`useAuthStore`).
- Tratar todos os estados: loading, erro de rede, lista vazia, sucesso.
- TypeScript estrito — sem `any`.
- Nomes de arquivos e componentes em inglês.
