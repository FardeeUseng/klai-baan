"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/layout/BottomNav";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { Toast } from "@/components/ui/Toast";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDedicatedShell =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/partner/") ||
    pathname === "/market/checkout";

  if (isDedicatedShell) {
    return (
      <div className="min-h-screen w-full bg-[#faf9f6]">
        <Toast />
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#faf9f6]">
      <Toast />
      <Suspense
        fallback={
          <div className="hidden h-[64px] border-b border-slate-200/80 bg-white md:block" />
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
