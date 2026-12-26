import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { getSession } from "@/lib/auth/session";
import {
  fetchCustomerApi,
  type CustomerOrdersResponse,
} from "./_lib";
import {
  formatCurrency,
  formatDate,
  OrderStatusBadge,
} from "./_components";

export default async function CustomerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const session = await getSession();
  if (!session || session.user.role !== "customer") {
    redirect("/login");
  }

  const { page: requestedPage } = await searchParams;
  const page =
    typeof requestedPage === "string" ? requestedPage : "1";
  const result = await fetchCustomerApi<CustomerOrdersResponse>(
    `/api/account/orders?page=${encodeURIComponent(page)}`
  );

  if (result.status === 401 || result.status === 403) {
    redirect("/login");
  }
  if (result.status !== 200) {
    throw new Error("Unable to load customer orders.");
  }

  const { orders, pagination } = result.data;
  const hasPreviousPage = pagination.page > 1;
  const hasNextPage = pagination.page < pagination.totalPages;

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <Link
          href="/account"
          className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
        >
          ← Back to account
        </Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
          Customer account
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-900">
          My orders
        </h1>
        <p className="mt-3 text-sm text-gray-500">
          Review your order history and delivery progress.
        </p>

        {orders.length === 0 ? (
          <section className="mt-10 rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center sm:px-8">
            <h2 className="text-xl font-semibold text-gray-900">
              No orders yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              When you place an order, it will appear here.
            </p>
            <Link
              href="/collections"
              className="mt-6 inline-flex rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800"
            >
              Continue shopping
            </Link>
          </section>
        ) : (
          <>
            <div className="mt-10 space-y-4">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="font-mono text-sm font-semibold text-gray-900">
                          #{order.id.slice(-8).toUpperCase()}
                        </p>
                        <OrderStatusBadge status={order.orderStatus} />
                      </div>
                      <p className="mt-3 text-sm text-gray-500">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-end justify-between gap-6 sm:block sm:text-right">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-gray-500">
                          Total
                        </p>
                        <p className="mt-1 text-lg font-semibold text-gray-900">
                          {formatCurrency(order.total)}
                        </p>
                      </div>
                      <Link
                        href={`/account/orders/${order.id}`}
                        className="mt-0 inline-flex text-sm font-semibold text-blue-600 transition hover:text-blue-800 sm:mt-3"
                      >
                        View order →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {pagination.totalPages > 1 ? (
              <nav
                aria-label="Order history pagination"
                className="mt-8 flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3"
              >
                {hasPreviousPage ? (
                  <Link
                    href={`/account/orders?page=${pagination.page - 1}`}
                    className="text-sm font-semibold text-gray-700 hover:text-gray-950"
                  >
                    ← Previous
                  </Link>
                ) : (
                  <span className="text-sm text-gray-300">← Previous</span>
                )}
                <span className="text-sm text-gray-500">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                {hasNextPage ? (
                  <Link
                    href={`/account/orders?page=${pagination.page + 1}`}
                    className="text-sm font-semibold text-gray-700 hover:text-gray-950"
                  >
                    Next →
                  </Link>
                ) : (
                  <span className="text-sm text-gray-300">Next →</span>
                )}
              </nav>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
