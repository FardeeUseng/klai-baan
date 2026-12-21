import { Suspense } from "react";
import type { Metadata } from "next";

import { LoginScreen } from "@/components/auth/LoginScreen";
import { SimplePageSkeleton } from "@/components/ui/PageSkeletons";

export const metadata: Metadata = {
  title: "สมัครสมาชิกใหม่",
  description:
    "สมัครสมาชิกใกล้บ้าน (KlaiBaan) เพื่อสั่งซื้อสินค้า จองคิวช่าง และติดตามสถานะคำสั่งซื้อแบบเรียลไทม์",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<SimplePageSkeleton />}>
      <LoginScreen initialMode="register" />
    </Suspense>
  );
}
