"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Package, RefreshCw, X } from "lucide-react";
import type { OrderStatus } from "@/models/order";

type OrderItem = {
  productId: string;
  name: string;
  slug: string;
  image?: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
};

type AdminOrder = {
  _id: string;
  customer: {
    fullName: string;
    phoneNumber: string;
    address: string;
    city: string;
    email: string;
    postalCode: string;
    orderNote?: string;
  };
  items: OrderItem[];
  subtotal: number;
  shippingPrice: number;
  total: number;
  shippingMethod: string;
  paymentMethod: string;
  orderStatus: OrderStatus;
  createdAt: string;
};

interface OrdersResponse {
  orders: AdminOrder[];
  pagination: {
    page: number;
    total: number;
    totalPages: number;
  };
}

function isOrdersResponse(value: unknown): value is OrdersResponse {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const response = value as Record<string, unknown>;
  if (
    !Array.isArray(response.orders) ||
    typeof response.pagination !== "object" ||
    response.pagination === null ||
    Array.isArray(response.pagination)
  ) {
    return false;
  }
  const pagination = response.pagination as Record<string, unknown>;
  return (
    typeof pagination.page === "number" &&
    typeof pagination.total === "number" &&
    typeof pagination.totalPages === "number"
  );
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

const statuses: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const statusClasses: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-sky-50 text-sky-700",
  processing: "bg-indigo-50 text-indigo-700",
  shipped: "bg-violet-50 text-violet-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-rose-50 text-rose-700",
};
const money = (value: number) => `Rs. ${value.toLocaleString()}`;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/orders?page=${page}&limit=50`, { cache: "no-store" });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(getResponseMessage(result) || "Unable to load orders.");
      }
      if (!isOrdersResponse(result)) {
        throw new Error("The orders API returned an invalid response.");
      }
      setOrders(result.orders);
      setTotalPages(Math.max(1, result.pagination.totalPages));
      setTotalOrders(result.pagination.total);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchOrders();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchOrders]);

  const openOrder = async (id: string) => {
    try {
      const response = await fetch(`/api/orders/${id}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load order.");
      setSelectedOrder(result);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Unable to load order.");
    }
  };

  const updateStatus = async (order: AdminOrder, orderStatus: OrderStatus) => {
    setUpdatingId(order._id);
    setError("");
    try {
      const response = await fetch(`/api/orders/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to update order.");
      setOrders((current) => current.map((item) => (item._id === order._id ? result : item)));
      setSelectedOrder(result);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update order.");
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <main className="min-h-screen bg-[#f6f7f9] px-4 py-8 text-slate-950 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-7 sm:flex-row sm:items-end">
          <div><p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">Admin workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Orders Management</h1><p className="mt-2 text-sm text-slate-500">Review every customer order and keep fulfillment moving.</p></div>
          <button type="button" onClick={() => void fetchOrders()} className="inline-flex items-center gap-2 self-start border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:border-slate-950 sm:self-auto" title="Refresh orders"><RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Refresh</button>
        </header>
        {error ? <p className="mt-5 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
        <section className="mt-8 overflow-hidden border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">All orders <span className="ml-1 text-sm font-normal text-slate-400">{totalOrders}</span></h2><Package className="h-5 w-5 text-slate-400" /></div>
          {loading ? <div className="p-16 text-center text-sm text-slate-500">Loading orders...</div> : orders.length === 0 ? <div className="p-16 text-center text-sm text-slate-500">No customer orders yet.</div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Date</th><th className="px-5 py-3" /></tr></thead><tbody className="divide-y divide-slate-100">{orders.map((order) => <tr key={order._id} className="hover:bg-slate-50"><td className="px-5 py-4 font-mono text-xs text-slate-500">#{order._id.slice(-8).toUpperCase()}</td><td className="px-5 py-4"><p className="font-semibold">{order.customer.fullName}</p><p className="mt-1 text-xs text-slate-500">{order.customer.email}</p></td><td className="px-5 py-4 font-semibold">{money(order.total)}</td><td className="px-5 py-4"><span className={`inline-flex px-2.5 py-1 text-xs font-semibold capitalize ${statusClasses[order.orderStatus]}`}>{order.orderStatus}</span></td><td className="whitespace-nowrap px-5 py-4 text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</td><td className="px-5 py-4 text-right"><button type="button" onClick={() => void openOrder(order._id)} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-800">Details <ChevronRight className="h-4 w-4" /></button></td></tr>)}</tbody></table></div>}
        </section>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="border border-slate-300 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages || loading}
              className="border border-slate-300 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      {selectedOrder ? <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/30" onClick={() => setSelectedOrder(null)}><aside className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between border-b border-slate-200 pb-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Order details</p><h2 className="mt-1 text-2xl font-semibold">#{selectedOrder._id.slice(-8).toUpperCase()}</h2></div><button type="button" onClick={() => setSelectedOrder(null)} title="Close details" className="p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div><div className="mt-6 flex items-center justify-between gap-4"><span className={`inline-flex px-3 py-1.5 text-sm font-semibold capitalize ${statusClasses[selectedOrder.orderStatus]}`}>{selectedOrder.orderStatus}</span><select aria-label="Update order status" value={selectedOrder.orderStatus} disabled={Boolean(updatingId) || selectedOrder.orderStatus === "delivered" || selectedOrder.orderStatus === "cancelled"} onChange={(event) => void updateStatus(selectedOrder, event.target.value as OrderStatus)} className="border border-slate-300 bg-white px-3 py-2 text-sm"><option value="" disabled>Change status</option>{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></div><section className="mt-7 border-b border-slate-200 pb-6"><h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Customer information</h3><dl className="mt-4 grid gap-3 text-sm"><div><dt className="text-slate-500">Name</dt><dd className="font-medium">{selectedOrder.customer.fullName}</dd></div><div><dt className="text-slate-500">Contact</dt><dd className="font-medium">{selectedOrder.customer.email} · {selectedOrder.customer.phoneNumber}</dd></div><div><dt className="text-slate-500">Shipping address</dt><dd className="font-medium">{selectedOrder.customer.address}, {selectedOrder.customer.city}, {selectedOrder.customer.postalCode}</dd></div>{selectedOrder.customer.orderNote ? <div><dt className="text-slate-500">Order note</dt><dd className="font-medium">{selectedOrder.customer.orderNote}</dd></div> : null}</dl></section><section className="mt-7"><h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Products</h3><div className="mt-4 divide-y divide-slate-100">{selectedOrder.items.map((item) => <div key={`${item.productId}-${item.size}-${item.color}`} className="flex justify-between gap-4 py-4 first:pt-0"><div><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs text-slate-500">Qty {item.quantity}{item.size ? ` · Size ${item.size}` : ""}{item.color ? ` · ${item.color}` : ""}</p></div><p className="font-semibold">{money(item.price * item.quantity)}</p></div>)}</div><dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm"><div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{money(selectedOrder.subtotal)}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Shipping</dt><dd>{money(selectedOrder.shippingPrice)}</dd></div><div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold"><dt>Total</dt><dd>{money(selectedOrder.total)}</dd></div></dl></section><div className="mt-6 text-xs text-slate-500">{selectedOrder.shippingMethod} · {selectedOrder.paymentMethod}</div></aside></div> : null}
    </main>
  );
}