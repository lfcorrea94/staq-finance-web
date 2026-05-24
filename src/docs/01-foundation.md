# Prompt 01 — Foundation (setup + autenticação + dashboard mínimo)

Você é um assistente de programação. Vamos iniciar o frontend do projeto **staq-finance-web**, que consome a API ASP.NET Core já implementada.

---

## Contexto da API

### Endpoints utilizados neste prompt

#### `POST /api/auth/register`
```json
// Request
{
  "email": "user@example.com",
  "password": "Abc12345",
  "displayName": "João Silva",
  "workspaceName": "Meu Orçamento"
}
// Response 201
{
  "userId": "uuid",
  "email": "user@example.com",
  "displayName": "João Silva",
  "workspace": { "name": "Meu Orçamento", "slug": "meu-orcamento", "currency": "BRL" }
}
// Erros: 400 (validação), 409 (e-mail já cadastrado)
```

#### `POST /api/auth/login`
```json
// Request
{ "email": "user@example.com", "password": "Abc12345" }
// Response 200
{ "accessToken": "eyJ...", "expiresIn": 3600, "refreshToken": "..." }
// Erros: 400, 401
```

#### `POST /api/auth/refresh`
```json
// Request
{ "token": "<refreshToken>" }
// Response 200 — mesma estrutura do login
// Erros: 400, 401
```

#### `GET /api/me` *(autenticado)*
```json
// Response 200
{
  "userId": "uuid",
  "email": "user@example.com",
  "displayName": "João Silva",
  "createdAt": "2026-01-01T00:00:00Z",
  "workspace": { "name": "Meu Orçamento", "slug": "meu-orcamento", "currency": "BRL" }
}
// Erros: 401, 404
```

---

## Stack

- **Next.js 15** (App Router, `src/` dir)
- **TypeScript** (`strict: true`)
- **Tailwind CSS v4**
- **shadcn/ui** (Radix UI + Tailwind)
- **Zustand** — estado global de autenticação
- **Axios** — cliente HTTP com interceptors
- **React Hook Form + Zod** — formulários e validação
- **date-fns** — formatação de datas
- **Jest + Testing Library** — testes

---

## Tarefa

### 1. Criar o projeto

```bash
npx create-next-app@latest staq-finance-web \
  --typescript --tailwind --eslint --app --src-dir \
  --import-alias "@/*"
```

### 2. Instalar dependências

```bash
npm install axios zustand react-hook-form zod @hookform/resolvers date-fns
npx shadcn@latest init
npx shadcn@latest add button input label card form
```

