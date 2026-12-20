interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "" }: SkeletonProps) {
  const combinedClass = `kb-skeleton rounded-xl ${className}`.trim();
  return <div aria-hidden="true" className={combinedClass} />;
}
