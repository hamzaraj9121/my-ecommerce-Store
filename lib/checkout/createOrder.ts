import { createHash } from "node:crypto";
import mongoose, { type ClientSession } from "mongoose";
import { connectDB } from "@/lib/mongoDB";
import {
  findOrCreateCart,
  getCartOwner,
  validateSelectedVariants,
  type CartOwner,
  type ProductCartRecord,
} from "@/lib/cart/serverCart";
import {
  STANDARD_SHIPPING_PRICE,
  validateCheckoutInput,
  validateIdempotencyKey,
  type CheckoutInput,
} from "@/lib/validation/order";
import Order from "@/models/order";
import Product from "@/models/product";

export class CheckoutError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CheckoutError";
    this.status = status;
  }
}

interface ExistingOrder {
  _id: { toString(): string } | string;
  idempotencyRequestHash?: string;
  subtotal?: number;
  shippingPrice?: number;
  total?: number;
  orderStatus?: string;
}

export interface CheckoutResult {
  orderId: string;
  subtotal: number;
  shippingPrice: number;
  total: number;
  orderStatus: string;
  idempotent: boolean;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function createRequestHash(
  owner: CartOwner,
  input: CheckoutInput
): string {
  const ownerKey =
    owner.type === "customer"
      ? `customer:${owner.userId}`
      : `guest:${owner.guestTokenHash}`;

  return createHash("sha256")
    .update(
      JSON.stringify({
        owner: ownerKey,
        customer: input.customer,
        shippingMethod: input.shippingMethod,
      })
    )
    .digest("hex");
}

function serializeCheckoutResult(
  order: ExistingOrder,
  idempotent: boolean
): CheckoutResult {
  const subtotal = Number(order.subtotal) || 0;
  const shippingPrice = Number(order.shippingPrice) || 0;

  return {
    orderId: String(order._id),
    subtotal,
    shippingPrice,
    total: Number(order.total) || subtotal + shippingPrice,
    orderStatus: order.orderStatus || "pending",
    idempotent,
  };
}

async function findExistingOrder(
  idempotencyKey: string,
  requestHash: string
): Promise<ExistingOrder | null> {
  const existingOrder = await Order.findOne({ idempotencyKey })
    .select(
      "_id idempotencyRequestHash subtotal shippingPrice total orderStatus"
    )
    .lean()
    .exec();

  if (!existingOrder) {
    return null;
  }
  if (existingOrder.idempotencyRequestHash !== requestHash) {
    throw new CheckoutError(
      "This idempotency key was already used for a different checkout.",
      409
    );
  }

  return existingOrder as ExistingOrder;
}

async function createOrderInTransaction(
  owner: CartOwner,
  input: CheckoutInput,
  idempotencyKey: string,
  requestHash: string,
  session: ClientSession
): Promise<ExistingOrder> {
  const existingOrder = await Order.findOne({ idempotencyKey })
    .select(
      "_id idempotencyRequestHash subtotal shippingPrice total orderStatus"
    )
    .lean()
    .session(session)
    .exec();

  if (existingOrder) {
    if (existingOrder.idempotencyRequestHash !== requestHash) {
      throw new CheckoutError(
        "This idempotency key was already used for a different checkout.",
        409
      );
    }
    return existingOrder as ExistingOrder;
  }

  const cart = await findOrCreateCart(owner, session);
  if (cart.items.length === 0) {
    throw new CheckoutError("Your cart is empty.", 409);
  }

  const productIds = [
    ...new Set(cart.items.map((item) => String(item.productId))),
  ];
  const products: ProductCartRecord[] = await Product.find({
    _id: { $in: productIds },
  })
    .select("_id name slug images price discountPrice colors sizes stock")
    .lean()
    .session(session)
    .exec();
  const productsById = new Map(
    products.map((product) => [String(product._id), product])
  );
  const quantitiesByProduct = new Map<string, number>();

  for (const item of cart.items) {
    const productId = String(item.productId);
    const product = productsById.get(productId);
    if (!product) {
      throw new CheckoutError(
        "A product in your cart is no longer available.",
        409
      );
    }

    validateSelectedVariants(product, item.size, item.color);
    quantitiesByProduct.set(
      productId,
      (quantitiesByProduct.get(productId) || 0) + item.quantity
    );
  }

  for (const [productId, quantity] of quantitiesByProduct) {
    const product = productsById.get(productId);
    if (!product || product.stock < quantity) {
      throw new CheckoutError(
        product
          ? `${product.name} is out of stock. Only ${product.stock} available.`
          : "A product in your cart is no longer available.",
        409
      );
    }
  }

  const orderItems = cart.items.map((item) => {
    const product = productsById.get(String(item.productId));
    if (!product) {
      throw new CheckoutError(
        "A product in your cart is no longer available.",
        409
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

  for (const [productId, quantity] of quantitiesByProduct) {
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      {
        returnDocument: "after",
        session,
      }
    )
      .select("_id")
      .lean()
      .exec();

    if (!updatedProduct) {
      throw new CheckoutError(
        "The requested stock is no longer available.",
        409
      );
    }
  }

  const createdOrders = await Order.create(
    [
      {
        userId:
          owner.type === "customer" ? owner.userId : null,
        customer: input.customer,
        items: orderItems,
        subtotal,
        total,
        shippingMethod: input.shippingMethod,
        shippingPrice,
        paymentMethod: "Cash on delivery",
        orderStatus: "pending",
        idempotencyKey,
        idempotencyRequestHash: requestHash,
        stockRestored: false,
      },
    ],
    { session }
  );

  cart.set("items", []);
  await cart.save({ session });

  return createdOrders[0] as ExistingOrder;
}

export async function createCheckoutOrder(
  request: Request,
  body: unknown,
  idempotencyKeyHeader: string | null
): Promise<CheckoutResult> {
  const validation = validateCheckoutInput(body);
  if (!validation.data || validation.message) {
    throw new CheckoutError(
      validation.message || "Invalid checkout data.",
      400
    );
  }

  const idempotencyKey = validateIdempotencyKey(idempotencyKeyHeader);
  if (!idempotencyKey) {
    throw new CheckoutError(
      "A valid Idempotency-Key header is required.",
      400
    );
  }

  await connectDB();
  const owner = await getCartOwner(request);
  const requestHash = createRequestHash(owner, validation.data);
  const existingOrder = await findExistingOrder(
    idempotencyKey,
    requestHash
  );
  if (existingOrder) {
    return serializeCheckoutResult(existingOrder, true);
  }

  const dbSession = await mongoose.startSession();
  try {
    let order!: ExistingOrder;
    await dbSession.withTransaction(async () => {
      order = await createOrderInTransaction(
        owner,
        validation.data!,
        idempotencyKey,
        requestHash,
        dbSession
      );
    });
    return serializeCheckoutResult(order, false);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const duplicateOrder = await findExistingOrder(
        idempotencyKey,
        requestHash
      );
      if (duplicateOrder) {
        return serializeCheckoutResult(duplicateOrder, true);
      }
    }
    throw error;
  } finally {
    await dbSession.endSession();
  }
}
