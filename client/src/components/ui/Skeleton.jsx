export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-gray-200/70 ${className}`} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
      <Skeleton className="h-56 rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-6 w-1/2" />
      </div>
    </div>
  );
}
