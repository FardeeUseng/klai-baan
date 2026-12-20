import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { SimplePageSkeleton } from "@/components/ui/PageSkeletons";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบ",
  description:
    "เข้าสู่ระบบสำหรับช่าง ร้านค้าชุมชน และผู้ดูแลระบบใกล้บ้าน (KlaiBaan)",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<SimplePageSkeleton />}>
      <LoginScreen />
    </Suspense>
  );
}
