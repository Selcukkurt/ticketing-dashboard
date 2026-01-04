"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error("Global application error:", error);
  }, [error]);

  return (
    <html>
      <body>
        <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
          <div className="w-full max-w-md rounded-lg border border-red-500/30 bg-slate-900/90 p-6 text-center">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-400" />
            <h2 className="mb-2 text-xl font-semibold text-slate-100">
              A critical error occurred
            </h2>
            <p className="mb-4 text-sm text-slate-400">
              {error.message || "An unexpected error occurred"}
            </p>
            {error.digest && (
              <p className="mb-4 text-xs text-slate-500">
                Error ID: {error.digest}
              </p>
            )}
            <div className="flex gap-3">
              <button
                onClick={reset}
                className="flex-1 rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                Try again
              </button>
              <button
                onClick={() => (window.location.href = "/")}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
              >
                Go home
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}





