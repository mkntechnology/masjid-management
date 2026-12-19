import type { UserRole } from './types';

// Client-side RBAC scaffold: mirrors the Supabase role model.
// Super Admin: everything; Treasurer: finance; President: oversight; Secretary: records.
export interface Permission {
  financeWrite: boolean;
  recordsWrite: boolean;
  settingsManage: boolean;
  auditView: boolean;
}

const PERMISSIONS: Record<UserRole, Permission> = {
  'Super Admin': { financeWrite: true, recordsWrite: true, settingsManage: true, auditView: true },
  President: { financeWrite: false, recordsWrite: true, settingsManage: false, auditView: true },
  Treasurer: { financeWrite: true, recordsWrite: false, settingsManage: false, auditView: true },
  Secretary: { financeWrite: false, recordsWrite: true, settingsManage: false, auditView: true },
};

export function permissionsFor(role: UserRole): Permission {
  return PERMISSIONS[role];
}
