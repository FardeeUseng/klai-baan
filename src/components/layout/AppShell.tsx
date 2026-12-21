"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";

import { Toast } from "@/components/ui/Toast";
import { BottomNav } from "@/components/layout/BottomNav";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { CheckoutDialog } from "@/components/market/CheckoutDialog";

import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isCheckoutRoute = pathname === "/market/checkout";
  const isDedicatedShell =
    pathname.startsWith("/admin") ||
    pathname === "/login" ||
    pathname === "/register" ||
    isCheckoutRoute;

  if (isDedicatedShell) {
    return (
      <div className="min-h-screen w-full bg-[#faf9f6]">
        <Toast />
        {!isCheckoutRoute && <CheckoutDialog />}
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#faf9f6]">
      <Toast />
      <CheckoutDialog />
      <Suspense
        fallback={
          <div
            className={cn(
              "hidden h-[73px] border-b border-teal-100/80 bg-white",
              "md:block",
            )}
          />
        }
      >
        <TopNavbar />
      </Suspense>
      <main className="w-full flex-1">{children}</main>
      <div className="md:hidden">
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      </div>
    </div>
  );
}
