import { Skeleton } from "@/components/ui/Skeleton";

const FILTER_AREA_SLOTS = [1, 2, 3, 4, 5, 6, 7];
const CATEGORY_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8];
const CARD_SLOTS = [1, 2, 3, 4, 5, 6];
const SMALL_CARD_SLOTS = [1, 2, 3];
const PORTFOLIO_SLOTS = [1, 2, 3, 4];
const KPI_SLOTS = [1, 2, 3, 4];

function ListingCardSkeleton() {
  return (
    <div className="kb-card overflow-hidden rounded-2xl p-3 md:p-0">
      {/* Mobile horizontal layout */}
      <div className="flex gap-3 md:hidden">
        <Skeleton className="h-[92px] w-[92px] shrink-0 rounded-xl" />
        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <div className="space-y-2">
            <Skeleton className="h-4 w-4/5 rounded-md" />
            <Skeleton className="h-3 w-3/5 rounded-md" />
            <Skeleton className="h-3 w-2/5 rounded-md" />
          </div>
          <div className="flex gap-2 pt-2">
            <Skeleton className="h-8 flex-1 rounded-xl" />
            <Skeleton className="h-8 flex-1 rounded-xl" />
          </div>
        </div>
      </div>

      {/* Tablet & Desktop vertical layout */}
      <div className="hidden md:block">
        <Skeleton className="aspect-[16/10] w-full rounded-none" />
        <div className="space-y-3 p-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-4/5 rounded-md" />
            <Skeleton className="h-3 w-3/5 rounded-md" />
          </div>
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Skeleton className="h-9 w-full rounded-xl" />
            <Skeleton className="h-9 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomeFeedSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดหน้าแรกใกล้บ้าน"
      className="min-h-screen bg-[#faf9f6] pb-10"
    >
      <span className="sr-only">กำลังโหลดข้อมูล...</span>

      {/* Mobile header skeleton */}
      <div className="space-y-2.5 px-4 pb-2.5 pt-3.5 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-32 rounded-md" />
              <Skeleton className="h-3 w-20 rounded-md" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1 rounded-xl" />
          <Skeleton className="h-11 w-11 rounded-xl" />
        </div>
      </div>

      {/* Main workspace wrapper */}
      <div className="mx-auto max-w-[1440px] px-4 pt-2 md:px-5 md:pt-5 lg:px-6">
        <div className="flex items-start gap-5">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden w-[238px] shrink-0 lg:block">
            <div className="kb-card space-y-4 rounded-2xl p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-3.5 w-12 rounded-md" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-10 rounded-md" />
                {FILTER_AREA_SLOTS.map((slot) => {
                  return <Skeleton key={slot} className="h-9 w-full rounded-xl" />;
                })}
              </div>
              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <Skeleton className="h-3 w-14 rounded-md" />
                {CATEGORY_SLOTS.map((slot) => {
                  return <Skeleton key={slot} className="h-8 w-full rounded-xl" />;
                })}
              </div>
            </div>
          </aside>

          {/* Center Feed Column */}
          <div className="min-w-0 flex-1 space-y-4">
            {/* Emergency Alert Banner */}
            <Skeleton className="h-11 w-full rounded-2xl" />

            {/* Featured Carousel Banner */}
            <Skeleton className="aspect-[16/9] w-full rounded-2xl md:aspect-[21/7]" />

            {/* 3-Tab Mode Switcher (single row) */}
            <div className="flex gap-2">
              <Skeleton className="h-[44px] flex-1 rounded-xl sm:w-28 sm:flex-none md:h-[46px]" />
              <Skeleton className="h-[44px] flex-1 rounded-xl md:h-[46px]" />
              <Skeleton className="h-[44px] flex-1 rounded-xl md:h-[46px]" />
            </div>

            {/* 8 Category Tiles */}
            <div className="grid grid-cols-4 gap-2 md:grid-cols-8 md:gap-2.5">
              {CATEGORY_SLOTS.map((slot) => {
                return (
                  <div
                    key={slot}
                    className="flex flex-col items-center gap-1.5 rounded-2xl bg-white p-2 shadow-sm"
                  >
                    <Skeleton className="h-10 w-10 rounded-xl" />
                    <Skeleton className="h-2.5 w-12 rounded-md" />
                  </div>
                );
              })}
            </div>

            {/* Section Heading */}
            <div className="flex items-center justify-between pt-1">
              <Skeleton className="h-5 w-60 rounded-md" />
              <Skeleton className="hidden h-8 w-20 rounded-lg md:block" />
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 lg:gap-5">
              {CARD_SLOTS.map((slot) => {
                return <ListingCardSkeleton key={slot} />;
              })}
            </div>
          </div>

          {/* Desktop Right Sidebar */}
          <aside className="hidden w-[264px] shrink-0 flex-col gap-4 xl:flex">
            <div className="kb-card space-y-3 rounded-2xl p-4">
              <Skeleton className="h-4 w-28 rounded-md" />
              <div className="space-y-2.5">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            </div>
            <div className="kb-card space-y-3 rounded-2xl p-4">
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-9 w-full rounded-xl" />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function PartnerDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดรายละเอียดผู้ให้บริการ"
      className="min-h-screen bg-[#faf9f6] pb-12"
    >
      <span className="sr-only">กำลังโหลดข้อมูล...</span>

      <div className="mx-auto max-w-5xl px-4 pt-4 md:px-6 md:pt-6">
        {/* Breadcrumb / Mobile back bar */}
        <Skeleton className="mb-4 h-5 w-64 rounded-md" />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left Column */}
          <div className="space-y-4 lg:col-span-8">
            {/* Profile Card */}
            <div className="kb-card space-y-4 rounded-2xl p-5">
              <div className="flex items-start gap-4">
                <Skeleton className="h-20 w-20 shrink-0 rounded-full md:h-24 md:w-24" />
                <div className="min-w-0 flex-1 space-y-2.5 pt-1">
                  <Skeleton className="h-6 w-3/4 rounded-md" />
                  <div className="flex flex-wrap gap-2">
                    <Skeleton className="h-6 w-28 rounded-full" />
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-full rounded-md" />
                  <Skeleton className="h-4 w-2/3 rounded-md" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Skeleton className="h-7 w-24 rounded-full" />
                <Skeleton className="h-7 w-28 rounded-full" />
                <Skeleton className="h-7 w-24 rounded-full" />
              </div>
              <div className="grid grid-cols-2 gap-2.5 lg:hidden">
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            </div>

            {/* Portfolio Gallery Card */}
            <div className="kb-card space-y-3 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-32 rounded-md" />
                <Skeleton className="h-4 w-20 rounded-md" />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PORTFOLIO_SLOTS.map((slot) => {
                  return <Skeleton key={slot} className="aspect-square w-full rounded-xl" />;
                })}
              </div>
            </div>

            {/* Reviews & Q&A Card */}
            <div className="kb-card space-y-4 rounded-2xl p-5">
              <div className="flex gap-3 border-b border-slate-100 pb-3">
                <Skeleton className="h-9 w-36 rounded-xl" />
                <Skeleton className="h-9 w-32 rounded-xl" />
              </div>
              <div className="space-y-3">
                {SMALL_CARD_SLOTS.map((slot) => {
                  return <Skeleton key={slot} className="h-20 w-full rounded-xl" />;
                })}
              </div>
            </div>
          </div>

          {/* Right Sticky Contact Card (Desktop) */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="kb-card space-y-4 rounded-2xl p-5">
              <Skeleton className="h-5 w-36 rounded-md" />
              <div className="space-y-2 border-b border-slate-100 pb-3">
                <Skeleton className="h-4 w-24 rounded-md" />
                <Skeleton className="h-7 w-40 rounded-md" />
              </div>
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-4/5 rounded-md" />
              </div>
              <div className="space-y-2.5 pt-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดหน้าสั่งซื้อสินค้า"
      className="min-h-screen bg-[#faf9f6] pb-16"
    >
      <span className="sr-only">กำลังโหลดข้อมูล...</span>

      <div className="mx-auto max-w-5xl px-4 pt-4 md:px-6 md:pt-6">
        <Skeleton className="mb-4 h-5 w-60 rounded-md" />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          <div className="space-y-4 lg:col-span-8">
            {/* Cart items card */}
            <div className="kb-card space-y-3 rounded-2xl p-5">
              <Skeleton className="h-5 w-44 rounded-md" />
              {SMALL_CARD_SLOTS.map((slot) => {
                return (
                  <div key={slot} className="flex items-center gap-3 py-1">
                    <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/2 rounded-md" />
                      <Skeleton className="h-3 w-1/4 rounded-md" />
                    </div>
                    <Skeleton className="h-9 w-24 rounded-xl" />
                  </div>
                );
              })}
            </div>

            {/* Delivery slot card */}
            <div className="kb-card space-y-3 rounded-2xl p-5">
              <Skeleton className="h-5 w-52 rounded-md" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            </div>

            {/* Recipient form card */}
            <div className="kb-card space-y-3 rounded-2xl p-5">
              <Skeleton className="h-5 w-48 rounded-md" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            </div>
          </div>

          {/* Right Summary */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="kb-card space-y-4 rounded-2xl p-5">
              <Skeleton className="h-5 w-32 rounded-md" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
              </div>
              <Skeleton className="h-8 w-full rounded-md" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function PartnerRegisterSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดหน้าสมัครพาร์ทเนอร์"
      className="min-h-screen bg-[#faf9f6] pb-12 pt-5 md:pt-8"
    >
      <span className="sr-only">กำลังโหลดข้อมูล...</span>

      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Mobile progress bar */}
          <Skeleton className="h-10 w-full rounded-xl lg:hidden" />

          {/* Desktop left mint welcome card */}
          <div className="hidden rounded-3xl border border-emerald-100 bg-[#ecfdf5] p-6 lg:col-span-4 lg:block">
            <div className="space-y-4">
              <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
              <Skeleton className="h-6 w-4/5 rounded-md" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-5/6 rounded-md" />
                <Skeleton className="h-4 w-3/4 rounded-md" />
              </div>
            </div>
          </div>

          {/* Form card */}
          <div className="kb-card space-y-5 rounded-3xl p-5 md:p-7 lg:col-span-8">
            <div className="space-y-2">
              <Skeleton className="h-6 w-52 rounded-md" />
              <Skeleton className="h-4 w-72 rounded-md" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PartnerDashboardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดแดชบอร์ดพาร์ทเนอร์"
      className="flex min-h-screen bg-[#faf9f6]"
    >
      <span className="sr-only">กำลังโหลดข้อมูล...</span>

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-[240px] shrink-0 border-r border-slate-200 bg-white p-4 lg:block">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 pb-2">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="h-3 w-16 rounded-md" />
            </div>
          </div>
          <div className="space-y-2">
            {CATEGORY_SLOTS.slice(0, 6).map((slot) => {
              return <Skeleton key={slot} className="h-10 w-full rounded-xl" />;
            })}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
        {/* Hero availability card */}
        <div className="kb-card flex items-center justify-between gap-4 rounded-2xl p-5">
          <div className="space-y-2">
            <Skeleton className="h-5 w-44 rounded-md" />
            <Skeleton className="h-4 w-64 rounded-md" />
          </div>
          <Skeleton className="h-10 w-20 rounded-full" />
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {KPI_SLOTS.map((slot) => {
            return (
              <div key={slot} className="kb-card space-y-2 rounded-2xl p-4">
                <Skeleton className="h-3.5 w-20 rounded-md" />
                <Skeleton className="h-7 w-16 rounded-md" />
                <Skeleton className="h-3 w-24 rounded-md" />
              </div>
            );
          })}
        </div>

        {/* Q&A + Portfolio Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="kb-card space-y-3 rounded-2xl p-5 lg:col-span-7">
            <Skeleton className="h-5 w-44 rounded-md" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
          <div className="kb-card space-y-3 rounded-2xl p-5 lg:col-span-5">
            <Skeleton className="h-5 w-36 rounded-md" />
            <div className="grid grid-cols-3 gap-2">
              {SMALL_CARD_SLOTS.map((slot) => {
                return <Skeleton key={slot} className="aspect-square w-full rounded-xl" />;
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดระบบจัดการแอดมิน"
      className="flex min-h-screen bg-[#faf9f6]"
    >
      <span className="sr-only">กำลังโหลดข้อมูล...</span>

      {/* Desktop Teal Sidebar */}
      <aside className="hidden w-[256px] shrink-0 bg-teal-800 p-4 lg:block">
        <div className="space-y-4">
          <div className="flex items-center gap-3 border-b border-teal-700 pb-4">
            <div className="h-10 w-10 rounded-xl bg-teal-700/80" />
            <div className="flex-1 space-y-1.5">
              <div className="h-4 w-28 rounded-md bg-teal-700/80" />
              <div className="h-3 w-20 rounded-md bg-teal-700/60" />
            </div>
          </div>
          <div className="space-y-2">
            {CATEGORY_SLOTS.slice(0, 6).map((slot) => {
              return (
                <div
                  key={slot}
                  className="h-10 w-full rounded-xl bg-teal-700/60"
                />
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-64 rounded-md" />
            <Skeleton className="h-4 w-80 max-w-full rounded-md" />
          </div>
          <Skeleton className="hidden h-9 w-36 rounded-full md:block" />
        </div>

        {/* 2x2 / 4-col KPI Grid */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {KPI_SLOTS.map((slot) => {
            return (
              <div key={slot} className="kb-card space-y-2 rounded-2xl p-4">
                <Skeleton className="h-3.5 w-24 rounded-md" />
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-3 w-28 rounded-md" />
              </div>
            );
          })}
        </div>

        {/* Emergency control card */}
        <div className="kb-card space-y-3 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-44 rounded-md" />
            <Skeleton className="h-8 w-16 rounded-full" />
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>

        {/* Queue & Delivery Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="kb-card space-y-3 rounded-2xl p-5">
            <Skeleton className="h-5 w-40 rounded-md" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <div className="kb-card space-y-3 rounded-2xl p-5">
            <Skeleton className="h-5 w-44 rounded-md" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SimplePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดข้อมูล"
      className="min-h-screen bg-[#faf9f6] pb-12 pt-4 md:pt-6"
    >
      <span className="sr-only">กำลังโหลดข้อมูล...</span>

      <div className="mx-auto max-w-3xl space-y-4 px-4 md:px-6">
        <div className="kb-card flex items-center gap-3.5 rounded-2xl p-4 md:p-5">
          <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-3.5 w-64 max-w-full rounded-md" />
          </div>
        </div>
        {SMALL_CARD_SLOTS.map((slot) => {
          return <Skeleton key={slot} className="h-24 w-full rounded-2xl" />;
        })}
      </div>
    </div>
  );
}
