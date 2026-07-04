# Prompt 05A — Redesign UX/UI (Pré-Deploy)

Você é um assistente de programação especialista em UX e UI para produtos SaaS financeiros.
Seu objetivo é transformar o frontend atual do projeto `staq-finance-web` (hoje muito cru, preto e branco) em uma interface moderna, clara, confiável e com personalidade visual, sem quebrar regras de negócio existentes.

---

## Contexto do sistema

- Stack: Next.js 15 + TypeScript + Tailwind + componentes em `src/components/ui`.
- Estrutura principal já pronta:
  - Auth: login e registro
  - Dashboard
  - Contas
  - Categorias
  - Lançamentos
  - Lançamentos recorrentes
- API, autenticação e fluxo de dados já funcionam.

Importante: este trabalho e sobre UX/UI e qualidade de experiencia. Nao alterar contratos da API nem regras de negocio sem necessidade.

---

## Objetivo principal

Aplicar um redesign completo da interface com base em boas praticas de UX, priorizando:

1. Clareza de informacao
2. Hierarquia visual forte
3. Melhor legibilidade
4. Feedback de estado (loading, vazio, erro, sucesso)
5. Consistencia entre telas e componentes
6. Responsividade real (mobile, tablet e desktop)
7. Acessibilidade WCAG AA

---

## Direcao visual obrigatoria

Nao entregue um layout generico. Defina uma direcao visual clara e consistente:

- Estilo: SaaS financeiro profissional, amigavel e confiavel
- Paleta: base clara (nao monocromatica), com contraste alto e 1 cor de destaque principal
- Evitar: visual totalmente preto e branco; excesso de cinza sem contraste
- Tipografia: usar fonte expressiva para titulos e outra para corpo (nao usar stack padrao do browser)
- Espacamento: seguir grid de 8px e ritmo vertical consistente
- Bordas/sombras: suaves, com profundidade discreta
- Movimento: animacoes curtas e funcionais (entrada de cards, hover, transicoes de modal)

Sugestao de caminho visual:

- Primaria: azul petroleo
- Secundaria: verde esmeralda
- Neutros quentes para fundo e superfícies
- Cor de alerta e sucesso com contraste adequado

---

## Escopo de melhoria por area

### 1. Fundacao visual (Design Tokens)

- Revisar `src/app/globals.css` para criar tokens de:
  - Cores (background, foreground, card, border, primary, secondary, muted, success, warning, danger)
  - Tipografia (tamanho, peso, altura de linha)
  - Radius, spacing, sombras
- Garantir consistencia dos tokens em toda a aplicacao.

### 2. Layout principal (Sidebar + Header + Conteudo)

- Melhorar hierarquia de navegacao da sidebar:
  - item ativo mais evidente
  - hover e foco acessiveis
  - grupos logicos de menu
- Header com contexto da pagina (titulo, subtitulo curto, acoes primarias).
- Conteudo com largura e respiro adequados por breakpoint.

### 3. Paginas de autenticacao (`/login` e `/register`)

- Melhorar primeira impressao (composicao, card, mensagem de valor)
- Formularios com:
  - labels claras
  - ajuda de validacao
  - estados de erro visiveis
  - loading em submit
- Tornar fluxo visualmente acolhedor e profissional.

### 4. Paginas de dados (Contas, Categorias, Lançamentos, Recorrentes)

- Melhorar tabelas/listagens:
  - cabecalho claro
  - leitura escaneavel
  - alinhamento de valores monetarios
  - espaco entre linhas adequado
- Incluir estados:
  - vazio com CTA
  - carregando com skeleton
  - erro com opcao de tentar novamente
- Dialogs e forms com melhor estrutura visual, agrupamento de campos e feedback apos salvar.

### 5. Dashboard

- Criar cards de resumo com hierarquia forte (valor principal + variacao + contexto)
- Melhorar contraste e leitura dos numeros
- Definir ordem de informacoes por prioridade de decisao

---

## Regras de UX obrigatorias

1. Nao depender apenas de cor para transmitir estado (usar icone/texto quando necessario)
2. Todo elemento interativo deve ter estado hover, focus e disabled
3. Focus visivel para navegacao por teclado
4. Contraste minimo AA para textos e controles
5. Acoes destrutivas devem pedir confirmacao
6. Mensagens de erro devem ser especificas e acionaveis
7. Reduzir carga cognitiva: menos ruido visual, mais prioridade ao que importa

---

## Requisitos tecnicos

- Manter arquitetura atual do projeto
- Reaproveitar e evoluir componentes em `src/components/ui`
- Nao quebrar tipos TypeScript
- Nao alterar API client sem necessidade de UX
- Garantir compatibilidade mobile a partir de 320px
- Evitar dependencias pesadas desnecessarias

---

## Entregaveis esperados

1. Atualizacao de estilos globais e tokens
2. Refatoracao visual dos componentes base (button, input, card, table, dialog, badge, select)
3. Melhoria de layout em auth e dashboard
4. Melhoria visual e de usabilidade em contas, categorias, lançamentos e recorrentes
5. Estados de loading/vazio/erro em telas principais
6. Ajustes de acessibilidade e foco por teclado

---

## Criterios de aceite (checklist)

- [ ] Interface deixou de parecer prototipo cru
- [ ] Existe identidade visual clara e consistente
- [ ] Fluxos principais estao mais faceis de entender
- [ ] Formularios e tabelas estao legiveis em desktop e mobile
- [ ] Estados de erro, loading e vazio estao implementados
- [ ] Navegacao por teclado funciona com foco visivel
- [ ] Contraste atende nivel AA nos principais componentes
- [ ] Build continua funcionando sem erros

---

## Forma de execucao esperada

Execute as melhorias diretamente no codigo, em pequenos lotes, validando a cada etapa:

1. Definir tokens e tipografia
2. Atualizar componentes base
3. Refatorar layout global
4. Melhorar auth
5. Melhorar dashboard
6. Melhorar paginas de CRUD
7. Revisar acessibilidade e responsividade

Ao final, entregue um resumo objetivo com:

- Arquivos alterados
- Decisoes visuais tomadas
- O que mudou em UX
- Pendencias (se houver)