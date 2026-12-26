"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type ReturnRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "received"
  | "completed";

interface ReturnRequestItem {
  productId: string;
  size: string;
  color: string;
  quantity: number;
  reason: string;
  resellable?: boolean | null;
}

interface ReturnRequestDetail {
  id: string;
  orderId: string;
  type: "return" | "exchange";
  status: ReturnRequestStatus;
  items: ReturnRequestItem[];
  requestedSize: string;
  requestedColor: string;
  description: string;
  statusHistory: Array<{
    status: ReturnRequestStatus;
    createdAt: string;
    note: string;
  }>;
  receivedAt: string | null;
  restockApplied: boolean;
  exchangeStockReserved: boolean;
  exchangeStockReleased: boolean;
  outcome: "refunded" | "exchanged" | null;
  refundMethod: string;
  refundedAt: string | null;
  adminNote: string;
  createdAt: string | null;
}

interface OrderDetail {
  id: string;
  customer: {
    fullName: string;
    phoneNumber: string;
    email: string;
    address: string;
    city: string;
    postalCode: string;
    orderNote?: string;
  };
  items: Array<{
    productId: string;
    name: string;
    slug: string;
    image?: string;
    price: number;
    quantity: number;
    size?: string;
    color?: string;
  }>;
  createdAt: string | null;
  orderStatus: string;
  deliveredAt: string | null;
  subtotal: number;
  shippingPrice: number;
  total: number;
  paymentMethod: string;
  shippingMethod: string;
}

interface DetailResponse {
  request: ReturnRequestDetail;
  order: OrderDetail;
}

function getResponseMessage(value: unknown): string | null {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "message" in value &&
    typeof value.message === "string"
  ) {
    return value.message;
  }
  return null;
}

function itemKey(item: {
  productId: string;
  size?: string;
  color?: string;
}) {
  return `${item.productId}|${item.size ?? ""}|${item.color ?? ""}`;
}

