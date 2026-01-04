"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRole } from "@/context/RoleContext";
import { useAuth } from "@/context/AuthContext";

export function AdminRouteGuard({ children }: { children: React.ReactNode }) {
  const { role } = useRole();
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Check authentication
    if (typeof window !== "undefined") {
      const authToken = localStorage.getItem("auth_token");
      if (!authToken || !isAuthenticated) {
        router.push("/login");
        return;
      }

      // Check if user is manager
      const userData = localStorage.getItem("user_data");
      if (userData) {
        try {
          const user = JSON.parse(userData);
          if (user.role !== "manager") {
            router.push("/dashboard");
            return;
          }
        } catch {
          router.push("/login");
          return;
        }
      } else {
        router.push("/login");
        return;
      }
    }
  }, [role, isAuthenticated, router]);

  // Don't render if not manager
  if (role !== "manager") {
    return null;
  }

  // Check localStorage on client side
  if (typeof window !== "undefined") {
    const authToken = localStorage.getItem("auth_token");
    if (!authToken) {
      return null;
    }

    const userData = localStorage.getItem("user_data");
    if (userData) {
      try {
        const user = JSON.parse(userData);
        if (user.role !== "manager") {
          return null;
        }
      } catch {
        return null;
      }
    } else {
      return null;
    }
  }

  return <>{children}</>;
}
