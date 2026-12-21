import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginScreen } from "@/components/auth/LoginScreen";
import { SimplePageSkeleton } from "@/components/ui/PageSkeletons";

import { sanitizeNextPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบ",
  description:
    "เข้าสู่ระบบสำหรับสมาชิก ช่าง ร้านค้าชุมชน และผู้ดูแลระบบใกล้บ้าน (KlaiBaan)",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; next?: string | string[] }>;
}) {
  const resolvedParams = await searchParams;

  let rawTab = "";
  if (typeof resolvedParams.tab === "string") {
    rawTab = resolvedParams.tab;
  }

  if (rawTab === "signup") {
    let rawNext = "";
    if (typeof resolvedParams.next === "string") {
      rawNext = resolvedParams.next;
    }

    const safeNext = sanitizeNextPath(rawNext);
    if (safeNext) {
      redirect(`/register?next=${encodeURIComponent(safeNext)}`);
    }

    redirect("/register");
  }

  return (
    <Suspense fallback={<SimplePageSkeleton />}>
      <LoginScreen initialMode="login" />
    </Suspense>
  );
}
