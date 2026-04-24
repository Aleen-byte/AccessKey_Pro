export const APP_NAME = "AccessKey Pro";
export const APP_DESCRIPTION = "Sistema de Gerenciamento de Chaves de Acesso";

/** Route paths */
export const ROUTES = {
  LOGIN: "/login",
  SIGNUP: "/signup",
  // Admin
  ADMIN_DASHBOARD: "/dashboard",
  ADMIN_MUNICIPALITIES: "/municipalities",
  ADMIN_EMPLOYEES: "/employees",
  ADMIN_KEYS: "/keys",
  ADMIN_LOGS: "/logs",
  // Employee
  EMPLOYEE_PORTAL: "/portal",
} as const;

/** Admin navigation items */
export const ADMIN_NAV = [
  { href: ROUTES.ADMIN_DASHBOARD, label: "Visão Geral", icon: "LayoutDashboard" },
  { href: ROUTES.ADMIN_MUNICIPALITIES, label: "Municípios", icon: "MapPin" },
  { href: ROUTES.ADMIN_EMPLOYEES, label: "Funcionários", icon: "Users" },
  { href: ROUTES.ADMIN_KEYS, label: "Chaves", icon: "Key" },
  { href: ROUTES.ADMIN_LOGS, label: "Logs", icon: "ScrollText" },
] as const;

export const LOG_TYPES = {
  login: { label: "Login", variant: "blue" },
  logout: { label: "Logout", variant: "gray" },
  signup: { label: "Cadastro", variant: "green" },
  key_access: { label: "Chave Vista", variant: "gold" },
  failed_login: { label: "Falha Login", variant: "red" },
  data_change: { label: "Alteração", variant: "purple" },
  municipality_created: { label: "Município Criado", variant: "green" },
  municipality_deleted: { label: "Município Excluído", variant: "red" },
  key_created: { label: "Chave Criada", variant: "green" },
  key_deleted: { label: "Chave Excluída", variant: "red" },
  key_blocked: { label: "Chave Bloqueada", variant: "red" },
  key_unblocked: { label: "Chave Desbloqueada", variant: "green" },
  employee_created: { label: "Func. Criado", variant: "green" },
  employee_deleted: { label: "Func. Excluído", variant: "red" },
  employee_municipality_assigned: { label: "Município Atribuído", variant: "blue" },
  employee_municipality_removed: { label: "Município Removido", variant: "gray" },
  key_expired: { label: "Chave Expirada", variant: "red" },
  key_updated: { label: "Chave Atualizada", variant: "purple" },
} as const;
