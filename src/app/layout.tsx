import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { RoleProvider } from "@/context/RoleContext";
import { AuthProvider } from "@/context/AuthContext";
import { RouteGuard } from "@/components/route-guard";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Generic Music – Event & Ticket Dashboard",
  description: "Internal dashboard for Generic Music event & ticketing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased bg-slate-950 text-slate-50`}>
        <AuthProvider>
          <RouteGuard>
            <RoleProvider>{children}</RoleProvider>
          </RouteGuard>
        </AuthProvider>
      </body>
    </html>
  );
}
