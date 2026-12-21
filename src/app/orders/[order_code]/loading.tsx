export default function Loading() {
  return (
    <div className="min-h-full bg-[#faf9f6] px-4 py-6 md:px-6">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="kb-skeleton h-36 rounded-3xl" />
        <div className="kb-skeleton h-44 rounded-3xl" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <div className="kb-skeleton h-64 rounded-3xl md:col-span-7" />
          <div className="kb-skeleton h-64 rounded-3xl md:col-span-5" />
        </div>
      </div>
    </div>
  );
}
