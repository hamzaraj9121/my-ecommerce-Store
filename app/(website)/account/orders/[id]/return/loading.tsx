import Header from "@/components/Header";

export default function CustomerReturnLoading() {
  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-5xl animate-pulse px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <div className="h-4 w-28 rounded bg-gray-200" />
        <div className="mt-8 h-3 w-24 rounded bg-gray-200" />
        <div className="mt-4 h-9 w-64 rounded bg-gray-200" />
        <div className="mt-10 h-96 rounded-2xl border border-gray-200 bg-white" />
      </div>
    </main>
  );
}
