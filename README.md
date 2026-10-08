# Padaria Pedidos — Next.js

Reescrita em **Next.js 15 + TypeScript strict + React 19** do sistema original em Laravel. Pensado pra rodar na **Vercel** com dados externos:

- **Postgres** → Neon
- **Cache de conversa + rate limit** → Upstash Redis
- **WhatsApp** → Cloud API oficial (Meta)
- **PDFs** → `@react-pdf/renderer` (serverless, sem Chromium)

---

## Stack

| Camada              | Tecnologia                                   |
|---------------------|----------------------------------------------|
| Framework           | Next.js 15 (App Router) + React 19           |
| Linguagem           | TypeScript (`strict` + flags de hardening)   |
| Banco               | Postgres (Neon) via Prisma                   |
| Cache / rate limit  | Upstash Redis + `@upstash/ratelimit`         |
| Auth do painel      | JWT em cookie `httpOnly` (jose)              |
| PDF                 | `@react-pdf/renderer` (puro JS, serverless)  |
| Estilo              | Tailwind CSS 3                               |
| Validação           | Zod                                          |

---

## O que já tem

- **Webhook da Cloud API** com validação HMAC-SHA256 (`X-Hub-Signature-256`), verify token em tempo constante, rate limit.
- **Máquina de estados** da conversa portada 1:1 do `OrderConversationService` do Laravel: categorias → produtos → quantidades → confirmação → finalização, com seleção múltipla e carrinho persistente em Redis (TTL 20 min).
- **Painel** com login (bcrypt), lista de hoje, histórico paginado, busca por telefone, detalhe de pedido, PDF de produção e por pedido.
- **Hardening**:
  - Senhas em bcrypt, sessão em JWT `httpOnly`, timing-safe em todas as comparações de segredo.
  - Nenhum segredo default (fail-closed quando env ausente).
  - Rate limit distribuído (Upstash) em login (10/min) e webhook (120/min).
  - Headers de segurança via `next.config.ts`.
  - Logs mascaram telefones (nunca em claro).
- **tsconfig chatinho** — veja a seção dedicada abaixo.

---

## Rodando localmente

```bash
# 1. Instalar
npm install

# 2. Copiar .env.example → .env.local e preencher
cp .env.example .env.local

# 3. Gerar hash da senha do painel
npx tsx scripts/hash-password.ts "senha-forte"
# cole o output em PANEL_PASSWORD_HASH do .env.local

# 4. Gerar SESSION_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 5. Rodar migrações + seed
npx prisma migrate dev --name init
npx prisma db seed

# 6. Dev server
npm run dev
```

---

## Deploy na Vercel (passo a passo)

### 1. Criar banco no Neon

1. https://console.neon.tech → **New project** → Postgres.
2. Copie a **connection string** (modo pooled, com `?sslmode=require`) para `DATABASE_URL`.

### 2. Criar Redis no Upstash

1. https://console.upstash.com → **Create database** → Global.
2. Copie `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`.

### 3. Criar o app WhatsApp Cloud API

1. https://developers.facebook.com/apps → **Create App** → Business.
2. Adicione o produto **WhatsApp** → **API Setup**.
3. Copie o **Access Token** permanente para `WHATSAPP_CLOUD_API_TOKEN`.
4. Copie o **Phone number ID** para `WHATSAPP_PHONE_NUMBER_ID`.
5. Em **Configuration**, revele o **App Secret** → `WHATSAPP_APP_SECRET`.
6. Em **Webhook**: configuração só depois do deploy (precisa da URL).

### 4. Push + deploy na Vercel

```bash
git init
git add .
git commit -m "Initial Next.js migration"
# criar repo no GitHub e dar push
```

Depois:

1. https://vercel.com/new → importe o repo.
2. **Environment Variables** → cole o conteúdo de `.env.local`.
3. **Deploy**.

### 5. Rodar as migrações em produção

Na Vercel → **Deployments** → `...` → **Redeploy with build cache cleared** NÃO cria tabelas. Rode localmente apontando pro Neon:

```bash
DATABASE_URL="postgresql://...neon..." npx prisma migrate deploy
DATABASE_URL="postgresql://...neon..." npx prisma db seed
```

### 6. Configurar o webhook da Meta

Com a URL da Vercel em mãos (ex.: `https://padaria.vercel.app`):

