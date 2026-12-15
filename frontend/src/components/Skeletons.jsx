export function DashboardHeroSkeleton() {
  return (
    <div className="space-y-4">
      <div className="ios-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-3 w-28 rounded-full ios-shimmer" />
            <div className="h-9 w-40 rounded-full ios-shimmer" />
          </div>
          <div className="h-11 w-32 rounded-full ios-shimmer" />
        </div>
      </div>

      <div className="h-40 rounded-[24px] ios-shimmer" />
    </div>
  );
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className={`grid grid-cols-2 ${count >= 3 ? 'sm:grid-cols-3' : ''} gap-3 sm:gap-4`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ios-card h-26 p-4 space-y-3">
          <div className="flex justify-between items-center">
            <div className="h-3 w-16 rounded-full ios-shimmer" />
            <div className="w-8 h-8 rounded-2xl ios-shimmer" />
          </div>
          <div className="h-6 w-24 rounded-full ios-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div className="ios-card divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl ios-shimmer shrink-0" />
            <div className="space-y-2">
              <div className="h-3.5 w-32 rounded-full ios-shimmer" />
              <div className="h-2.5 w-20 rounded-full ios-shimmer" />
            </div>
          </div>
          <div className="h-4 w-16 rounded-full ios-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div className="space-y-4">
      <div className="ios-card p-5 space-y-3">
        <div className="h-3 w-28 rounded-full ios-shimmer" />
        <div className="h-8 w-44 rounded-full ios-shimmer" />
      </div>

      <div className="ios-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-5 w-32 rounded-full ios-shimmer" />
          <div className="flex gap-2">
            <div className="w-8 h-8 rounded-full ios-shimmer" />
            <div className="w-8 h-8 rounded-full ios-shimmer" />
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-12 rounded-2xl ios-shimmer" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-4">
      <div className="ios-card p-5 flex items-center gap-4">
        <div className="w-16 h-16 rounded-3xl ios-shimmer shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-36 rounded-full ios-shimmer" />
          <div className="h-3 w-28 rounded-full ios-shimmer" />
        </div>
      </div>
      <div className="ios-card h-44 p-5 space-y-3">
        <div className="h-4 w-32 rounded-full ios-shimmer" />
        <div className="h-11 w-full rounded-2xl ios-shimmer" />
        <div className="h-11 w-full rounded-2xl ios-shimmer" />
      </div>
    </div>
  );
}
