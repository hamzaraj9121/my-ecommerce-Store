import Link from "next/link";
import Header from "@/components/Header";

export default function CustomerOrderNotFound() {
  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-6 pb-16 pt-32 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
          Customer account
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-900">
          Order not found
        </h1>
        <p className="mt-3 max-w-md text-sm text-gray-500">
          This order does not exist or is not associated with your account.
        </p>
        <Link
          href="/account/orders"
          className="mt-8 rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800"
        >
          Back to all orders
        </Link>
      </div>
    </main>
  );
}