1. No app Meta → **Webhooks** → **Configure webhooks**.
2. **Callback URL**: `https://padaria.vercel.app/api/webhook/whatsapp`
3. **Verify token**: valor exato de `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
4. **Verify and save** → deve retornar OK (handshake GET).
5. **Subscribe** ao field `messages`.

---

## Variáveis de ambiente obrigatórias em produção

| Nome                              | Para quê                                  |
|-----------------------------------|-------------------------------------------|
| `DATABASE_URL`                    | Postgres (Neon)                           |
| `PANEL_PASSWORD_HASH`             | Hash bcrypt da senha única do painel      |
| `SESSION_SECRET`                  | Chave HMAC para o JWT da sessão (32+ bytes hex) |
| `WHATSAPP_CLOUD_API_TOKEN`        | Bearer da Graph API                       |
| `WHATSAPP_PHONE_NUMBER_ID`        | ID do número de telefone                  |
| `WHATSAPP_APP_SECRET`             | HMAC-SHA256 do webhook (OBRIGATÓRIO)      |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN`   | Handshake GET da Meta                     |
| `UPSTASH_REDIS_REST_URL`          | Cache de conversa + rate limit            |
| `UPSTASH_REDIS_REST_TOKEN`        | Token Upstash                             |
| `PADARIA_NOME`                    | Nome exibido no painel/WhatsApp           |
| `PADARIA_HORARIO_INICIO`          | Hora de início do atendimento (0-23)      |
| `PADARIA_HORARIO_FIM`             | Hora de fim (exclusivo)                   |
| `APP_TIMEZONE`                    | Ex.: `America/Sao_Paulo`                  |

---

## tsconfig "chatinho"

Todas as flags de hardening ligadas:

- `strict` (todas as sub-flags)
- `noUncheckedIndexedAccess` — acessar `arr[i]` sempre dá `T | undefined`
- `exactOptionalPropertyTypes` — `foo?: X` ≠ `foo: X | undefined`
- `noImplicitOverride`
- `noImplicitReturns`
- `noFallthroughCasesInSwitch`
- `noUnusedLocals` / `noUnusedParameters`
- `noPropertyAccessFromIndexSignature` — proíbe `obj.foo` em `Record<string, T>`, obriga `obj["foo"]`

```bash
npm run typecheck
```

Não deve retornar nada. Se retornar, é bug ou a tipagem precisa evoluir.

---

## Arquitetura

```
src/
├── app/
│   ├── (panel)/              → rotas protegidas (middleware checa cookie)
│   │   ├── layout.tsx        → navbar/footer
│   │   ├── page.tsx          → "Hoje" (dashboard)
│   │   ├── historico/
│   │   └── pedidos/[id]/
│   ├── api/
│   │   ├── auth/{login,logout,check}
│   │   ├── webhook/whatsapp  → GET verify + POST receive
│   │   ├── orders/*
│   │   ├── products
│   │   └── print/*
│   ├── login/
│   ├── globals.css
│   └── layout.tsx
├── components/               → Nav, OrderCard
├── lib/
│   ├── auth.ts               → bcrypt, verifyPanelPassword
│   ├── config.ts             → envs tipadas, fail-fast
│   ├── db.ts                 → Prisma singleton
│   ├── http.ts               → helpers de response
│   ├── logger.ts             → JSON log, maskPhone()
│   ├── order-formatter.ts    → DTO para a UI
│   ├── phone.ts
│   ├── redis.ts              → Upstash + rate limiters
│   ├── session.ts            → jose + cookies httpOnly
│   ├── summary.ts            → produção agregada por data
│   ├── time.ts               → tudo relativo a APP_TIMEZONE
│   ├── pdf/
│   │   ├── order-pdf.tsx
│   │   └── production-pdf.tsx
│   └── whatsapp/
│       ├── cloud-api.ts      → sendText / sendInteractiveList
│       ├── conversation.ts   → MÁQUINA DE ESTADOS
│       ├── conversation-store.ts → persistência Redis
│       ├── parse-payload.ts
│       ├── signature.ts      → HMAC fail-closed
│       └── types.ts
├── middleware.ts             → proteção de rotas
└── types/api.ts
```

---

## Diferenças importantes vs. Laravel original

- **Cache de conversa**: Redis (serverless-safe) em vez de `Cache::` do Laravel. Mesmo TTL (20 min).
- **PDFs**: `@react-pdf/renderer` em vez de dompdf. Mesmo layout, API diferente.
- **Sessão**: JWT em cookie `httpOnly` em vez de arquivo. Compatível com serverless.
- **Timezone**: todo "hoje" passa por `APP_TIMEZONE` (date-fns-tz) em vez do default do Laravel.
- **Webhook legado (Node/whatsapp-web.js)**: removido. Vercel não serve pra processo persistente com Chromium. Use só a Cloud API.
- **Validação de data (`/orders/summary/:date`, `/print/date/:date`)**: `isValidIsoDate` corrige o bug do `Carbon::parse` que aceitava datas estranhas.
- **Logs**: estruturados JSON + telefones mascarados em TODOS os caminhos (o PHP mascarava só no Node).
