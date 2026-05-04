-- ═══════════════════════════════════════════════════════════════════════════
-- AccessKey Pro v2 — Schema Completo
-- Execute no SQL Editor do Supabase
-- ═══════════════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── MUNICÍPIOS ──────────────────────────────────────────────────────────────
CREATE TABLE municipalities (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL,
  state      CHAR(2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TIPOS DE CHAVE ──────────────────────────────────────────────────────────
-- Ex: "Master", "Backup", "Visitante"
CREATE TABLE key_types (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CHAVES POR MUNICÍPIO ─────────────────────────────────────────────────────
-- Cada município pode ter múltiplas chaves, uma por tipo.
-- is_blocked = true → funcionários não conseguem ver a chave.
CREATE TABLE municipality_keys (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  municipality_id UUID NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
  key_type_id     UUID NOT NULL REFERENCES key_types(id) ON DELETE CASCADE,
  key_value       TEXT NOT NULL,
  is_blocked      BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(municipality_id, key_type_id)
);

CREATE INDEX idx_municipality_keys_municipality ON municipality_keys(municipality_id);

-- ─── FUNCIONÁRIOS ────────────────────────────────────────────────────────────
-- auth_user_id é NULLABLE:
--   - Admin pode pré-cadastrar funcionários antes do signup
--   - No signup, o registro é atualizado com o auth_user_id correto
CREATE TABLE employees (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  email        TEXT NOT NULL UNIQUE,
  cpf          TEXT NOT NULL UNIQUE,
  phone        TEXT,
  role         TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('admin','employee')),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_employees_auth_user_id ON employees(auth_user_id);

-- ─── FUNCIONÁRIO × MUNICÍPIO (M×M) ───────────────────────────────────────────
-- Um funcionário pode estar em vários municípios.
-- allowed_key_type_id = qual tipo de chave ele pode ver naquele município.
CREATE TABLE employee_municipalities (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id         UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  municipality_id     UUID NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
  allowed_key_type_id UUID REFERENCES key_types(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, municipality_id)
);

CREATE INDEX idx_emp_muni_employee   ON employee_municipalities(employee_id);
CREATE INDEX idx_emp_muni_municipality ON employee_municipalities(municipality_id);

-- ─── LOGS ────────────────────────────────────────────────────────────────────
CREATE TABLE logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type        TEXT NOT NULL CHECK (type IN (
    'login','logout','signup','key_access','failed_login','data_change',
    'municipality_created','municipality_deleted',
    'key_created','key_deleted','key_blocked','key_unblocked','key_expired','key_updated',
    'employee_created','employee_deleted',
    'employee_municipality_assigned','employee_municipality_removed'
  )),
  user_email  TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_logs_created_at ON logs(created_at DESC);

-- ═══════════════════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE municipalities        ENABLE ROW LEVEL SECURITY;
ALTER TABLE key_types             ENABLE ROW LEVEL SECURITY;
ALTER TABLE municipality_keys     ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees             ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_municipalities ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs                  ENABLE ROW LEVEL SECURITY;

-- Helper function
CREATE OR REPLACE FUNCTION auth_user_role()
RETURNS TEXT AS $$
  SELECT role FROM employees WHERE auth_user_id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ── MUNICIPALITIES ────────────────────────────────────────────────────────────
-- Leitura pública (necessária para select no signup e portal)
CREATE POLICY "municipalities_public_read"
  ON municipalities FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "municipalities_admin_write"
  ON municipalities FOR ALL TO authenticated
  USING (auth_user_role() = 'admin')
  WITH CHECK (auth_user_role() = 'admin');

-- ── KEY TYPES ─────────────────────────────────────────────────────────────────
CREATE POLICY "key_types_public_read"
  ON key_types FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "key_types_admin_write"
  ON key_types FOR ALL TO authenticated
  USING (auth_user_role() = 'admin')
  WITH CHECK (auth_user_role() = 'admin');

-- ── MUNICIPALITY KEYS ─────────────────────────────────────────────────────────
-- Admin: CRUD total
CREATE POLICY "muni_keys_admin_all"
  ON municipality_keys FOR ALL TO authenticated
  USING (auth_user_role() = 'admin')
  WITH CHECK (auth_user_role() = 'admin');

-- Funcionário: lê apenas suas chaves não bloqueadas via employee_municipalities
CREATE POLICY "muni_keys_employee_read"
  ON municipality_keys FOR SELECT TO authenticated
  USING (
    is_blocked = false
    AND municipality_id IN (
      SELECT municipality_id FROM employee_municipalities
      WHERE employee_id = (
        SELECT id FROM employees WHERE auth_user_id = auth.uid()
      )
    )
  );

-- ── EMPLOYEES ─────────────────────────────────────────────────────────────────
CREATE POLICY "employees_admin_all"
  ON employees FOR ALL TO authenticated
  USING (auth_user_role() = 'admin')
  WITH CHECK (auth_user_role() = 'admin');

CREATE POLICY "employees_self_read"
  ON employees FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid());

-- Permite INSERT no signup (antes do role ser definido)
CREATE POLICY "employees_signup_insert"
  ON employees FOR INSERT TO authenticated
  WITH CHECK (auth_user_id = auth.uid());

-- Permite UPDATE no signup para vincular auth_user_id em registros pré-criados
CREATE POLICY "employees_signup_update"
  ON employees FOR UPDATE TO authenticated
  USING (auth_user_id IS NULL OR auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

-- ── EMPLOYEE_MUNICIPALITIES ────────────────────────────────────────────────────
CREATE POLICY "emp_muni_admin_all"
  ON employee_municipalities FOR ALL TO authenticated
  USING (auth_user_role() = 'admin')
  WITH CHECK (auth_user_role() = 'admin');

CREATE POLICY "emp_muni_self_read"
  ON employee_municipalities FOR SELECT TO authenticated
  USING (
    employee_id = (SELECT id FROM employees WHERE auth_user_id = auth.uid())
  );

-- ── LOGS ──────────────────────────────────────────────────────────────────────
CREATE POLICY "logs_admin_all"
  ON logs FOR ALL TO authenticated
  USING (auth_user_role() = 'admin')
  WITH CHECK (auth_user_role() = 'admin');

CREATE POLICY "logs_insert"
  ON logs FOR INSERT TO authenticated WITH CHECK (true);

-- ═══════════════════════════════════════════════════════════════════════════
-- DADOS INICIAIS (ajuste conforme necessário)
-- ═══════════════════════════════════════════════════════════════════════════

INSERT INTO municipalities (name, state) VALUES
  ('São Paulo',      'SP'),
  ('Rio de Janeiro', 'RJ'),
  ('Fortaleza',      'CE'),
  ('Recife',         'PE');

INSERT INTO key_types (name, description) VALUES
  ('Master',   'Chave principal de acesso'),
  ('Visitante','Chave de acesso temporário');

-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION — se o banco v1 já existir, rode:
-- ═══════════════════════════════════════════════════════════════════════════
/*
-- 1. Remover coluna antiga
ALTER TABLE municipalities DROP COLUMN IF EXISTS key;

-- 2. Remover coluna municipality_id de employees
ALTER TABLE employees DROP COLUMN IF EXISTS municipality_id;

-- 3. Tornar auth_user_id nullable
ALTER TABLE employees ALTER COLUMN auth_user_id DROP NOT NULL;

-- 4. Criar novas tabelas (rodar os CREATE TABLE acima)

-- 5. Atualizar políticas (rodar os CREATE POLICY acima)
*/

-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION — expandir tipos de log (rode no Supabase SQL editor):
-- ═══════════════════════════════════════════════════════════════════════════
/*
ALTER TABLE logs DROP CONSTRAINT IF EXISTS logs_type_check;
ALTER TABLE logs ADD CONSTRAINT logs_type_check CHECK (type IN (
  'login','logout','signup','key_access','failed_login','data_change',
  'municipality_created','municipality_deleted',
  'key_created','key_deleted','key_blocked','key_unblocked','key_expired','key_updated',
  'employee_created','employee_deleted',
  'employee_municipality_assigned','employee_municipality_removed'
));
*/

-- ═══════════════════════════════════════════════════════════════════════════
-- PRIMEIRO ADMIN
-- 1. Registre-se pelo /signup
-- 2. Execute:
--    UPDATE employees SET role = 'admin' WHERE email = 'seu@email.com';
-- ═══════════════════════════════════════════════════════════════════════════
