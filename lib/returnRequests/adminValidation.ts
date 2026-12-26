import {
  RETURN_REQUEST_STATUSES,
  RETURN_REQUEST_TYPES,
  type ReturnRequestStatus,
  type ReturnRequestType,
} from "@/models/returnRequest";

export type ReturnRequestAction =
  | "approve"
  | "reject"
  | "receive"
  | "complete";

export interface AdminReturnRequestAction {
  action: ReturnRequestAction;
  note: string;
  outcome: "refunded" | "exchanged" | "";
  refundMethod: string;
  refundDate: string;
  resellableItems: Array<{
    productId: string;
    size: string;
    color: string;
    resellable: boolean;
  }>;
}

interface ActionValidation {
  data: AdminReturnRequestAction | null;
  message: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  allowedKeys: readonly string[]
): boolean {
  return Object.keys(value).every((key) => allowedKeys.includes(key));
}

function parseNote(value: unknown): string | null {
  if (value === undefined) {
    return "";
  }
  if (typeof value !== "string" || value.trim().length > 1000) {
    return null;
  }
  return value.trim();
}

export function validateAdminReturnAction(value: unknown): ActionValidation {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, [
      "action",
      "note",
      "outcome",
      "refundMethod",
      "refundDate",
      "resellableItems",
    ])
  ) {
    return { data: null, message: "Invalid status update." };
  }

  const action = value.action;
  if (
    action !== "approve" &&
    action !== "reject" &&
    action !== "receive" &&
    action !== "complete"
  ) {
    return { data: null, message: "Invalid status update." };
  }

  const note = parseNote(value.note);
  if (note === null) {
    return { data: null, message: "The admin note is invalid." };
  }
  if ((action === "approve" || action === "reject") && !note) {
    return {
      data: null,
      message: "An admin note is required for approval or rejection.",
    };
  }

  let outcome: AdminReturnRequestAction["outcome"] = "";
  let refundMethod = "";
  let refundDate = "";
  if (action === "complete") {
    if (value.outcome !== "refunded" && value.outcome !== "exchanged") {
      return {
        data: null,
        message: "A valid completion outcome is required.",
      };
    }
    outcome = value.outcome;
    if (
      value.refundMethod !== undefined &&
      (typeof value.refundMethod !== "string" ||
        value.refundMethod.trim().length > 100)
    ) {
      return { data: null, message: "The refund method is invalid." };
    }
    refundMethod =
      typeof value.refundMethod === "string"
        ? value.refundMethod.trim()
        : "";
    if (
      value.refundDate !== undefined &&
      (typeof value.refundDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value.refundDate) ||
        Number.isNaN(
          new Date(`${value.refundDate}T00:00:00.000Z`).getTime()
        ) ||
        new Date(`${value.refundDate}T00:00:00.000Z`)
          .toISOString()
          .slice(0, 10) !== value.refundDate)
    ) {
      return { data: null, message: "The refund date is invalid." };
    }
    refundDate =
      typeof value.refundDate === "string" ? value.refundDate : "";
    if (outcome === "refunded" && !refundMethod) {
      return {
        data: null,
        message: "A refund method is required to complete a return.",
      };
    }
    if (outcome === "refunded" && !refundDate) {
      return {
        data: null,
        message: "A refund date is required to complete a return.",
      };
    }
    if (outcome === "exchanged" && refundMethod) {
      return {
        data: null,
        message: "A refund method is not valid for an exchange.",
      };
    }
    if (outcome === "exchanged" && refundDate) {
      return {
        data: null,
        message: "A refund date is not valid for an exchange.",
      };
    }
  }

  const resellableItems: AdminReturnRequestAction["resellableItems"] = [];
  if (action === "receive") {
    if (!Array.isArray(value.resellableItems)) {
      return {
        data: null,
        message: "Resellable item decisions are invalid.",
      };
    }
    for (const item of value.resellableItems) {
      if (
        !isRecord(item) ||
        !["productId", "size", "color", "resellable"].every(
          (key) => key in item
        ) ||
        typeof item.productId !== "string" ||
        typeof item.size !== "string" ||
        typeof item.color !== "string" ||
        typeof item.resellable !== "boolean"
      ) {
        return {
          data: null,
          message: "Resellable item decisions are invalid.",
        };
      }
      resellableItems.push({
        productId: item.productId.trim(),
        size: item.size.trim(),
        color: item.color.trim(),
        resellable: item.resellable,
      });
    }
  }

  return {
    data: {
      action,
      note,
      outcome,
      refundMethod,
      refundDate,
      resellableItems,
    },
    message: null,
  };
}

export function isReturnRequestStatus(
  value: unknown
): value is ReturnRequestStatus {
  return (
    typeof value === "string" &&
    (RETURN_REQUEST_STATUSES as readonly string[]).includes(value)
  );
}

export function isReturnRequestType(
  value: unknown
): value is ReturnRequestType {
  return (
    typeof value === "string" &&
    (RETURN_REQUEST_TYPES as readonly string[]).includes(value)
  );
}
