'use client';

function SkeletonBox({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-slate-200 rounded-xl ${className ?? ''}`} />;
}

export function DashboardSkeleton() {
  return (
    <div data-testid="dashboard-skeleton" className="p-6 max-w-7xl mx-auto space-y-6">
      <SkeletonBox className="h-16 w-72" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBox key={i} className="h-24" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 space-y-4">
          <SkeletonBox className="h-48" />
          <SkeletonBox className="h-64" />
        </div>
        <div className="space-y-4">
          <SkeletonBox className="h-48" />
          <SkeletonBox className="h-32" />
        </div>
      </div>
    </div>
  );
}
