import { Role } from "@/context/RoleContext";

const PRIMARY_ADMIN_EMAIL = "selcuk@genericmusic.net";
const PRIMARY_ADMIN_NAME = "Selcuk Kurt";
const PRIMARY_ADMIN_PASSWORD = "Q1234561";

export type NotificationPreferences = {
  eventUpdates: boolean;
  ticketSalesUpdates: boolean;
  systemAlerts: boolean;
  weeklySummary: boolean;
};

export type AppUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  status: "active" | "disabled";
  lastLogin: string | null;
  lastLoginDevice?: string | null;
  createdAt: string;
  allowedVenueIds?: string[]; // For Venue Partner users
  notificationPreferences?: NotificationPreferences;
};

const STORAGE_KEY = "admin_users";
const INITIAL_USERS_KEY = "admin_initial_users_set";

// Initialize with the hardcoded users from AuthContext
const INITIAL_USERS: Omit<AppUser, "id" | "status" | "lastLogin" | "createdAt" | "lastLoginDevice" | "notificationPreferences">[] = [
  {
    name: PRIMARY_ADMIN_NAME,
    email: PRIMARY_ADMIN_EMAIL,
    password: PRIMARY_ADMIN_PASSWORD,
    role: "manager",
  },
  {
    name: "Selin Balcik",
    email: "selin@gmabooking.com",
    password: "1234561Q",
    role: "ops",
  },
  {
    name: "Deneme123",
    email: "deneme@gmabooking.com",
    password: "1234561Q",
    role: "venue",
  },
];

function ensurePrimaryAdmin(users: AppUser[]): AppUser[] {
  let updated = false;
  const idx = users.findIndex((u) => u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL);
  if (idx !== -1) {
    const user = users[idx];
    const corrected: AppUser = {
      ...user,
      name: PRIMARY_ADMIN_NAME,
      email: PRIMARY_ADMIN_EMAIL,
      role: "manager",
      status: "active",
      allowedVenueIds: undefined,
    };
    if (!corrected.password) {
      corrected.password = PRIMARY_ADMIN_PASSWORD;
    }
    users[idx] = corrected;
    updated = true;
  } else {
    users.push({
      id: `user-${Date.now()}-primary-admin`,
      name: PRIMARY_ADMIN_NAME,
      email: PRIMARY_ADMIN_EMAIL,
      password: PRIMARY_ADMIN_PASSWORD,
      role: "manager",
      status: "active",
      lastLogin: null,
      lastLoginDevice: null,
      createdAt: new Date().toISOString(),
      notificationPreferences: {
        eventUpdates: true,
        ticketSalesUpdates: true,
        systemAlerts: true,
        weeklySummary: true,
      },
    });
    updated = true;
  }

  if (updated) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  }
  return users;
}

function initializeUsers(): AppUser[] {
  if (typeof window === "undefined") return [];

  const initialized = localStorage.getItem(INITIAL_USERS_KEY);
  if (initialized) {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AppUser[];
        return ensurePrimaryAdmin(parsed);
      } catch {
        // Invalid data, reinitialize
      }
    }
  }

  // Initialize with default users
  const users: AppUser[] = INITIAL_USERS.map((user, index) => ({
    ...user,
    id: `user-${Date.now()}-${index}`,
    status: "active" as const,
    lastLogin: null,
    lastLoginDevice: null,
    createdAt: new Date().toISOString(),
  }));

  localStorage.setItem(STORAGE_KEY, JSON.stringify(ensurePrimaryAdmin(users)));
  localStorage.setItem(INITIAL_USERS_KEY, "true");
  return ensurePrimaryAdmin(users);
}

export function getAllUsers(): AppUser[] {
  if (typeof window === "undefined") return [];
  return initializeUsers();
}

export function getUserById(id: string): AppUser | undefined {
  const users = getAllUsers();
  return users.find((u) => u.id === id);
}

export function getUserByEmail(email: string): AppUser | undefined {
  const users = getAllUsers();
  const target = email.toLowerCase();
  return users.find((u) => u.email.toLowerCase() === target);
}

export function createUser(
  name: string,
  email: string,
  password: string,
  role: Role,
  allowedVenueIds?: string[]
): AppUser {
  const users = getAllUsers();
  
  // Check if email already exists
  const normalizedEmail = email.toLowerCase();
  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error("User with this email already exists");
  }

  const newUser: AppUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name,
    email: normalizedEmail,
    password,
    role,
    status: "active",
    lastLogin: null,
    lastLoginDevice: null,
    createdAt: new Date().toISOString(),
    allowedVenueIds: role === "venue" ? (allowedVenueIds || []) : undefined,
    notificationPreferences: {
      eventUpdates: true,
      ticketSalesUpdates: true,
      systemAlerts: true,
      weeklySummary: true,
    },
  };

  users.push(newUser);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  return newUser;
}

export function updateUser(
  id: string,
  updates: Partial<
    Pick<
      AppUser,
      "name" | "email" | "role" | "status" | "allowedVenueIds" | "notificationPreferences" | "password" | "lastLogin" | "lastLoginDevice"
    >
  >
): AppUser {
  const users = getAllUsers();
  const index = users.findIndex((u) => u.id === id);

  if (index === -1) {
    throw new Error("User not found");
  }

  // Prevent primary admin from being downgraded
  if (
    users[index].email.toLowerCase() === PRIMARY_ADMIN_EMAIL &&
    updates.role &&
    updates.role !== "manager"
  ) {
    updates.role = "manager";
  }

  // Check if email is being changed and already exists
  if (updates.email && updates.email !== users[index].email) {
    const normalized = updates.email.toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized && u.id !== id)) {
      throw new Error("User with this email already exists");
    }
    updates.email = normalized;
  }

  users[index] = { ...users[index], ...updates };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  return users[index];
}

export function updateUserLastLogin(email: string, deviceLabel?: string): void {
  const users = getAllUsers();
  const target = email.toLowerCase();
  const user = users.find((u) => u.email.toLowerCase() === target);
  if (user) {
    user.lastLogin = new Date().toISOString();
    if (deviceLabel) {
      user.lastLoginDevice = deviceLabel;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  }
}

export function toggleUserStatus(id: string): AppUser {
  const user = getUserById(id);
  if (!user) {
    throw new Error("User not found");
  }

  // Prevent disabling primary admin
  if (user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
    return user;
  }

  return updateUser(id, {
    status: user.status === "active" ? "disabled" : "active",
  });
}

export function deleteUser(id: string): void {
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return;

  // Prevent deleting primary admin
  if (users[idx].email.toLowerCase() === PRIMARY_ADMIN_EMAIL) return;

  users.splice(idx, 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

export function canUserLogin(email: string, password: string): boolean {
  const user = getUserByEmail(email.toLowerCase());
  if (!user) return false;
  if (user.status === "disabled") return false;
  return user.password === password;
}

export function getNotificationPreferences(email: string): NotificationPreferences {
  const user = getUserByEmail(email);
  if (user?.notificationPreferences) {
    return user.notificationPreferences;
  }
  // default preferences
  return {
    eventUpdates: true,
    ticketSalesUpdates: true,
    systemAlerts: true,
    weeklySummary: true,
  };
}

export function setNotificationPreferences(email: string, prefs: NotificationPreferences): void {
  const users = getAllUsers();
  const target = email.toLowerCase();
  const index = users.findIndex((u) => u.email.toLowerCase() === target);
  if (index === -1) return;
  users[index].notificationPreferences = prefs;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}
