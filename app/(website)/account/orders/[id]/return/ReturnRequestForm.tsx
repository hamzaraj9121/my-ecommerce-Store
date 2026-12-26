"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  formatCurrency,
  ReturnRequestStatusBadge,
} from "../../_components";
import type {
  ReturnEligibilityResponse,
  ReturnOrderItem,
  ReturnRequestSubmitResponse,
} from "../../_lib";

interface Selection {
  quantity: number;
  reason: string;
}

interface ReturnRequestFormProps {
  order: NonNullable<ReturnEligibilityResponse["order"]>;
  initialRequest?: NonNullable<ReturnEligibilityResponse["request"]>;
}

const reasons = [
  "damaged",
  "wrong item",
  "size issue",
  "defective",
  "other",
] as const;

function itemKey(item: {
  productId: string;
  size: string;
  color: string;
}) {
  return `${item.productId}|${item.size}|${item.color}`;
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

export default function ReturnRequestForm({
  order,
  initialRequest,
}: ReturnRequestFormProps) {
  const [step, setStep] = useState(initialRequest ? 3 : 1);
  const [selections, setSelections] = useState<Record<string, Selection>>({});
  const [type, setType] = useState<"return" | "exchange">("return");
  const [requestedSize, setRequestedSize] = useState("");
  const [requestedColor, setRequestedColor] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [request, setRequest] = useState(initialRequest ?? null);

  const selectedItems = useMemo(
    () =>
      order.items
        .filter((item) => selections[itemKey(item)])
        .map((item) => ({
          item,
          selection: selections[itemKey(item)],
        })),
    [order.items, selections]
  );

  const isStepOneValid =
    selectedItems.length > 0 &&
    selectedItems.every(({ selection }) => selection.reason);
  const isStepTwoValid =
    type === "return" ||
    Boolean(requestedSize.trim() || requestedColor.trim());

  function toggleItem(item: ReturnOrderItem) {
    const key = itemKey(item);
    setSelections((current) => {
      if (current[key]) {
        const next = { ...current };
        delete next[key];
        return next;
      }
      return {
        ...current,
        [key]: {
          quantity: 1,
          reason: "",
        },
      };
    });
  }

  function updateSelection(
    item: ReturnOrderItem,
    update: Partial<Selection>
  ) {
    const key = itemKey(item);
    setSelections((current) => ({
      ...current,
      [key]: {
        ...current[key],
        ...update,
      },
    }));
  }

  async function submitRequest() {
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/account/orders/${order.id}/return`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            items: selectedItems.map(({ item, selection }) => ({
              productId: item.productId,
              size: item.size,
              color: item.color,
              quantity: selection.quantity,
              reason: selection.reason,
            })),
            requestedSize,
            requestedColor,
            description,
          }),
        }
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) || "Unable to submit your request."
        );
      }
      const submitResult = result as ReturnRequestSubmitResponse;
      setRequest({
        ...submitResult.request,
        adminNote: "",
      });
      setStep(3);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit your request."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <ol className="grid grid-cols-3 gap-3" aria-label="Return request progress">
        {[
          ["1", "Select items"],
          ["2", "Details"],
          ["3", "Submitted"],
        ].map(([number, label], index) => (
          <li
            key={label}
            className={`flex items-center gap-2 border-b-2 pb-3 text-sm ${
              step === index + 1
                ? "border-black font-semibold text-gray-900"
                : "border-gray-200 text-gray-400"
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                step >= index + 1
                  ? "bg-black text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {number}
            </span>
            <span className="hidden sm:inline">{label}</span>
          </li>
        ))}
      </ol>

      {step === 1 ? (
        <section className="mt-8">
          <h2 className="text-2xl font-semibold text-gray-900">
            Select items to return
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Choose the items and quantity you want to return or exchange.
          </p>

          <div className="mt-6 space-y-4">
            {order.items.map((item) => {
              const key = itemKey(item);
              const selection = selections[key];
              return (
                <article
                  key={key}
                  className={`rounded-2xl border bg-white p-4 transition sm:p-5 ${
                    selection
                      ? "border-gray-900"
                      : "border-gray-200"
                  }`}
                >
                  <div className="flex gap-4">
                    <input
                      type="checkbox"
                      checked={Boolean(selection)}
                      onChange={() => toggleItem(item)}
                      aria-label={`Select ${item.name}`}
                      className="mt-1 h-5 w-5 accent-black"
                    />
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="80px"
                          unoptimized
                          loader={({ src }) => src}
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900">{item.name}</p>
                      <p className="mt-1 text-sm text-gray-500">
                        {item.color || "No color"} · {item.size || "No size"}
                      </p>
                      <p className="mt-2 text-sm font-medium text-gray-900">
                        {formatCurrency(item.price)}
                      </p>
                    </div>
                  </div>

                  {selection ? (
                    <div className="mt-5 grid gap-4 border-t border-gray-200 pt-5 sm:grid-cols-2">
                      <label>
                        <span className="mb-2 block text-sm font-medium text-gray-700">
                          Quantity
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={item.quantity}
                          value={selection.quantity}
                          onChange={(event) =>
                            updateSelection(item, {
                              quantity: Math.min(
                                item.quantity,
                                Math.max(1, Number(event.target.value) || 1)
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-black"
                        />
                      </label>
                      <label>
                        <span className="mb-2 block text-sm font-medium text-gray-700">
                          Reason
                        </span>
                        <select
                          value={selection.reason}
                          onChange={(event) =>
                            updateSelection(item, {
                              reason: event.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-black"
                        >
                          <option value="">Select reason</option>
                          {reasons.map((reason) => (
                            <option key={reason} value={reason}>
                              {reason}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          <div className="mt-8 flex justify-end">
            <button
              type="button"
              disabled={!isStepOneValid}
              onClick={() => setStep(2)}
              className="rounded-lg bg-black px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              Continue
            </button>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="mt-8">
          <h2 className="text-2xl font-semibold text-gray-900">
            Request details
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Tell us whether you want a return or an exchange.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {(["return", "exchange"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setType(option)}
                className={`rounded-xl border p-4 text-left transition ${
                  type === option
                    ? "border-black bg-gray-50"
                    : "border-gray-200 bg-white"
                }`}
              >
                <span className="block font-semibold capitalize text-gray-900">
                  {option}
                </span>
                <span className="mt-1 block text-sm text-gray-500">
                  {option === "return"
                    ? "Return the selected items."
                    : "Request a different size or color."}
                </span>
              </button>
            ))}
          </div>

          {type === "exchange" ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label>
                <span className="mb-2 block text-sm font-medium text-gray-700">
                  Requested size
                </span>
                <input
                  value={requestedSize}
                  onChange={(event) => setRequestedSize(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-black"
                  placeholder="e.g. L"
                />
              </label>
              <label>
                <span className="mb-2 block text-sm font-medium text-gray-700">
                  Requested color
                </span>
                <input
                  value={requestedColor}
                  onChange={(event) => setRequestedColor(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-black"
                  placeholder="e.g. Black"
                />
              </label>
            </div>
          ) : null}

          <label className="mt-6 block">
            <span className="mb-2 block text-sm font-medium text-gray-700">
              Description <span className="text-gray-400">(optional)</span>
            </span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={1000}
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-black"
              placeholder="Add any details that may help us."
            />
          </label>

          <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-5">
            <p className="text-sm font-semibold text-gray-900">
              Request summary
            </p>
            <div className="mt-3 space-y-2 text-sm text-gray-600">
              {selectedItems.map(({ item, selection }) => (
                <div
                  key={itemKey(item)}
                  className="flex justify-between gap-4"
                >
                  <span>
                    {item.name} × {selection.quantity}
                  </span>
                  <span>{formatCurrency(item.price * selection.quantity)}</span>
                </div>
              ))}
            </div>
          </div>

          {errorMessage ? (
            <p className="mt-5 text-sm text-red-600">{errorMessage}</p>
          ) : null}

          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:border-gray-500"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!isStepTwoValid || isSubmitting}
              onClick={() => void submitRequest()}
              className="rounded-lg bg-black px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              {isSubmitting ? "Submitting..." : "Submit request"}
            </button>
          </div>
        </section>
      ) : null}

      {step === 3 && request ? (
        <section className="mt-10 rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
            CLOTHIX
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-gray-900">
            Request submitted
          </h2>
          <p className="mt-3 text-sm text-gray-500">
            Your request has been received and is awaiting review.
          </p>
          <div className="mt-5 flex justify-center">
            <ReturnRequestStatusBadge status={request.status} />
          </div>
          <Link
            href={`/account/orders/${order.id}`}
            className="mt-8 inline-flex rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800"
          >
            Back to order
          </Link>
        </section>
      ) : null}
    </div>
  );
}
