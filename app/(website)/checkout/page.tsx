"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { hydrateCart } from "@/store/slices/cartslice";
import type { AppDispatch, RootState } from "@/store/store";
import {
  STANDARD_SHIPPING_METHOD,
  STANDARD_SHIPPING_PRICE,
} from "@/lib/validation/order";

type CheckoutStep = 1 | 2 | 3;

interface CustomerInformation {
  fullName: string;
  phoneNumber: string;
  address: string;
  city: string;
  email: string;
  postalCode: string;
  orderNote: string;
}

const initialCustomerInformation: CustomerInformation = {
  fullName: "",
  phoneNumber: "",
  address: "",
  city: "",
  email: "",
  postalCode: "",
  orderNote: "",
};

const shippingPrice = STANDARD_SHIPPING_PRICE;
const fieldLabels: Record<keyof CustomerInformation, string> = {
  fullName: "Full name",
  phoneNumber: "Phone number",
  address: "Address",
  city: "City",
  email: "Email",
  postalCode: "Postal code",
  orderNote: "Order note",
};

export default function CheckoutPage() {
  const dispatch = useDispatch<AppDispatch>();
  const items = useSelector((state: RootState) => state.cart.items);
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
  const total = subtotal + shippingPrice;
  const [step, setStep] = useState<CheckoutStep>(1);
  const [customer, setCustomer] = useState(initialCustomerInformation);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [orderId, setOrderId] = useState("");
  const idempotencyKeyRef = useRef<string | null>(null);

  const updateCustomer = (field: keyof CustomerInformation, value: string) => {
    setCustomer((current) => ({ ...current, [field]: value }));
  };

  const continueToShipping = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setStep(2);
  };

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    if (items.length === 0) {
      setErrorMessage("Your cart is empty.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = globalThis.crypto.randomUUID();
      }
      const response = await fetch("/api/orders", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          customer,
          shippingMethod: STANDARD_SHIPPING_METHOD,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to place your order.");
      dispatch(hydrateCart([]));
      setOrderId(String(result.orderId));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to place your order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderId) {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gray-500">Order confirmed</p>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">Thank you for your order</h1>
        <p className="mt-4 text-gray-600">Your order reference is <span className="font-semibold">{orderId}</span>.</p>
        <Link href="/collections" className="mt-8 bg-black px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white">Continue shopping</Link>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="text-3xl font-semibold text-gray-900">Your cart is empty</h1>
        <p className="mt-3 text-gray-500">Add something to your cart before checking out.</p>
        <Link href="/collections" className="mt-8 bg-black px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white">Continue shopping</Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf9f7] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <nav aria-label="Checkout progress" className="mb-10 flex items-center gap-3 text-sm">
          {[[1, "Information"], [2, "Shipping"], [3, "Payment"]].map(([number, label], index) => (
            <div key={label} className="flex items-center gap-3">
              <button type="button" onClick={() => Number(number) < step && setStep(number as CheckoutStep)} className={`transition ${number === step ? "font-semibold text-gray-900" : Number(number) < step ? "text-blue-600" : "text-gray-400"}`}>
                {label}
              </button>
              {index < 2 ? <span className="text-gray-400">›</span> : null}
            </div>
          ))}
        </nav>

        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_430px]">
          <section className="max-w-2xl">
            {step === 1 ? (
              <form onSubmit={continueToShipping}>
                <div className="flex items-center justify-between gap-4">
                  <h1 className="text-3xl font-semibold text-gray-900">Contact information</h1>
                  <span className="text-right text-sm text-gray-500">Already have an account? <button type="button" className="text-blue-600 underline">Sign in</button></span>
                </div>
                <p className="mt-2 text-sm text-gray-500">We only use this information to deliver your order.</p>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {(["fullName", "phoneNumber", "email", "address", "city", "postalCode"] as const).map((field) => (
                    <label key={field} className={field === "fullName" || field === "address" ? "sm:col-span-2" : ""}>
                      <span className="mb-2 block text-sm text-gray-600">{fieldLabels[field]}</span>
                      <input required type={field === "email" ? "email" : field === "phoneNumber" ? "tel" : "text"} value={customer[field]} onChange={(event) => updateCustomer(field, event.target.value)} className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-gray-900 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600" />
                    </label>
                  ))}
                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm text-gray-600">Order note <span className="text-gray-400">(optional)</span></span>
                    <textarea value={customer.orderNote} onChange={(event) => updateCustomer("orderNote", event.target.value)} rows={3} className="w-full resize-y rounded-xl border border-gray-300 bg-white px-4 py-3.5 outline-none focus:border-blue-600" />
                  </label>
                </div>
                <button type="submit" className="mt-8 rounded-lg bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700">Continue to shipping</button>
              </form>
            ) : null}

            {step === 2 ? (
              <section>
                <div className="flex items-center justify-between gap-4">
                  <h1 className="text-3xl font-semibold text-gray-900">Shipping method</h1>
                  <button type="button" onClick={() => setStep(1)} className="text-sm text-blue-600 underline">Change information</button>
                </div>
                <div className="mt-7 divide-y divide-gray-200 rounded-xl border border-gray-300 bg-white">
                  <div className="p-5"><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Contact</p><p className="mt-2 text-gray-900">{customer.email}</p><p className="mt-1 text-gray-600">{customer.phoneNumber}</p></div>
                  <div className="p-5"><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Ship to</p><p className="mt-2 text-gray-900">{customer.address}</p><p className="mt-1 text-gray-600">{customer.city}, {customer.postalCode}</p><button type="button" onClick={() => setStep(1)} className="mt-3 text-sm text-blue-600 underline">Change</button></div>
                </div>
                <div className="mt-6 rounded-xl border-2 border-blue-600 bg-white p-5"><div className="flex items-start gap-3"><input checked readOnly type="radio" aria-label={STANDARD_SHIPPING_METHOD} className="mt-1 accent-blue-600" /><div className="flex flex-1 justify-between gap-4"><div><p className="font-semibold text-gray-900">{STANDARD_SHIPPING_METHOD}</p></div><p className="font-semibold text-gray-900">Rs. {shippingPrice.toLocaleString()}</p></div></div></div>
                <div className="mt-8 flex items-center justify-between"><button type="button" onClick={() => setStep(1)} className="text-sm text-blue-600 underline">Return to information</button><button type="button" onClick={() => setStep(3)} className="rounded-lg bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white hover:bg-blue-700">Continue to payment</button></div>
              </section>
            ) : null}

            {step === 3 ? (
              <form onSubmit={placeOrder}>
                <div className="flex items-center justify-between gap-4"><h1 className="text-3xl font-semibold text-gray-900">Payment</h1><button type="button" onClick={() => setStep(2)} className="text-sm text-blue-600 underline">Change shipping</button></div>
                <div className="mt-7 rounded-xl border border-gray-300 bg-white p-5"><label className="flex cursor-pointer items-start gap-3"><input type="radio" checked readOnly className="mt-1 accent-blue-600" /><span><span className="block font-semibold text-gray-900">Cash on delivery</span><span className="mt-1 block text-sm text-gray-500">Pay when your order arrives.</span></span></label></div>
                <div className="mt-8 flex items-center justify-between"><button type="button" onClick={() => setStep(2)} className="text-sm text-blue-600 underline">Return to shipping</button><button type="submit" disabled={isSubmitting} className="rounded-lg bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400">{isSubmitting ? "Placing order..." : "Place order"}</button></div>
                {errorMessage ? <p className="mt-4 text-sm text-red-600">{errorMessage}</p> : null}
              </form>
            ) : null}
          </section>

          <aside className="h-fit rounded-xl border border-gray-200 bg-white p-6 lg:sticky lg:top-8">
            <h2 className="text-xl font-semibold text-gray-900">Your order</h2>
            <div className="mt-5 max-h-[380px] divide-y divide-gray-200 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-4 py-4 first:pt-0"><div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">{item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null}<span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gray-700 px-1 text-xs text-white">{item.quantity}</span></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-gray-900">{item.name}</p><p className="mt-1 text-xs text-gray-500">{item.color} / {item.size}</p></div><p className="text-sm font-medium text-gray-900">Rs. {(item.price * item.quantity).toLocaleString()}</p></div>
              ))}
            </div>
            <div className="mt-5 space-y-3 border-t border-gray-200 pt-5 text-sm text-gray-700"><div className="flex justify-between"><span>Subtotal</span><span>Rs. {subtotal.toLocaleString()}</span></div><div className="flex justify-between"><span>Shipping</span><span>Rs. {shippingPrice.toLocaleString()}</span></div></div>
            <div className="mt-5 flex justify-between border-t border-gray-200 pt-5 text-lg font-semibold text-gray-900"><span>Total</span><span>Rs. {total.toLocaleString()}</span></div>
            <Link
              href="/return-policy"
              className="mt-5 inline-flex text-sm text-gray-600 underline underline-offset-4 transition hover:text-gray-900"
            >
              Read our return and exchange policy
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
