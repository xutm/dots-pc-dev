'use client';

/** Basic skeleton block — just a pulsing rounded rectangle. */
export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`animate-pulse bg-black/[0.06] rounded-md ${className}`} style={style} />;
}

/** Skeleton for a table row with cells matching admin skill tables. */
export function SkeletonTableRow({ cols = 6 }: { cols?: number }) {
  return (
    <tr className="border-b border-[rgba(0,0,0,0.04)]">
      <td className="px-8 py-3.5">
        <div className="flex items-center gap-3">
          <Skeleton className="w-9 h-9 rounded-lg" />
          <div className="flex-1 flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-[45%]" />
            <Skeleton className="h-2.5 w-[70%]" />
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5"><Skeleton className="h-3.5 w-8" /></td>
      <td className="px-4 py-3.5"><Skeleton className="h-3.5 w-10" /></td>
      <td className="px-4 py-3.5"><Skeleton className="h-5 w-14 rounded" /></td>
      <td className="px-4 py-3.5"><Skeleton className="h-3.5 w-20" /></td>
      <td className="px-8 py-3.5 text-right"><Skeleton className="h-7 w-16 rounded-lg ml-auto" /></td>
    </tr>
  );
}

/** Skeleton for a drag-sortable skill row. */
export function SkeletonSortRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[rgba(0,0,0,0.06)] bg-white">
      <Skeleton className="w-4 h-4" />
      <Skeleton className="w-6 h-4" />
      <Skeleton className="w-9 h-9 rounded-lg" />
      <div className="flex-1 flex flex-col gap-1.5">
        <Skeleton className="h-3.5 w-[40%]" />
        <Skeleton className="h-2.5 w-[65%]" />
      </div>
      <div className="flex gap-1">
        <Skeleton className="w-7 h-7 rounded-md" />
        <Skeleton className="w-7 h-7 rounded-md" />
      </div>
    </div>
  );
}