### 3. Estrutura de pastas esperada

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx          ← layout com Sidebar e Header
│   │   └── page.tsx            ← Dashboard
│   ├── layout.tsx              ← root layout (StoreProvider, etc.)
│   └── not-found.tsx
├── api/
│   ├── client.ts               ← instância Axios configurada
│   └── auth.ts                 ← funções: login, register, refresh, getMe
├── components/
│   ├── ui/                     ← gerado pelo shadcn/ui
│   └── shared/
│       ├── Header.tsx
│       └── Sidebar.tsx
├── hooks/
│   └── useAuth.ts
├── store/
│   └── auth.ts                 ← Zustand store
├── types/
│   └── auth.ts                 ← tipos: LoginRequest, RegisterRequest, AuthResponse, MeResponse
├── lib/
│   └── utils.ts                ← cn helper (gerado pelo shadcn) + outros utilitários
└── middleware.ts
```

### 4. Cliente Axios (`src/api/client.ts`)

- `baseURL` lida de `process.env.NEXT_PUBLIC_API_BASE_URL`
- Header padrão: `Content-Type: application/json`
- **Interceptor de request:** injeta `Authorization: Bearer <accessToken>` lido do Zustand store
- **Interceptor de response:** ao receber `401`, tenta `POST /api/auth/refresh` com o `refreshToken` do cookie; se bem-sucedido, atualiza o store e re-tenta a request original; se falhar, chama `clearSession()` e redireciona para `/login`

### 5. Zustand store (`src/store/auth.ts`)

```typescript
interface AuthState {
  accessToken: string | null
  user: {
	userId: string
	email: string
	displayName: string
  } | null
  workspace: {
	name: string
	slug: string
	currency: string
  } | null
  setSession: (token: string, user: AuthState['user'], workspace: AuthState['workspace']) => void
  clearSession: () => void
}
```

- Persistir `accessToken` em memória apenas (não em `localStorage`)
- `refreshToken` armazenado em **cookie `httpOnly`** via route handler `src/app/api/auth/set-cookie/route.ts`

### 6. Middleware Next.js (`src/middleware.ts`)

- Proteger todas as rotas do grupo `(dashboard)` — verificar presença do cookie de sessão
- Redirecionar para `/login` se não autenticado
- Redirecionar para `/` se já autenticado e tentar acessar `/login` ou `/register`
- Usar `matcher` para evitar interceptar rotas estáticas e de API interna

### 7. Páginas de autenticação

#### Login (`src/app/(auth)/login/page.tsx`)
- `"use client"`
- Formulário com React Hook Form + Zod
- Schema Zod: `email` (string, email), `password` (string, min 1)
- Ao submeter: chama `POST /api/auth/login` → salva `accessToken` no store → salva `refreshToken` no cookie via route handler → chama `GET /api/me` → salva user + workspace no store → redireciona para `/`
- Exibir erro genérico para `401`, erro de validação para `400`
- Link para `/register`

#### Register (`src/app/(auth)/register/page.tsx`)
- `"use client"`
- Schema Zod:
  - `email`: string, email válido, máx 254 chars
  - `password`: string, mín 8 chars, ao menos 1 maiúscula + 1 minúscula + 1 número
  - `displayName`: string, 1–100 chars
  - `workspaceName`: string, 2–80 chars
- Ao submeter: chama `POST /api/auth/register` → em caso de sucesso, redirecionar para `/login` com mensagem de sucesso
- Exibir erro para `409` (e-mail já cadastrado) e `400`
- Link para `/login`

### 8. Layout autenticado (`src/app/(dashboard)/layout.tsx`)

- Servidor component que envolve as páginas do dashboard
- Inclui `<Sidebar>` e `<Header>` mínimos (só estrutura, sem links para módulos ainda)
- `Header` deve exibir o nome do usuário e botão de logout
- Logout: chama `clearSession()` no store + apaga cookie + redireciona para `/login`

### 9. Dashboard (`src/app/(dashboard)/page.tsx`)

- `"use client"`
- Na montagem, chama `GET /api/me` para hidratar o store (caso o usuário recarregue a página)
- Exibe: "Olá, {displayName}" e o nome do workspace
- Exibir estado de loading enquanto busca os dados

### 10. Tipos (`src/types/auth.ts`)

Criar interfaces TypeScript alinhadas com os contratos da API:

```typescript
export interface LoginRequest { email: string; password: string }
export interface RegisterRequest { email: string; password: string; displayName: string; workspaceName: string }
export interface AuthResponse { accessToken: string; expiresIn: number; refreshToken: string }
export interface WorkspaceInfo { name: string; slug: string; currency: string }
export interface MeResponse {
  userId: string; email: string; displayName: string; createdAt: string; workspace: WorkspaceInfo
}
export interface RegisterResponse {
  userId: string; email: string; displayName: string; workspace: WorkspaceInfo
}
```

### 11. Variáveis de ambiente

```env
# .env.local
NEXT_PUBLIC_API_BASE_URL=http://localhost:5176
```

```env
# .env.example (commitar no repositório)
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

### 12. README.md

Incluir instruções para:
- Pré-requisitos (Node 20+, API rodando)
- `npm install`
- Configurar `.env.local`
- `npm run dev`

---

## Regras importantes

- **NÃO** implemente Accounts, Categories, Transactions ou Recurring ainda.
- Marque com `"use client"` apenas componentes que usam hooks ou interatividade.
- TypeScript estrito — sem `any` explícito.
- Nomes de arquivos e componentes em inglês.
- `workspaceSlug` nunca hardcoded — sempre lido do store.

Antes de codar: liste as decisões que vai tomar (estrutura de cookies, organização dos interceptors, hidratação do store no reload) e aguarde confirmação.
