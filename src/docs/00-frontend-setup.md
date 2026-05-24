# Prompt 05 — Frontend Setup (Next.js + TypeScript)

Você é um assistente de programação. O back-end do MVP já foi implementado nos prompts anteriores:

- **Prompt 01 (Foundation):** solution estruturada, EF Core + PostgreSQL, tenancy, JWT, health check e _ping.
- **Prompt 02 (Auth):** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/me`.
- **Prompt 03 (Accounts e Categories):** CRUD básico de contas e categorias escopadas por workspace.
- **Prompt 04 (Transactions):** `POST` e `GET` de lançamentos com filtros, isolamento por tenant.

O front-end será desenvolvido em **repositório separado** (`staq-finance-web`), conforme definido no blueprint.

---

## Stack decidida

| Camada | Tecnologia | Justificativa |
|---|---|---|
| Linguagem | **TypeScript** | Tipagem estática, melhor DX e segurança em projetos de longa duração |
| Framework UI | **Next.js 15 (App Router)** | SSR/SSG disponível, roteamento baseado em arquivos, Server Components, futuro-prova |
| Estilização | **Tailwind CSS v4** | Utilitário, produtivo, sem overhead de CSS em bundle |
| Componentes | **shadcn/ui** | Componentes acessíveis baseados em Radix UI + Tailwind, sem lock-in de biblioteca |
| Estado global | **Zustand** | Leve, simples, sem boilerplate; suficiente para o MVP |
| HTTP client | **Axios** | Interceptors para JWT + refresh token automático |
| Formulários | **React Hook Form + Zod** | Validação tipada alinhada aos contratos da API |
| Datas | **date-fns** | Leve, tree-shakeable; formatar e manipular datas (`YYYY-MM-DD`) |
| Ícones | **Lucide React** | Já incluído pelo shadcn/ui |
| Testes | **Jest + Testing Library** | Padrão para projetos Next.js |

> **Observação sobre Server vs. Client Components:**
> - Páginas e layouts públicos (login, register) podem ser Server Components simples.
> - Componentes que usam hooks (Zustand, React Hook Form, `useState`) devem ser marcados com `"use client"`.
> - Chamadas autenticadas à API ASP.NET Core são feitas **no cliente** via Axios (não via Server Actions no MVP), mantendo a separação clara entre front e back.

---

## Estrutura de pastas (sugestão)

```
staq-finance-web/
├── public/
├── src/
│   ├── app/                        ← App Router do Next.js
│   │   ├── (auth)/                 ← grupo de rotas sem layout autenticado
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/            ← grupo de rotas protegidas
│   │   │   ├── layout.tsx          ← layout autenticado (Sidebar, Header)
│   │   │   ├── page.tsx            ← Dashboard
│   │   │   ├── transactions/page.tsx
│   │   │   ├── accounts/page.tsx
│   │   │   └── categories/page.tsx
│   │   ├── layout.tsx              ← root layout (providers: Zustand, etc.)
│   │   └── not-found.tsx
│   ├── api/                        ← cliente Axios + funções de cada recurso
│   ├── components/
│   │   ├── ui/                     ← componentes gerados pelo shadcn/ui
│   │   └── shared/                 ← componentes reutilizáveis (Header, Sidebar, etc.)
│   ├── hooks/                      ← hooks customizados (useAuth, useWorkspace, etc.)
│   ├── store/                      ← Zustand stores (auth)
│   ├── types/                      ← tipos TypeScript (espelham DTOs da API)
│   ├── lib/                        ← utilitários (formatCents, formatDate, cn helper)
│   └── middleware.ts               ← middleware Next.js para proteger rotas autenticadas
├── .env.example
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## Variáveis de ambiente

