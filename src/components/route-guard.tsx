"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Allow access to login page
    if (pathname === "/login") {
      setIsChecking(false);
      return;
    }

    // Check authentication for all other routes (check both localStorage and sessionStorage)
    let authToken = localStorage.getItem("auth_token");
    if (!authToken) {
      authToken = sessionStorage.getItem("auth_token");
    }
    if (!authToken) {
      router.push("/login");
    } else {
      setIsChecking(false);
    }
  }, [pathname, router, isAuthenticated]);

  // Don't render protected content if on login page
  if (pathname === "/login") {
    return <>{children}</>;
  }

  // Show nothing while checking (prevents flash)
  if (isChecking) {
    return null;
  }

  // Check localStorage and sessionStorage on client side for protected routes
  if (typeof window !== "undefined") {
    let authToken = localStorage.getItem("auth_token");
    if (!authToken) {
      authToken = sessionStorage.getItem("auth_token");
    }
    if (!authToken) {
      return null; // Will redirect via useEffect
    }
  }

  return <>{children}</>;
}
