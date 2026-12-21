export default function Loading() {
  return (
    <div className="min-h-full bg-[#faf9f6] px-4 py-6 md:px-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="kb-skeleton h-36 rounded-3xl" />
        <div className="kb-skeleton h-10 w-80 rounded-full" />
        <div className="kb-skeleton h-48 rounded-3xl" />
        <div className="kb-skeleton h-48 rounded-3xl" />
      </div>
    </div>
  );
}
