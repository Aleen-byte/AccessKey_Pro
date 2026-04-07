# 🔑 AccessKey Pro

Sistema completo de gerenciamento de chaves de acesso municipais com autenticação e controle de acesso baseado em papéis (RBAC), construído com **Next.js 14**, **TypeScript** e **Supabase**.

---

## 📁 Estrutura do Projeto

```
accesskey-pro/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (auth)/                   # Route group — páginas públicas
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── (admin)/                  # Route group — protegido (admin)
│   │   │   ├── layout.tsx            # AdminShell com sidebar
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── municipalities/page.tsx
│   │   │   ├── employees/page.tsx
│   │   │   ├── keys/page.tsx
│   │   │   └── logs/page.tsx
│   │   ├── (employee)/               # Route group — protegido (funcionário)
│   │   │   └── portal/page.tsx
│   │   ├── layout.tsx                # Root layout (AuthProvider + Toaster)
│   │   ├── page.tsx                  # Redirect para /login
│   │   └── globals.css               # Estilos globais + design tokens
│   │
│   ├── components/
│   │   ├── ui/                       # Componentes reutilizáveis
│   │   │   ├── Alert.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── CopyButton.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── KeyDisplay.tsx
│   │   │   ├── LoadingScreen.tsx
│   │   │   ├── Logo.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── PageHeader.tsx
│   │   │   └── StatCard.tsx
│   │   ├── layout/
│   │   │   └── AdminShell.tsx        # Sidebar + topbar do admin
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   └── SignupForm.tsx
│   │   ├── admin/
│   │   │   ├── OverviewPanel.tsx
│   │   │   ├── MunicipalitiesPanel.tsx
│   │   │   ├── EmployeesPanel.tsx
│   │   │   ├── KeysPanel.tsx
│   │   │   └── LogsPanel.tsx
│   │   └── employee/
│   │       └── EmployeePortal.tsx
│   │
│   ├── contexts/
│   │   └── auth.context.tsx          # AuthContext + AuthProvider
│   │
│   ├── hooks/
│   │   ├── useAuth.ts                # Re-export do context
│   │   ├── useEmployees.ts
│   │   ├── useLogs.ts
│   │   └── useMunicipalities.ts
│   │
│   ├── lib/
│   │   ├── constants.ts              # Rotas, nav items, log types
│   │   ├── utils.ts                  # cn(), formatCPF(), isValidCPF()…
│   │   └── supabase/
│   │       ├── client.ts             # createBrowserClient
│   │       ├── server.ts             # createServerClient (Server Components)
│   │       └── middleware.ts         # createMiddlewareClient (Edge)
│   │
│   ├── services/
│   │   ├── auth.service.ts           # signIn, signUp, signOut, session
│   │   ├── employees.service.ts      # CRUD de funcionários
│   │   ├── logs.service.ts           # list, add, deleteAll
│   │   └── municipalities.service.ts # CRUD de municípios + chaves
│   │
│   ├── types/
│   │   └── index.ts                  # Todos os tipos TypeScript
│   │
│   └── middleware.ts                 # Proteção de rotas (Edge Runtime)
│
├── supabase-schema.sql               # Schema SQL completo + RLS
├── .env.local.example                # Variáveis de ambiente necessárias
├── next.config.ts
├── tsconfig.json
└── package.json
```

---

## 🚀 Instalação e Configuração

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.local.example .env.local
```

Edite `.env.local` com suas credenciais do Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
```

### 3. Configurar banco de dados

No **SQL Editor** do Supabase (`app.supabase.com → SQL Editor`), execute todo o conteúdo de `supabase-schema.sql`.

Isso criará:
- Tabelas: `municipalities`, `employees`, `logs`
- Políticas RLS para isolamento de dados por role
- Dados iniciais (4 municípios)

### 4. Criar usuário Admin

1. Acesse `/signup` e crie uma conta normalmente
2. No SQL Editor do Supabase, promova o usuário para admin:

```sql
UPDATE employees SET role = 'admin' WHERE email = 'seu@email.com';
```

### 5. Rodar em desenvolvimento

```bash
npm run dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

---

## 🔐 Fluxo de Autenticação

```
GET /                   → Middleware detecta sessão → redireciona
GET /login              → LoginForm → signInWithPassword → redireciona por role
GET /signup             → SignupForm → signUp → insert em employees
GET /dashboard          → Middleware: requer admin → AdminShell
GET /portal             → Middleware: requer employee → EmployeePortal
```

### Proteção de Rotas (middleware.ts)

| Rota          | Sem autenticação | Admin | Funcionário         |
|---------------|-----------------|-------|---------------------|
| `/login`      | ✅ Acesso       | → /dashboard | → /portal  |
| `/signup`     | ✅ Acesso       | → /dashboard | → /portal  |
| `/dashboard`  | → /login        | ✅ Acesso | → /portal      |
| `/municipalities` | → /login   | ✅ Acesso | → /portal      |
| `/employees`  | → /login        | ✅ Acesso | → /portal      |
| `/keys`       | → /login        | ✅ Acesso | → /portal      |
| `/logs`       | → /login        | ✅ Acesso | → /portal      |
| `/portal`     | → /login        | → /dashboard | ✅ Acesso  |

---

## 🧱 Row Level Security (Supabase)

Além da proteção no middleware, o banco de dados aplica RLS:

| Tabela          | Admin              | Funcionário                    |
|-----------------|--------------------|---------------------------------|
| `municipalities`| CRUD completo      | SELECT apenas do próprio município |
| `employees`     | CRUD completo      | SELECT apenas do próprio registro |
| `logs`          | CRUD completo      | INSERT apenas                   |

---

## 🎯 Funcionalidades

### Admin
- ✅ Dashboard com estatísticas e atividade recente
- ✅ CRUD completo de municípios (com regeneração de chave)
- ✅ CRUD completo de funcionários (com seleção de role)
- ✅ Visualização e regeneração de chaves por município
- ✅ Logs completos do sistema com opção de limpeza

### Funcionário
- ✅ Visualização do próprio perfil (nome, email, CPF, telefone, município)
- ✅ Visualização da própria chave de acesso (com registro de log)
- ✅ Botão de copiar chave
- ✅ Sem acesso a qualquer dado de outros usuários

---

## 🛠️ Tech Stack

| Tecnologia        | Uso                              |
|-------------------|----------------------------------|
| Next.js 14        | Framework (App Router)           |
| TypeScript        | Tipagem estática                 |
| Supabase Auth     | Autenticação (email + senha)     |
| Supabase Database | PostgreSQL + RLS                 |
| @supabase/ssr     | Clientes browser/server/middleware|
| lucide-react      | Ícones                           |
| sonner            | Notificações (toasts)            |
| clsx              | Utilitário de classes CSS        |

---

## 📝 Comandos

```bash
npm run dev          # Desenvolvimento
npm run build        # Build de produção
npm run start        # Servidor de produção
npm run type-check   # Verificação de tipos TypeScript
npm run lint         # ESLint
```
