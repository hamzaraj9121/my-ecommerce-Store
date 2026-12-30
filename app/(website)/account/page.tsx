import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { getSession } from "@/lib/auth/session";

export default async function CustomerAccountPage() {
  const session = await getSession();
  if (!session || session.user.role !== "customer") {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-3xl px-6 pb-16 pt-32">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
          Customer account
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-900">
          My account
        </h1>
        <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <p className="text-sm text-gray-500">Signed in as</p>
          <p className="mt-2 text-xl font-semibold text-gray-900">
            {session.user.fullName}
          </p>
          <p className="mt-1 text-gray-600">{session.user.email}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/account/orders"
              className="inline-block rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800"
            >
              My orders
            </Link>
            <Link
              href="/account/tickets"
              className="inline-block rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold uppercase tracking-wider text-gray-700 transition hover:border-gray-500"
            >
              Support tickets
            </Link>
            <Link
              href="/collections"
              className="inline-block rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold uppercase tracking-wider text-gray-700 transition hover:border-gray-500"
            >
              Continue shopping
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
