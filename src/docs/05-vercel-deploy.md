# Prompt 05 — Deploy na Vercel

Você é um assistente de programação. O frontend `staq-finance-web` está completo localmente (Prompts 01–04). Agora vamos preparar e publicar na Vercel.

---

## Pré-requisitos

- Repositório `staq-finance-web` no GitHub (separado da API).
- API já publicada no Railway com URL pública disponível.
- Conta na Vercel conectada ao GitHub.

---

## Tarefa

### 1. Verificar build de produção local

```bash
npm run build
```

- Corrigir todos os erros de build (TypeScript, imports quebrados, variáveis de ambiente ausentes).
- Garantir que não há warnings críticos no output do Next.js.

### 2. Variáveis de ambiente

#### Localmente (`.env.local` — não commitar)
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5176
```

#### Produção (configurar no painel da Vercel)
```env
NEXT_PUBLIC_API_BASE_URL=https://<sua-api>.railway.app
```

#### `.env.example` (commitar no repositório)
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

> **Atenção:** variáveis com prefixo `NEXT_PUBLIC_` são expostas no bundle do cliente. Nunca colocar secrets aqui. O único dado sensível (refreshToken) é armazenado em cookie `httpOnly`, nunca em variável de ambiente do cliente.

### 3. Configurar CORS na API (Railway)

A API precisa aceitar requisições vindas do domínio da Vercel. Adicionar a variável de ambiente na API:

```env
AllowedOrigins=https://<seu-projeto>.vercel.app
```

E garantir que o `Program.cs` da API aplica a policy de CORS lendo essa variável.

### 4. Deploy na Vercel

#### Via painel (recomendado para o primeiro deploy)

1. Acessar [vercel.com](https://vercel.com) → **Add New Project**
2. Importar o repositório `staq-finance-web` do GitHub
3. Vercel detecta Next.js automaticamente — **não alterar** as configurações de build
4. Em **Environment Variables**, adicionar `NEXT_PUBLIC_API_BASE_URL` com a URL da API no Railway
5. Clicar em **Deploy**

#### Via CLI (alternativo)

```bash
npm install -g vercel
vercel login
vercel --prod
```

### 5. Verificar o deploy

Após o deploy, validar:

- [ ] `/login` carrega sem erros
- [ ] `/register` carrega sem erros
- [ ] Fluxo completo: register → login → dashboard → accounts → categories → transactions → recurring
- [ ] Refresh token funcionando (recarregar página após login mantém sessão)
- [ ] Console do browser sem erros de CORS
- [ ] Verificar no painel da Vercel se todas as variáveis de ambiente estão configuradas

### 6. Configurar deploy automático

Após o primeiro deploy bem-sucedido:

- `main` → produção automática a cada push
- Pull Requests → preview automático gerado pela Vercel (URL única por PR)

### 7. Domínio customizado (opcional, pós-MVP)

No painel da Vercel → **Domains** → adicionar domínio próprio.
Lembrar de atualizar `AllowedOrigins` na API com o novo domínio.

---

## Checklist final

- [ ] `npm run build` sem erros localmente
- [ ] `.env.example` commitado com valores placeholder
- [ ] `.env.local` no `.gitignore`
- [ ] CORS configurado na API com o domínio da Vercel
- [ ] Variável `NEXT_PUBLIC_API_BASE_URL` configurada na Vercel
- [ ] Deploy realizado e validado end-to-end
- [ ] Deploy automático por push na `main` funcionando
