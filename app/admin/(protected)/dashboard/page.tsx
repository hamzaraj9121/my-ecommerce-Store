import Link from "next/link";
import {
  ArrowUpRight,
  CircleAlert,
  Package,
  RotateCcw,
  ShoppingBag,
  Users,
} from "lucide-react";
import {
  getAdminDashboardData,
  type AdminDashboardData,
} from "@/lib/admin/dashboard";
import type { OrderStatus } from "@/models/order";

const currency = new Intl.NumberFormat("en-PK", {
  maximumFractionDigits: 0,
});

const orderStatusStyles: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-sky-50 text-sky-700",
  processing: "bg-indigo-50 text-indigo-700",
  shipped: "bg-violet-50 text-violet-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-rose-50 text-rose-700",
};

const chartStatusColors: Record<OrderStatus, string> = {
  pending: "#f59e0b",
  confirmed: "#38bdf8",
  processing: "#6366f1",
  shipped: "#8b5cf6",
  delivered: "#10b981",
  cancelled: "#f43f5e",
};

function formatCurrency(amount: number): string {
  return `Rs. ${currency.format(amount)}`;
}

function formatPakistanDate(value: string | null): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-PK", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Karachi",
  }).format(date);
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  iconClass,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof ShoppingBag;
  iconClass: string;
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
        </div>
        <span
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}

