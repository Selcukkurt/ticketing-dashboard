export type AuditLogAction =
  | "user_logged_in"
  | "user_logged_out"
  | "user_created"
  | "user_disabled"
  | "user_enabled"
  | "role_changed"
  | "ticket_platform_updated";

export type AuditLog = {
  id: string;
  timestamp: string;
  action: AuditLogAction;
  description: string;
  performedBy: string; // user email
  metadata?: Record<string, any>;
};

const STORAGE_KEY = "admin_audit_logs";

function getAuditLogs(): AuditLog[] {
  if (typeof window === "undefined") return [];

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
}

export function getAllAuditLogs(): AuditLog[] {
  return getAuditLogs().sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function createAuditLog(
  action: AuditLogAction,
  description: string,
  performedBy: string,
  metadata?: Record<string, any>
): AuditLog {
  const logs = getAuditLogs();
  
  const log: AuditLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    action,
    description,
    performedBy,
    metadata,
  };

  logs.push(log);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  return log;
}

// Helper functions for common audit log actions
export function logUserLogin(email: string): void {
  createAuditLog(
    "user_logged_in",
    `User logged in: ${email}`,
    email
  );
}

export function logUserLogout(email: string): void {
  createAuditLog(
    "user_logged_out",
    `User logged out: ${email}`,
    email
  );
}

export function logUserCreated(
  createdBy: string,
  newUserEmail: string,
  newUserName: string
): void {
  createAuditLog(
    "user_created",
    `User created: ${newUserName} (${newUserEmail})`,
    createdBy,
    { newUserEmail, newUserName }
  );
}

export function logUserStatusChange(
  changedBy: string,
  targetEmail: string,
  newStatus: "active" | "disabled"
): void {
  const action = newStatus === "active" ? "user_enabled" : "user_disabled";
  createAuditLog(
    action,
    `User ${newStatus === "active" ? "enabled" : "disabled"}: ${targetEmail}`,
    changedBy,
    { targetEmail, newStatus }
  );
}

export function logRoleChange(
  changedBy: string,
  targetEmail: string,
  oldRole: string,
  newRole: string
): void {
  createAuditLog(
    "role_changed",
    `Role changed for ${targetEmail}: ${oldRole} → ${newRole}`,
    changedBy,
    { targetEmail, oldRole, newRole }
  );
}

export function logTicketPlatformUpdate(
  updatedBy: string,
  platformName: string,
  action: "created" | "updated"
): void {
  createAuditLog(
    "ticket_platform_updated",
    `Ticket Platform ${action}: ${platformName}`,
    updatedBy,
    { platformName, action }
  );
}
