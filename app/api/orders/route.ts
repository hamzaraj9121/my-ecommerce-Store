import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { getSession } from "@/lib/auth/session";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";
import { createHash } from "node:crypto";
import { checkAuthRateLimit } from "@/lib/auth/rateLimit";
import Order from "@/models/order";
import Product from "@/models/product";
import {
  STANDARD_SHIPPING_PRICE,
  validateOrderInput,
} from "@/lib/validation/order";

function serializeOrder(order: Record<string, unknown>) {
  const subtotal = Number(order.subtotal) || 0;
  const shippingPrice = Number(order.shippingPrice) || 0;

  return {
    ...order,
    _id: String(order._id),
    total: Number(order.total) || subtotal + shippingPrice,
    orderStatus: order.orderStatus || order.status || "pending",
  };
}

interface OrderPagination {
  page: number;
  limit: number;
  skip: number;
}

function parseOrderPagination(searchParams: URLSearchParams): OrderPagination | null {
  for (const key of searchParams.keys()) {
    if (key !== "page" && key !== "limit") {
      return null;
    }
  }

  function parseValue(name: "page" | "limit", fallback: number): number | null {
    const values = searchParams.getAll(name);
    if (values.length > 1) {
      return null;
    }
    if (values.length === 0) {
      return fallback;
    }

    const value = values[0];
    if (!/^[1-9]\d*$/.test(value)) {
      return null;
    }

    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }

  const page = parseValue("page", 1);
  const limit = parseValue("limit", 20);
  if (page === null || limit === null || limit > 50) {
    return null;
  }

  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip) || skip > 100_000) {
    return null;
  }

  return { page, limit, skip };
}

class ProductUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductUnavailableError";
  }
}

interface StockAdjustment {
  productId: string;
  quantity: number;
}

async function rollbackStock(adjustments: StockAdjustment[]): Promise<boolean> {
  let failed = false;
  for (const adjustment of [...adjustments].reverse()) {
    try {
      const result = await Product.updateOne(
        { _id: adjustment.productId },
        { $inc: { stock: adjustment.quantity } }
      ).exec();
      if (result.matchedCount !== 1) {
        failed = true;
        console.error(
          "Stock rollback could not find product:",
          adjustment.productId
        );
      }
    } catch (error) {
      failed = true;
      console.error("Order stock rollback failed:", error);
    }
  }
  return failed;
}

function getGuestRateLimitKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp =
    forwardedFor || request.headers.get("x-real-ip")?.trim() || "unknown";
  const ipHash = createHash("sha256").update(clientIp).digest("hex");
  return `guest-order:${ipHash}`;
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);

    const pagination = parseOrderPagination(
      new URL(request.url).searchParams
    );
    if (!pagination) {
      return NextResponse.json(
        { message: "Invalid order pagination parameters." },
        { status: 400 }
      );
    }

    await connectDB();
    const [orders, total] = await Promise.all([
      Order.find()
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean()
        .exec(),
      Order.countDocuments().exec(),
    ]);

    return NextResponse.json(
      {
        orders: orders.map((order) => serializeOrder(order)),
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.ceil(total / pagination.limit),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }

    console.error("GET /api/orders error:", error);
    return NextResponse.json({ message: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    validateRequestOrigin(request);

    const session = await getSession(request);
    if (!session) {
      const rateLimit = await checkAuthRateLimit(getGuestRateLimitKey(request));
      if (!rateLimit.allowed) {
        const retryAfter = Math.max(
          1,
          Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
        );
        return NextResponse.json(
          { message: "Too many guest orders. Try again later." },
          {
            status: 429,
            headers: { "Retry-After": String(retryAfter) },
          }
        );
      }
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const validation = validateOrderInput(body);
    if (!validation.data || validation.message) {
      return NextResponse.json(
        { message: validation.message || "Invalid order data." },
        { status: 400 }
      );
    }

    await connectDB();

    const { customer, items, shippingMethod } = validation.data;
    const products = await Product.find({
      _id: { $in: [...new Set(items.map((item) => item.productId))] },
    })
      .select("_id name slug images price discountPrice stock")
      .lean()
      .exec();
    const productsById = new Map(products.map((product) => [String(product._id), product]));
    const quantitiesByProduct = new Map<string, number>();

    for (const item of items) {
      const product = productsById.get(item.productId);
      if (!product) {
        throw new ProductUnavailableError(
          "A product in your cart is no longer available."
        );
      }
      quantitiesByProduct.set(
        item.productId,
        (quantitiesByProduct.get(item.productId) || 0) + item.quantity
      );
    }

    for (const [productId, quantity] of quantitiesByProduct) {
      const product = productsById.get(productId);
      if (product && product.stock < quantity) {
        throw new ProductUnavailableError(
          `${product.name} is out of stock. Only ${product.stock} available.`
        );
      }
    }

    const orderItems = items.map((item) => {
      const product = productsById.get(item.productId);
      if (!product) {
        throw new ProductUnavailableError(
          "A product in your cart is no longer available."
        );
      }
      return {
        productId: String(product._id),
        name: product.name,
        slug: product.slug,
        image: product.images[0] || "",
        price: product.discountPrice ?? product.price,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
      };
    });

    const subtotal = orderItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
    const shippingPrice = STANDARD_SHIPPING_PRICE;
    const total = subtotal + shippingPrice;
    const adjustments: StockAdjustment[] = [];

    try {
      for (const [productId, quantity] of quantitiesByProduct) {
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: productId, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true }
        )
          .select("_id")
          .exec();

        if (!updatedProduct) {
          const product = productsById.get(productId);
          throw new ProductUnavailableError(
            product
              ? `${product.name} is out of stock. Please review your cart.`
              : "A product in your cart is no longer available."
          );
        }

        adjustments.push({ productId, quantity });
      }

      const order = await Order.create({
        customer,
        items: orderItems,
        subtotal,
        total,
        shippingMethod,
        shippingPrice,
        paymentMethod: "Cash on delivery",
        orderStatus: "pending",
        ...(session?.user.role === "customer" ? { userId: session.user.id } : {}),
      });

      return NextResponse.json(
        {
          message: "Order placed successfully",
          orderId: String(order._id),
          subtotal,
          shippingPrice,
          total,
        },
        { status: 201 }
      );
    } catch (error) {
      const rollbackFailed = await rollbackStock(adjustments);
      if (rollbackFailed) {
        console.error("Order failed and one or more stock updates could not be rolled back.");
        return NextResponse.json(
          { message: "Unable to place your order. Please contact support." },
          { status: 500 }
        );
      }

      if (error instanceof ProductUnavailableError) {
        return NextResponse.json({ message: error.message }, { status: 409 });
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof OriginValidationError) {
      return NextResponse.json(
        { message: "Request origin is not allowed." },
        { status: 403 }
      );
    }

    if (error instanceof ProductUnavailableError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }

    console.error("POST /api/orders error:", error);

    return NextResponse.json(
      { message: "Failed to place order" },
      { status: 500 }
    );
  }
}
