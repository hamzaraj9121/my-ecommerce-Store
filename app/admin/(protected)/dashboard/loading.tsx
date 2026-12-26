export default function AdminDashboardLoading() {
  return (
    <main
      aria-label="Loading dashboard"
      className="min-w-0 animate-pulse px-4 py-6 sm:px-6 sm:py-8 lg:px-10"
    >
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-6 border-b border-slate-200 pb-6">
          <div className="h-3 w-28 rounded bg-slate-200" />
          <div className="mt-3 h-8 w-52 rounded bg-slate-200" />
          <div className="mt-2 h-4 w-64 max-w-full rounded bg-slate-200" />
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-36 rounded-2xl border border-slate-100 bg-white"
              />
            ))}
          </div>
          <div className="h-80 rounded-2xl border border-slate-100 bg-white" />
          <div className="h-80 rounded-2xl border border-slate-100 bg-white" />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-[2fr_1fr]">
          <div className="h-80 rounded-2xl border border-slate-100 bg-white" />
          <div className="h-80 rounded-2xl border border-slate-100 bg-white" />
        </div>
      </div>
    </main>
  );
}
