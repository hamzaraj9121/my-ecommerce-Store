import Header from "@/components/Header";

export default function CustomerOrdersLoading() {
  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-5xl animate-pulse px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <div className="h-4 w-28 rounded bg-gray-200" />
        <div className="mt-8 h-3 w-36 rounded bg-gray-200" />
        <div className="mt-4 h-9 w-48 rounded bg-gray-200" />
        <div className="mt-4 h-4 w-72 max-w-full rounded bg-gray-200" />
        <div className="mt-10 space-y-4">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-32 rounded-2xl border border-gray-200 bg-white"
            />
          ))}
        </div>
      </div>
    </main>
  );
}
