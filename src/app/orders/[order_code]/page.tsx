import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";

import { getOrderDetailsByCode } from "@/app/actions/orders";
import { OrderTrackingScreen } from "@/components/orders/OrderTrackingScreen";

export const dynamic = "force-dynamic";

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ order_code: string }>;
}) {
  const { order_code } = await params;
  const result = await getOrderDetailsByCode(order_code);

  if (!result.ok || !result.data) {
    return (
      <div className="min-h-full bg-[#faf9f6] px-4 py-12">
        <div className="kb-card mx-auto max-w-lg rounded-3xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-lg font-extrabold text-slate-900">
            {result.message}
          </h1>
          {result.tableMissing && (
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              กรุณารันไฟล์{" "}
              <code>supabase/migrations/20261221_orders_realtime.sql</code> ใน
              Supabase SQL Editor เพื่อเปิดใช้งานระบบติดตามคำสั่งซื้อครับ
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/profile"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white hover:bg-[#0f766e]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>กลับหน้าโปรไฟล์</span>
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              กลับหน้าแรก
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <OrderTrackingScreen
      initialOrder={result.data.order}
      initialListing={result.data.listing}
      initialLogs={result.data.logs}
      initialSignedSlipUrl={result.data.signedSlipUrl}
      viewerRole={result.data.viewerRole}
    />
  );
}
