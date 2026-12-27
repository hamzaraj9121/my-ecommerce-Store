import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import { getSession } from "@/lib/auth/session";
import {
  fetchCustomerApi,
  type CustomerOrderResponse,
} from "../_lib";
import {
  formatCurrency,
  formatDate,
  OrderStatusBadge,
  ReturnRequestStatusBadge,
} from "../_components";

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || session.user.role !== "customer") {
    redirect("/login");
  }

  const { id } = await params;
  const result = await fetchCustomerApi<CustomerOrderResponse>(
    `/api/account/orders/${encodeURIComponent(id)}`
  );

  if (result.status === 401 || result.status === 403) {
    redirect("/login");
  }
  if (result.status === 404 || result.status === 400) {
    notFound();
  }
  if (result.status !== 200) {
    throw new Error("Unable to load the customer order.");
  }

  const { order } = result.data;
  const customer = order.customer;
  const canRequestReturn =
    order.returnEligible && !order.returnRequest;

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <Link
          href="/account/orders"
          className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
        >
          ← Back to all orders
        </Link>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
              Order details
            </p>
            <h1 className="mt-3 font-mono text-2xl font-semibold text-gray-900 sm:text-3xl">
              #{order.id.slice(-8).toUpperCase()}
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Placed {formatDate(order.createdAt)}
            </p>
          </div>
          <OrderStatusBadge status={order.orderStatus} />
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-gray-900">Items</h2>
            <div className="mt-5 divide-y divide-gray-200">
              {order.items.map((item) => (
                <article
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex gap-4 py-5 first:pt-0 last:pb-0"
                >
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="80px"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-gray-400">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-semibold text-gray-900 transition hover:text-blue-600"
                    >
                      {item.name}
                    </Link>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                      <span>Size: {item.size || "—"}</span>
                      <span>Color: {item.color || "—"}</span>
                      <span>Quantity: {item.quantity}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                      <p className="text-sm text-gray-500">
                        {formatCurrency(item.price)} each
                      </p>
                      <p className="font-semibold text-gray-900">
                        {formatCurrency(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Returns and exchanges
              </h2>
              <Link
                href="/return-policy"
                className="mt-3 inline-flex text-sm font-medium text-gray-600 underline underline-offset-4 transition hover:text-gray-900"
              >
                Read the return and exchange policy
              </Link>
            </section>

            {order.returnRequest ? (
              <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      Return / Exchange
                    </h2>
                    <p className="mt-2 text-sm text-gray-500">
                      Your {order.returnRequest.type} request is
                      {" "}
                      <span className="font-medium text-gray-900">
                        {order.returnRequest.status}
                      </span>
                      .
                    </p>
                    {order.returnRequest.adminNote ? (
                      <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                        Admin note: {order.returnRequest.adminNote}
                      </p>
                    ) : null}
                  </div>
                  <ReturnRequestStatusBadge
                    status={order.returnRequest.status}
                  />
                </div>
              </section>
            ) : canRequestReturn ? (
              <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  Return / Exchange
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  You can submit a request until{" "}
                  {formatDate(order.returnWindowEndsAt)}.
                </p>
                <Link
                  href={`/account/orders/${order.id}/return`}
                  className="mt-5 inline-flex rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800"
                >
                  Return / Exchange
                </Link>
              </section>
            ) : null}

            <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Order summary
              </h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-4 text-gray-600">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-gray-900">
                    {formatCurrency(order.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 text-gray-600">
                  <dt>Shipping</dt>
                  <dd className="font-medium text-gray-900">
                    {formatCurrency(order.shippingPrice)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-gray-200 pt-4 text-base font-semibold text-gray-900">
                  <dt>Total</dt>
                  <dd>{formatCurrency(order.total)}</dd>
                </div>
              </dl>
              <div className="mt-5 border-t border-gray-200 pt-5">
                <p className="text-xs uppercase tracking-wider text-gray-500">
                  Payment method
                </p>
                <p className="mt-2 text-sm font-medium text-gray-900">
                  {order.paymentMethod || "Not available"}
                </p>
                {order.shippingMethod ? (
                  <p className="mt-3 text-sm text-gray-500">
                    {order.shippingMethod}
                  </p>
                ) : null}
              </div>
            </section>

            {customer ? (
              <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  Delivery details
                </h2>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-gray-500">Name</dt>
                    <dd className="mt-1 font-medium text-gray-900">
                      {customer.fullName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Phone</dt>
                    <dd className="mt-1 text-gray-900">
                      {customer.phoneNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Email</dt>
                    <dd className="mt-1 break-words text-gray-900">
                      {customer.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Address</dt>
                    <dd className="mt-1 text-gray-900">
                      {customer.address}
                      <br />
                      {customer.city}, {customer.postalCode}
                    </dd>
                  </div>
                  {customer.orderNote ? (
                    <div>
                      <dt className="text-gray-500">Order note</dt>
                      <dd className="mt-1 whitespace-pre-wrap text-gray-900">
                        {customer.orderNote}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </section>
            ) : null}
          </aside>
        </div>
      </div>
    </main>
  );
}