```env
# .env.example
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

---

## Proteção de rotas

Usar o **middleware do Next.js** (`src/middleware.ts`) para redirecionar para `/login` se não houver token de sessão (verificado via cookie ou header).

- Rotas do grupo `(dashboard)` → requerem autenticação.
- Rotas do grupo `(auth)` → redirecionar para `/` se já autenticado.

---

## Fluxo de autenticação

1. Usuário faz login → API retorna `accessToken` + `refreshToken`.
2. `accessToken` armazenado no **Zustand store** (em memória).
3. `refreshToken` armazenado em **cookie `httpOnly`** (via route handler `app/api/auth/set-cookie/route.ts`) para maior segurança.
4. Axios interceptor anexa `Authorization: Bearer <accessToken>` em toda requisição autenticada.
5. Interceptor de resposta captura `401`, lê o `refreshToken` do cookie e chama `POST /api/auth/refresh` automaticamente antes de redirecionar para login.

---

## Rotas da aplicação

| Rota | Página | Auth? |
|---|---|---|
| `/login` | Login | Não |
| `/register` | Cadastro | Não |
| `/` | Dashboard (resumo) | Sim |
| `/transactions` | Lista de lançamentos + filtros | Sim |
| `/accounts` | Contas | Sim |
| `/categories` | Categorias | Sim |

O `workspaceSlug` do usuário (retornado em `GET /api/me`) deve ser armazenado no Zustand store e usado automaticamente pelo cliente Axios para montar as URLs `/api/workspaces/{slug}/...`.

---

## Tarefa (primeira entrega: fundação do front-end)

1. Analise o estado atual do repositório front-end (se já existir algo).
2. Crie a aplicação com Next.js + TypeScript:
   ```bash
   npx create-next-app@latest staq-finance-web --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
   ```
3. Instale e configure:
   - shadcn/ui (init)
   - Axios
   - Zustand
   - React Hook Form + Zod
   - date-fns
4. Configure o cliente Axios (`src/api/client.ts`) com:
   - `baseURL` lida de `NEXT_PUBLIC_API_BASE_URL`
   - Interceptor de request para injetar `Authorization`
   - Interceptor de response para refresh automático do token
5. Crie o Zustand store de autenticação (`src/store/auth.ts`) com:
   - `accessToken`, `user` (id, email, name)
   - `workspace` (name, slug, currency)
   - Ações: `setSession`, `clearSession`
6. Implemente o `src/middleware.ts` para proteção de rotas.
7. Implemente as páginas de **Login** e **Registro** (`"use client"`) com React Hook Form + Zod, integradas aos endpoints:
   - `POST /api/auth/login`
   - `POST /api/auth/register`
8. Crie o layout autenticado (`(dashboard)/layout.tsx`) com Sidebar e Header mínimos.
9. Crie a página de **Dashboard** mínima que exiba o nome do workspace e uma mensagem de boas-vindas, consumindo `GET /api/me`.
10. Adicione um `README.md` com instruções para rodar local.

### Regras importantes

- **NÃO** implemente Transactions, Accounts ou Categories ainda — foque na fundação.
- Use TypeScript estrito (`strict: true` no `tsconfig.json`).
- Os tipos em `src/types/` devem espelhar os DTOs da API descritos no blueprint (seção 9).
- Marque com `"use client"` apenas os componentes que realmente precisam de interatividade ou hooks.
- Siga o padrão de nomes em inglês para arquivos, componentes e funções.
- O `workspaceSlug` **nunca** deve ser hardcoded; sempre lido do store.

---

## Deploy (Vercel)

- Conectar o repositório `staq-finance-web` à Vercel via GitHub.
- Vercel detecta Next.js automaticamente — zero configuração de build.
- Configurar a variável de ambiente `NEXT_PUBLIC_API_BASE_URL` no painel da Vercel apontando para a URL da API no Railway.
- Deploy automático a cada push na branch `main`.
- Ambientes sugeridos:
  - `main` → produção (domínio `staq-finance.vercel.app` ou domínio customizado)
  - `dev` / PRs → preview automático gerado pela Vercel

> **CORS:** garantir que a API no Railway aceite requisições vindas do domínio da Vercel. Configurar `AllowedOrigins` nas variáveis de ambiente da API.

---

Antes de codar: liste as decisões que você vai tomar (ex.: onde guardar o refreshToken, estrutura de grupos de rotas, organização dos stores) e aguarde confirmação.