export default function AdminReturnRequestDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState("");
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [refundMethod, setRefundMethod] = useState("");
  const [refundDate, setRefundDate] = useState("");
  const [resellable, setResellable] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void params.then((value) => setId(value.id));
  }, [params]);

  useEffect(() => {
    if (!id) return;
    const fetchDetail = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/admin/return-requests/${id}`, {
          cache: "no-store",
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getResponseMessage(result) || "Unable to load return request."
          );
        }
        const data = result as DetailResponse;
        setDetail(data);
        setResellable(
          Object.fromEntries(
            data.request.items.map((item) => [
              itemKey(item),
              item.resellable ?? true,
            ])
          )
        );
      } catch (fetchError) {
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Unable to load return request."
        );
      } finally {
        setLoading(false);
      }
    };
    void fetchDetail();
  }, [id]);

  async function updateRequest(
    action: "approve" | "reject" | "receive" | "complete",
    outcome: "refunded" | "exchanged" | "" = ""
  ) {
    if (!detail || updating) return;
    setUpdating(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/return-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          note,
          outcome,
          refundMethod: action === "complete" ? refundMethod : "",
          refundDate: action === "complete" ? refundDate : "",
          resellableItems:
            action === "receive" && detail.request.type === "return"
              ? detail.request.items.map((item) => ({
                  productId: item.productId,
                  size: item.size,
                  color: item.color,
                  resellable: resellable[itemKey(item)] ?? true,
                }))
              : [],
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) || "Unable to update return request."
        );
      }
      const data = result as { request: ReturnRequestDetail };
      setDetail((current) =>
        current ? { ...current, request: data.request } : current
      );
      setNote("");
      setRefundMethod("");
      setRefundDate("");
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update return request."
      );
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f6f7f9] px-4 py-12 text-slate-950">
        <div className="mx-auto max-w-6xl text-sm text-slate-500">
          Loading request...
        </div>
      </main>
    );
  }

  if (!detail) {
    return (
      <main className="min-h-screen bg-[#f6f7f9] px-4 py-12 text-slate-950">
        <div className="mx-auto max-w-6xl">
          <p className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error || "Return request not found."}
          </p>
          <Link
            href="/admin/returns"
            className="mt-5 inline-block font-semibold text-indigo-600"
          >
            ← Back to requests
          </Link>
        </div>
      </main>
    );
  }

  const { request, order } = detail;
  const statusClasses: Record<ReturnRequestStatus, string> = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-sky-50 text-sky-700",
    rejected: "bg-rose-50 text-rose-700",
    received: "bg-violet-50 text-violet-700",
    completed: "bg-emerald-50 text-emerald-700",
  };
  const orderItemsByKey = new Map(
    order.items.map((item) => [itemKey(item), item])
  );
  const canReceive =
    request.status === "approved" && !request.receivedAt;
  const canComplete =
    request.status === "received" &&
    request.restockApplied;

  return (
    <main className="min-h-screen bg-[#f6f7f9] px-4 py-8 text-slate-950 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin/returns"
          className="text-sm font-semibold text-indigo-600"
        >
          ← Back to requests
        </Link>
        <header className="mt-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">
              Return request
            </p>
            <h1 className="mt-2 font-mono text-2xl font-semibold">
              #{request.id.slice(-8).toUpperCase()}
            </h1>
          </div>
          <span className={`inline-flex self-start rounded-full px-3 py-1 text-sm font-semibold capitalize ${statusClasses[request.status]}`}>
            {request.status}
          </span>
        </header>

        {error ? (
          <p className="mt-5 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </p>
        ) : null}

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <section className="border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Requested items</h2>
              <div className="mt-5 divide-y divide-slate-100">
                {request.items.map((item) => {
                  const orderItem = orderItemsByKey.get(itemKey(item));
                  return (
                    <article key={itemKey(item)} className="py-5 first:pt-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold">
                            {orderItem?.name ?? item.productId}
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            Qty {item.quantity}
                            {item.size ? ` · Size ${item.size}` : ""}
                            {item.color ? ` · ${item.color}` : ""}
                          </p>
                        </div>
                        <p className="text-sm font-medium capitalize">
                          {item.reason}
                        </p>
                      </div>
                      {canReceive && request.type === "return" ? (
                        <label className="mt-4 inline-flex items-center gap-2 text-sm text-slate-600">
                          <input
                            type="checkbox"
                            checked={resellable[itemKey(item)] ?? true}
                            onChange={(event) =>
                              setResellable((current) => ({
                                ...current,
                                [itemKey(item)]: event.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-indigo-600"
                          />
                          Resellable
                        </label>
                      ) : item.resellable !== null &&
                        item.resellable !== undefined ? (
                        <p className="mt-3 text-sm text-slate-500">
                          Resellable: {item.resellable ? "Yes" : "No"}
                        </p>
                      ) : null}
                    </article>
                  );
                })}
              </div>
              <dl className="mt-5 border-t border-slate-200 pt-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Request type</dt>
                  <dd className="font-medium capitalize">{request.type}</dd>
                </div>
                {request.requestedSize || request.requestedColor ? (
                  <div className="mt-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Requested exchange</dt>
                    <dd className="font-medium">
                      {request.requestedSize || "—"} /{" "}
                      {request.requestedColor || "—"}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section className="border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Customer description</h2>
              <p className="mt-4 whitespace-pre-wrap text-sm text-slate-600">
                {request.description || "No description provided."}
              </p>
            </section>

            <section className="border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Status history</h2>
              <ol className="mt-5 space-y-4">
                {request.statusHistory.map((entry, index) => (
                  <li key={`${entry.createdAt}-${index}`} className="border-l-2 border-slate-200 pl-4">
                    <p className="text-sm font-semibold capitalize">
                      {entry.status}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                    {entry.note ? (
                      <p className="mt-2 text-sm text-slate-600">
                        {entry.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Order</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-slate-500">Order number</dt>
                  <dd className="mt-1 font-mono font-medium">
                    #{order.id.slice(-8).toUpperCase()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Customer</dt>
                  <dd className="mt-1 font-medium">
                    {order.customer.fullName}
                  </dd>
                  <dd className="mt-1 text-slate-600">
                    {order.customer.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Delivery address</dt>
                  <dd className="mt-1 text-slate-600">
                    {order.customer.address}, {order.customer.city},{" "}
                    {order.customer.postalCode}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Admin action</h2>
              <label className="mt-4 block">
                <span className="mb-2 block text-sm font-medium text-slate-600">
                  Admin note (required to approve or reject)
                </span>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  className="w-full resize-y border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600"
                  placeholder="Visible to the customer"
                />
              </label>

              <div className="mt-5 space-y-3">
                {request.status === "pending" ? (
                  <>
                    <button
                      type="button"
                      disabled={updating || !note.trim()}
                      onClick={() => void updateRequest("approve")}
                      className="w-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={updating || !note.trim()}
                      onClick={() => void updateRequest("reject")}
                      className="w-full border border-rose-300 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </>
                ) : null}

                {canReceive ? (
                  <>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => void updateRequest("receive")}
                      className="w-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      Mark received
                    </button>
                  </>
                ) : null}

                {canComplete ? (
                  <>
                    {request.type === "return" ? (
                      <>
                        <label className="block">
                          <span className="mb-2 block text-sm font-medium text-slate-600">
                            Manual refund method
                          </span>
                          <input
                            value={refundMethod}
                            onChange={(event) =>
                              setRefundMethod(event.target.value)
                            }
                            maxLength={100}
                            className="w-full border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600"
                            placeholder="e.g. bank transfer"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-sm font-medium text-slate-600">
                            Refund date
                          </span>
                          <input
                            type="date"
                            value={refundDate}
                            onChange={(event) =>
                              setRefundDate(event.target.value)
                            }
                            className="w-full border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600"
                          />
                        </label>
                      </>
                    ) : null}
                    <button
                      type="button"
                      disabled={
                        updating ||
                        (request.type === "return" &&
                          (!refundMethod.trim() || !refundDate))
                      }
                      onClick={() =>
                        void updateRequest(
                          "complete",
                          request.type === "return"
                            ? "refunded"
                            : "exchanged"
                        )
                      }
                      className="w-full bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Mark {request.type === "return" ? "refunded" : "exchanged"}
                    </button>
                  </>
                ) : null}

                {request.status === "completed" ? (
                  <div className="text-sm text-slate-600">
                    <p>Completed as {request.outcome ?? "—"}.</p>
                    {request.outcome === "refunded" ? (
                      <p className="mt-2">
                        Refund: {request.refundMethod || "—"}
                        {request.refundedAt
                          ? ` · ${new Date(request.refundedAt).toISOString().slice(0, 10)}`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
