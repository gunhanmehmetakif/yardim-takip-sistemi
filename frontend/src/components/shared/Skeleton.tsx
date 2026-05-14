import { cn } from '../../lib/utils';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={cn('animate-pulse rounded-md bg-muted', className)} />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-lg border bg-card p-5 shadow-sm space-y-3">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-20" />
    </div>
  );
}

export function SkeletonRow() {
  return (
    <tr className="border-b border-slate-800">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-full bg-slate-800" />
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-28 bg-slate-800" />
            <Skeleton className="h-3 w-36 bg-slate-800" />
          </div>
        </div>
      </td>
      <td className="px-4 py-3"><Skeleton className="h-5 w-20 rounded-full bg-slate-800" /></td>
      <td className="px-4 py-3"><Skeleton className="h-3 w-12 bg-slate-800" /></td>
      <td className="px-4 py-3"><Skeleton className="h-3 w-20 bg-slate-800" /></td>
      <td className="px-4 py-3"><Skeleton className="h-6 w-16 ml-auto bg-slate-800" /></td>
    </tr>
  );
}
