# Prompts Frontend — Ordem de Execução

Sequência de prompts para implementar o frontend do **staq-finance-web** (Next.js 15 + TypeScript).

> Pré-requisito: o back-end (`staq-finance`) deve estar rodando localmente antes de iniciar.
> Documentação da API: `../API.md`
> Blueprint geral: `../mvp-blueprint-ptbr.md`

## Execução

1. `01-foundation.md` — Setup do projeto, configuração do Axios + Zustand, fluxo de autenticação (login/register), middleware de proteção de rotas e Dashboard mínimo
2. `02-accounts-categories.md` — Páginas de Contas e Categorias (listagem + criação)
3. `03-transactions.md` — Página de Lançamentos com listagem, filtros e criação
4. `04-recurring-transactions.md` — Página de Recorrências (listagem, criação e execução manual)
5. `05-vercel-deploy.md` — Build de produção, variáveis de ambiente e deploy na Vercel
