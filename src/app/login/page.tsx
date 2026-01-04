"use client";

import { useState, FormEvent, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Image from "next/image";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const router = useRouter();
  const emailInputRef = useRef<HTMLInputElement>(null);

  // Redirect if already authenticated (check both localStorage and sessionStorage)
  useEffect(() => {
    let authToken = localStorage.getItem("auth_token");
    let userData = localStorage.getItem("user_data");
    
    // If not in localStorage, check sessionStorage
    if (!authToken || !userData) {
      authToken = sessionStorage.getItem("auth_token");
      userData = sessionStorage.getItem("user_data");
    }
    
    if (authToken && userData) {
      try {
        const user = JSON.parse(userData);
        // Role-based redirect
        if (user.role === "ops") {
          router.push("/contracts"); // Ticket Platforms
        } else {
          router.push("/dashboard"); // Manager and Venue Partner
        }
      } catch {
        router.push("/dashboard");
      }
    } else {
      // Focus email input on page load if not authenticated
      emailInputRef.current?.focus();
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const success = await login(email, password, rememberMe);
      if (success) {
        // Get user role from localStorage to determine redirect
        const userData = localStorage.getItem("user_data");
        if (userData) {
          try {
            const user = JSON.parse(userData);
            // Role-based redirect
            if (user.role === "ops") {
              router.push("/contracts"); // Ticket Platforms
            } else {
              router.push("/dashboard"); // Manager and Venue Partner
            }
          } catch {
            router.push("/dashboard");
          }
        } else {
          router.push("/dashboard");
        }
      } else {
        setError("Invalid email or password. Please try again.");
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md">
        {/* Login Form */}
        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60 pt-10 pb-8 px-8 shadow-xl">
          {/* Logo Header */}
          <div className="mb-10 flex justify-center px-2">
            <Image
              src="/gm-logo.png"
              alt="Generic Music Logo"
              width={480}
              height={480}
              className="h-auto w-full max-h-[384px] max-w-[384px] object-contain rounded-md"
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Email
              </label>
              <input
                ref={emailInputRef}
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                placeholder="Enter your email"
                autoComplete="email"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </div>

            <div className="flex items-center">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-slate-950/50 text-slate-100 focus:ring-2 focus:ring-slate-700 focus:ring-offset-0"
              />
              <label
                htmlFor="remember-me"
                className="ml-2 text-sm text-slate-300"
              >
                Remember me
              </label>
            </div>

            {error && (
              <div className="rounded-lg border border-red-800/50 bg-red-900/20 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
