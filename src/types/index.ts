// ─────────────────────────────────────────────────────────────────────────────
// DOMAIN TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type UserRole = "admin" | "employee";

export interface Municipality {
  id: string;
  name: string;
  state: string;
  cnpj?: string | null;
  created_at?: string;
  // joined
  municipality_keys?: MunicipalityKey[];
}

export interface KeyType {
  id: string;
  name: string;
  description?: string | null;
  created_at?: string;
}

export interface MunicipalityKey {
  id: string;
  municipality_id: string;
  key_type_id: string;
  key_value: string;
  is_blocked: boolean;
  key_date?: string | null;
  created_at?: string;
  // joined
  key_type?: KeyType | null;
  municipality?: Municipality | null;
}

export interface EmployeeMunicipality {
  id: string;
  employee_id: string;
  municipality_id: string;
  allowed_key_type_id: string | null;
  created_at?: string;
  // joined
  municipality?: Municipality | null;
  allowed_key_type?: KeyType | null;
  // resolved key (matched client-side from municipality_keys)
  resolved_key?: MunicipalityKey | null;
}

export interface Employee {
  id: string;
  auth_user_id: string | null;
  name: string;
  email: string;
  cpf: string;
  phone: string;
  role: UserRole;
  created_at?: string;
  // joined
  employee_municipalities?: EmployeeMunicipality[];
}

export interface Log {
  id: string;
  type: LogType;
  user_email: string;
  description: string;
  created_at: string;
}

export type LogType =
  | "login"
  | "logout"
  | "signup"
  | "key_access"
  | "failed_login"
  | "data_change"
  | "municipality_created"
  | "municipality_deleted"
  | "key_created"
  | "key_deleted"
  | "key_blocked"
  | "key_unblocked"
  | "employee_created"
  | "employee_deleted"
  | "employee_municipality_assigned"
  | "employee_municipality_removed"
  | "key_expired"
  | "key_updated";

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthSession {
  user: AuthUser;
  employee: Employee;
}

export interface LoginFormData {
  email: string;
  password: string;
}

// SignupFormData removed — employees are created by admins only via the API route

export interface MunicipalityFormData {
  name: string;
  state: string;
  cnpj?: string;
}

export interface KeyTypeFormData {
  name: string;
  description?: string;
}

export interface MunicipalityKeyFormData {
  municipality_id: string;
  key_type_id: string;
  key_value: string;
  key_date?: string | null;
}

export interface EmployeeFormData {
  name: string;
  email: string;
  cpf: string;
  phone: string;
  role: UserRole;
}

export interface EmployeeMunicipalityFormData {
  employee_id: string;
  municipality_id: string;
  allowed_key_type_id: string | null;
}

export interface ApiResult<T = void> {
  data?: T;
  error?: string;
}
