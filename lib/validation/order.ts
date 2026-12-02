export const STANDARD_SHIPPING_METHOD = "Standard shipping (3-4 kg)";
export const STANDARD_SHIPPING_PRICE = 350;

export interface OrderCustomerInput {
  fullName: string;
  phoneNumber: string;
  address: string;
  city: string;
  email: string;
  postalCode: string;
  orderNote: string;
}

export interface OrderItemInput {
  productId: string;
  quantity: number;
  size: string;
  color: string;
}

export interface CreateOrderInput {
  customer: OrderCustomerInput;
  items: OrderItemInput[];
  shippingMethod: typeof STANDARD_SHIPPING_METHOD;
}

interface OrderValidationResult {
  data: CreateOrderInput | null;
  message: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

export function validateOrderInput(value: unknown): OrderValidationResult {
  if (!isRecord(value) || !isRecord(value.customer)) {
    return { data: null, message: "Customer information is required." };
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
    !Array.isArray(value.items) ||
    value.items.length === 0 ||
    value.items.length > 50
  ) {
    return {
      data: null,
      message: "Provide between 1 and 50 cart items.",
    };
  }

  const items: OrderItemInput[] = [];
  for (const item of value.items) {
    if (!isRecord(item)) {
      return { data: null, message: "Cart contains an invalid item." };
    }

    const { productId, quantity } = item;
    const size = item.size === undefined ? "" : item.size;
    const color = item.color === undefined ? "" : item.color;
    if (
      typeof productId !== "string" ||
      !/^[a-f\d]{24}$/i.test(productId) ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 20 ||
      typeof size !== "string" ||
      size.length > 50 ||
      typeof color !== "string" ||
      color.length > 50
    ) {
      return { data: null, message: "Cart contains an invalid item." };
    }

    items.push({ productId, quantity, size: size.trim(), color: color.trim() });
  }

  if (
    typeof value.shippingMethod !== "string" ||
    value.shippingMethod.trim() !== STANDARD_SHIPPING_METHOD
  ) {
    return { data: null, message: "The selected shipping method is not available." };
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
      items,
      shippingMethod: STANDARD_SHIPPING_METHOD,
    },
    message: null,
  };
}
