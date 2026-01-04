"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Check localStorage directly for initial load
    const authToken = localStorage.getItem("auth_token");
    if (!authToken && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  // Check localStorage on client side
  if (typeof window !== "undefined") {
    const authToken = localStorage.getItem("auth_token");
    if (!authToken) {
      return null; // Will redirect via useEffect
    }
  }

  return <>{children}</>;
}
