import { Skeleton } from "@/components/ui/skeleton"

/** Loading placeholder for a page: a KPI row and a block of table lines. */
export function PageSkeleton({ rows = 6, kpis = 4 }: { rows?: number; kpis?: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      {kpis > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: kpis }, (_, i) => (
            <Skeleton key={i} className="h-[7.5rem] rounded-xl" />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    </div>
  )
}