function OrderStatusChart({
  statuses,
}: {
  statuses: AdminDashboardData["orderStatuses"];
}) {
  const total = statuses.reduce((sum, item) => sum + item.count, 0);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Order status</h2>
          <p className="mt-1 text-xs text-slate-500">All orders</p>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          View orders <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>

      {total === 0 ? (
        <div className="flex min-h-48 items-center justify-center text-sm text-slate-500">
          No orders to chart yet.
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <div className="relative h-36 w-36 shrink-0">
            <svg
              viewBox="0 0 120 120"
              role="img"
              aria-label={`${total} orders grouped by status`}
              className="h-full w-full -rotate-90"
            >
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="16"
              />
              {statuses.map(({ status, count }, index) => {
                if (count === 0) {
                  return null;
                }
                const length = (count / total) * circumference;
                const precedingCount = statuses
                  .slice(0, index)
                  .reduce((sum, item) => sum + item.count, 0);
                return (
                  <circle
                    key={status}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={chartStatusColors[status]}
                    strokeWidth="16"
                    strokeDasharray={`${length} ${circumference - length}`}
                    strokeDashoffset={
                      -(precedingCount / total) * circumference
                    }
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-950">{total}</span>
              <span className="text-[11px] text-slate-500">orders</span>
            </div>
          </div>
          <ul className="grid w-full grid-cols-2 gap-x-3 gap-y-2 text-xs sm:w-auto sm:grid-cols-1">
            {statuses.map(({ status, count }) => (
              <li key={status} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: chartStatusColors[status] }}
                />
                <span className="capitalize text-slate-600">{status}</span>
                <span className="ml-auto font-semibold text-slate-900">
                  {count}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function MonthlyUnitsChart({
  months,
}: {
  months: AdminDashboardData["monthlyUnits"];
}) {
  const maxUnits = Math.max(1, ...months.map(({ units }) => units));
  const hasUnits = months.some(({ units }) => units > 0);

  return (
    <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Units sold</h2>
          <p className="mt-1 text-xs text-slate-500">
            Delivered items · last 6 months
          </p>
        </div>
        <ShoppingBag
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-emerald-500"
        />
      </div>
      {!hasUnits ? (
        <div className="flex min-h-48 items-center justify-center text-sm text-slate-500">
          No delivered units in this period.
        </div>
      ) : (
        <>
          <div
            role="img"
            aria-label="Delivered units by month"
            className="mt-5 flex h-36 items-end justify-between gap-2 border-b border-slate-100 px-1"
          >
            {months.map(({ month, label, units }) => (
              <div
                key={month}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-[10px] font-medium text-slate-500">
                  {units > 0 ? units : ""}
                </span>
                <div
                  className="w-full max-w-8 rounded-t-md bg-emerald-400 transition-all"
                  style={{
                    height: `${units > 0 ? Math.max(8, (units / maxUnits) * 88) : 3}px`,
                  }}
                />
                <span className="pb-2 text-[10px] text-slate-500">{label}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function RecentOrdersTable({
  orders,
}: {
  orders: AdminDashboardData["recentOrders"];
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-bold text-slate-900">Recent orders</h2>
          <p className="mt-1 text-xs text-slate-500">Latest orders received</p>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          View all <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
      {orders.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-slate-500">
          No orders have been placed yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                    {formatPakistanDate(order.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">
                      {order.customer}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {order.email}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                    {formatCurrency(order.total)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {order.paymentMethod}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${orderStatusStyles[order.status]}`}
                    >
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function LowStockList({
  products,
}: {
  products: AdminDashboardData["lowStockProducts"];
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-bold text-slate-900">Low stock</h2>
          <p className="mt-1 text-xs text-slate-500">5 units or fewer</p>
        </div>
        <Link
          href="/admin/products"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          Restock <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
      {products.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-slate-500">
          No low-stock products. Stock levels look good.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 px-5 sm:px-6">
          {products.map((product) => (
            <li
              key={product.id}
              className="flex min-w-0 items-center justify-between gap-3 py-4"
            >
              <span className="min-w-0 truncate text-sm font-medium text-slate-700">
                {product.name}
              </span>
              <span className="shrink-0 text-sm font-semibold text-rose-600">
                {product.stock} left
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DashboardError() {
  return (
    <main className="min-w-0 px-4 py-8 text-slate-950 sm:px-6 lg:px-10">
      <section
        role="alert"
        className="mx-auto flex max-w-2xl items-start gap-3 rounded-2xl border border-rose-200 bg-white p-6 shadow-sm"
      >
        <CircleAlert
          aria-hidden="true"
          className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
        />
        <div>
          <h1 className="font-semibold text-slate-900">
            Dashboard data is unavailable
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            We couldn&apos;t load the latest store metrics. Please try again.
          </p>
          <a
            href="/admin/dashboard"
            className="mt-4 inline-flex rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Try again
          </a>
        </div>
      </section>
    </main>
  );
}

function AdminDashboard({ data }: { data: AdminDashboardData }) {
  return (
    <main className="min-w-0 px-4 py-6 text-slate-950 sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto min-w-0 max-w-[1600px]">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-600">
              CLOTHIX Admin
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Store overview
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Your store performance at a glance.
            </p>
          </div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Package aria-hidden="true" className="h-4 w-4" />
            Manage products
          </Link>
        </header>

        <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 xl:col-span-4 xl:grid-cols-2">
            <MetricCard
              label="Total sales"
              value={formatCurrency(data.metrics.totalSales)}
              detail="Delivered orders less recorded refunds"
              icon={ShoppingBag}
              iconClass="bg-sky-50 text-sky-600"
            />
            <MetricCard
              label="Total orders"
              value={currency.format(data.metrics.totalOrders)}
              detail="All orders received"
              icon={Package}
              iconClass="bg-emerald-50 text-emerald-600"
            />
            <MetricCard
              label="Open returns"
              value={currency.format(data.metrics.openReturns)}
              detail="Awaiting completion"
              icon={RotateCcw}
              iconClass="bg-orange-50 text-orange-600"
            />
            <MetricCard
              label="Customers"
              value={currency.format(data.metrics.customers)}
              detail="Registered customer accounts"
              icon={Users}
              iconClass="bg-violet-50 text-violet-600"
            />
          </div>

          <div className="min-w-0 xl:col-span-4">
            <OrderStatusChart statuses={data.orderStatuses} />
          </div>
          <div className="min-w-0 xl:col-span-4">
            <MonthlyUnitsChart months={data.monthlyUnits} />
          </div>
        </section>

        <section className="mt-4 grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
          <RecentOrdersTable orders={data.recentOrders} />
          <LowStockList products={data.lowStockProducts} />
        </section>
      </div>
    </main>
  );
}

async function loadDashboardData(): Promise<AdminDashboardData | null> {
  try {
    return await getAdminDashboardData();
  } catch (error) {
    console.error("Admin dashboard data load failed:", error);
    return null;
  }
}

export default async function AdminDashboardPage() {
  const data = await loadDashboardData();
  return data ? <AdminDashboard data={data} /> : <DashboardError />;
}
