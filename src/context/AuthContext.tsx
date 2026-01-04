"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Role } from "./RoleContext";
import { canUserLogin, getUserByEmail, updateUserLastLogin } from "@/lib/user-management";
import { logUserLogin, logUserLogout } from "@/lib/audit-log";

export type User = {
  name: string;
  email: string;
  password: string;
  role: Role;
};

type AuthContextType = {
  isAuthenticated: boolean;
  currentUser: User | null;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<boolean>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const router = useRouter();

  // Check localStorage and sessionStorage on mount
  useEffect(() => {
    // Check localStorage first (remember me)
    let userData = localStorage.getItem("user_data");
    let authToken = localStorage.getItem("auth_token");
    
    // If not in localStorage, check sessionStorage
    if (!authToken || !userData) {
      userData = sessionStorage.getItem("user_data");
      authToken = sessionStorage.getItem("auth_token");
    }
    
    if (authToken && userData) {
      try {
        const user = JSON.parse(userData);
        setCurrentUser(user);
        setIsAuthenticated(true);
      } catch (error) {
        // Invalid data, clear it
        localStorage.removeItem("auth_token");
        localStorage.removeItem("user_data");
        sessionStorage.removeItem("auth_token");
        sessionStorage.removeItem("user_data");
      }
    }
  }, []);

  const login = async (email: string, password: string, rememberMe: boolean = true): Promise<boolean> => {
    // Use user management service to validate login
    if (typeof window === "undefined") return false;

    // DEBUG: compare entered vs stored (temporary for investigation)
    const userLookup = getUserByEmail(email);
    // eslint-disable-next-line no-console
    console.log("[LOGIN DEBUG]", {
      enteredEmail: email,
      normalizedEmail: email.toLowerCase(),
      enteredPassword: password,
      storedEmail: userLookup?.email,
      storedPassword: userLookup?.password,
    });

    const canLogin = canUserLogin(email, password);
    if (!canLogin) {
      return false;
    }

    const appUser = getUserByEmail(email);
    if (!appUser) {
      return false;
    }

    // Convert AppUser to User format
    const user: User = {
      name: appUser.name,
      email: appUser.email,
      password: appUser.password,
      role: appUser.role,
    };

    // Update last login with mock device label
    updateUserLastLogin(email, "This device");

    // Clear existing storage first
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_data");
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("user_data");

    // Store auth token and user data based on rememberMe
    if (rememberMe) {
      localStorage.setItem("auth_token", "authenticated");
      localStorage.setItem("user_data", JSON.stringify(user));
    } else {
      sessionStorage.setItem("auth_token", "authenticated");
      sessionStorage.setItem("user_data", JSON.stringify(user));
    }
    
    setCurrentUser(user);
    setIsAuthenticated(true);

    // Log login
    logUserLogin(email);

    // Dispatch custom event to update role context
    window.dispatchEvent(new Event("userDataChanged"));

    return true;
  };

  const logout = () => {
    const email = currentUser?.email;
    
    // Clear both localStorage and sessionStorage
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_data");
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("user_data");
    
    setIsAuthenticated(false);
    setCurrentUser(null);

    // Log logout
    if (email) {
      logUserLogout(email);
    }

    // Dispatch custom event to update role context
    window.dispatchEvent(new Event("userDataChanged"));

    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, currentUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
