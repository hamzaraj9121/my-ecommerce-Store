import {
  STANDARD_SHIPPING_METHOD,
  STANDARD_SHIPPING_PRICE,
} from "@/lib/store/policies";

export { STANDARD_SHIPPING_METHOD, STANDARD_SHIPPING_PRICE };

export interface OrderCustomerInput {
  fullName: string;
  phoneNumber: string;
  address: string;
  city: string;
  email: string;
  postalCode: string;
  orderNote: string;
}

export interface CheckoutInput {
  customer: OrderCustomerInput;
  shippingMethod: typeof STANDARD_SHIPPING_METHOD;
}

interface CheckoutValidationResult {
  data: CheckoutInput | null;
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

function parseCustomerString(
  customer: Record<string, unknown>,
  field: string,
  maxLength: number,
  required = true
): string | null {
  const value = customer[field];
  if (value === undefined && !required) {
    return "";
  }
  if (
    typeof value !== "string" ||
    (required && !value.trim()) ||
    value.trim().length > maxLength
  ) {
    return null;
  }
  return value.trim();
}

export function validateCheckoutInput(
  value: unknown
): CheckoutValidationResult {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ["customer", "shippingMethod"]) ||
    !isRecord(value.customer) ||
    !hasOnlyKeys(value.customer, [
      "fullName",
      "phoneNumber",
      "address",
      "city",
      "email",
      "postalCode",
      "orderNote",
    ])
  ) {
    return {
      data: null,
      message: "Checkout data contains unsupported fields.",
    };
  }

  const customerInput = value.customer;
  const fullName = parseCustomerString(customerInput, "fullName", 100);
  const phoneNumber = parseCustomerString(customerInput, "phoneNumber", 32);
  const address = parseCustomerString(customerInput, "address", 250);
  const city = parseCustomerString(customerInput, "city", 100);
  const email = parseCustomerString(customerInput, "email", 254);
  const postalCode = parseCustomerString(customerInput, "postalCode", 32);
  const orderNote = parseCustomerString(customerInput, "orderNote", 1000, false);

  if (
    fullName === null ||
    phoneNumber === null ||
    address === null ||
    city === null ||
    email === null ||
    postalCode === null ||
    orderNote === null
  ) {
    return {
      data: null,
      message: "Customer fields are missing or exceed their allowed lengths.",
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { data: null, message: "A valid email address is required." };
  }

  if (
    typeof value.shippingMethod !== "string" ||
    value.shippingMethod.trim() !== STANDARD_SHIPPING_METHOD
  ) {
    return {
      data: null,
      message: "The selected shipping method is not available.",
    };
  }

  return {
    data: {
      customer: {
        fullName,
        phoneNumber,
        address,
        city,
        email: email.toLowerCase(),
        postalCode,
        orderNote,
      },
      shippingMethod: STANDARD_SHIPPING_METHOD,
    },
    message: null,
  };
}

export function validateIdempotencyKey(
  value: string | null
): string | null {
  if (
    value === null ||
    value.trim().length < 8 ||
    value.trim().length > 128 ||
    !/^[A-Za-z0-9._:-]+$/.test(value.trim())
  ) {
    return null;
  }

  return value.trim();
}
