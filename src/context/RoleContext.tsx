"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type Role = "manager" | "ops" | "venue";

type RoleContextType = {
  role: Role;
  setRole: (role: Role) => void;
};

const RoleContext = createContext<RoleContextType | undefined>(undefined);

function getRoleFromStorage(): Role {
  if (typeof window === "undefined") return "ops";
  
  const userData = localStorage.getItem("user_data");
  if (userData) {
    try {
      const user = JSON.parse(userData);
      if (user.role && ["manager", "ops", "venue"].includes(user.role)) {
        return user.role;
      }
    } catch (error) {
      // Invalid data
    }
  }
  return "ops";
}

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>(() => getRoleFromStorage());

  // Initialize role from logged-in user in localStorage
  useEffect(() => {
    const initialRole = getRoleFromStorage();
    setRole(initialRole);

    // Listen for storage changes (e.g., when user logs in/out)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "user_data") {
        const newRole = getRoleFromStorage();
        setRole(newRole);
      }
    };

    window.addEventListener("storage", handleStorageChange);

    // Also listen for custom events (for same-tab updates)
    const handleCustomStorageChange = () => {
      const newRole = getRoleFromStorage();
      setRole(newRole);
    };

    window.addEventListener("userDataChanged", handleCustomStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("userDataChanged", handleCustomStorageChange);
    };
  }, []);

  return (
    <RoleContext.Provider value={{ role, setRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return context;
}

