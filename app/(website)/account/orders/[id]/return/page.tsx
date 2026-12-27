import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import { getSession } from "@/lib/auth/session";
import { RETURN_WINDOW_DAYS } from "@/lib/store/policies";
import {
  fetchCustomerApi,
  type ReturnEligibilityResponse,
} from "../../_lib";
import ReturnRequestForm from "./ReturnRequestForm";

export default async function CustomerReturnPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || session.user.role !== "customer") {
    redirect("/login");
  }

  const { id } = await params;
  const result = await fetchCustomerApi<ReturnEligibilityResponse>(
    `/api/account/orders/${encodeURIComponent(id)}/return`
  );

  if (result.status === 401 || result.status === 403) {
    redirect("/login");
  }
  if (result.status === 404 || result.status === 400) {
    notFound();
  }
  if (result.status !== 200) {
    throw new Error("Unable to load return eligibility.");
  }

  const data = result.data;
  const eligibleOrder = data.eligible ? data.order : undefined;

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <Link
          href={`/account/orders/${id}`}
          className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
        >
          ← Back to order
        </Link>
        <div className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
            CLOTHIX
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-gray-900">
            Return / Exchange
          </h1>
          <p className="mt-3 text-sm text-gray-500">
            Submit a request within {RETURN_WINDOW_DAYS} days of delivery.
          </p>
        </div>

        {eligibleOrder ? (
          <div className="mt-10">
            <ReturnRequestForm order={eligibleOrder} />
          </div>
        ) : data.request ? (
          <div className="mt-10">
            <ReturnRequestForm
              order={{
                id,
                deliveredAt: null,
                returnWindowEndsAt: "",
                items: [],
              }}
              initialRequest={data.request}
            />
          </div>
        ) : (
          <section className="mt-10 rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              This order is not eligible
            </h2>
            <p className="mt-3 text-sm text-gray-500">
              {data.reason === "window-expired"
                ? `The ${RETURN_WINDOW_DAYS}-day return window has ended.`
                : data.reason === "not-delivered"
                  ? "This order has not been delivered yet."
                  : "A delivery date is required to submit a return request."}
            </p>
            <Link
              href={`/account/orders/${id}`}
              className="mt-6 inline-flex rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800"
            >
              Back to order
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
