import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import mongoose, {
  type ClientSession,
  type Types,
} from "mongoose";
import { connectDB } from "@/lib/mongoDB";
import { getSession } from "@/lib/auth/session";
import Cart, { type ICart, type ICartItem } from "@/models/cart";
import Product from "@/models/product";
import type {
  CartItemInput,
  CartQuantityInput,
} from "@/lib/validation/cart";

export const GUEST_CART_COOKIE_NAME = "guest_cart";
export const GUEST_CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface GuestCartOwner {
  type: "guest";
  guestTokenHash: string;
}

interface CustomerCartOwner {
  type: "customer";
  userId: string;
}

export type CartOwner = GuestCartOwner | CustomerCartOwner;

export interface ProductCartRecord {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  images: string[];
  price: number;
  discountPrice?: number | null;
  colors: string[];
  sizes: string[];
  stock: number;
}

export interface SerializedCartItem {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  maxQuantity: number;
  available: boolean;
}

export interface CartResponse {
  owner: "guest" | "customer";
  items: SerializedCartItem[];
  warnings: string[];
}

export class CartError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CartError";
    this.status = status;
  }
}

function hashGuestCartToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function isValidGuestCartToken(value: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}

async function ensureGuestCartIdentity(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
  if (existing && isValidGuestCartToken(existing)) {
    return hashGuestCartToken(existing);
  }

  const token = randomBytes(32).toString("base64url");
  cookieStore.set(GUEST_CART_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_CART_TTL_MS / 1000,
  });

  return hashGuestCartToken(token);
}

export async function getGuestCartTokenHash(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
  return token && isValidGuestCartToken(token)
    ? hashGuestCartToken(token)
    : null;
}

export async function clearGuestCartCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(GUEST_CART_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCartOwner(request: Request): Promise<CartOwner> {
  const session = await getSession(request);
  if (session?.user.role === "customer") {
    return { type: "customer", userId: session.user.id };
  }

  return {
    type: "guest",
    guestTokenHash: await ensureGuestCartIdentity(),
  };
}

function getCartFilter(owner: CartOwner): Record<string, unknown> {
  return owner.type === "customer"
    ? { userId: owner.userId }
    : { guestTokenHash: owner.guestTokenHash };
}

export async function findOrCreateCart(
  owner: CartOwner,
  session?: ClientSession
): Promise<ICart> {
  await connectDB();
  const now = new Date();
  const expiresAt =
    owner.type === "guest"
      ? new Date(now.getTime() + GUEST_CART_TTL_MS)
      : undefined;

  const update =
    owner.type === "customer"
      ? {
          $setOnInsert: {
            userId: owner.userId,
            items: [],
          },
        }
      : {
          $set: { expiresAt },
          $setOnInsert: {
            guestTokenHash: owner.guestTokenHash,
            items: [],
          },
        };

  const query = Cart.findOneAndUpdate(
    getCartFilter(owner),
    update,
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
      runValidators: true,
      ...(session ? { session } : {}),
    }
  );
  const cart = await query.exec();

  if (!cart) {
    throw new Error("Unable to create cart");
  }

  return cart;
}

export async function getProduct(
  productId: string,
  session?: ClientSession
): Promise<ProductCartRecord | null> {
  await connectDB();
  const query = Product.findById(productId)
    .select("_id name slug images price discountPrice colors sizes stock")
    .lean();
  if (session) {
    query.session(session);
  }
  const product: ProductCartRecord | null = await query.exec();
  return product;
}

export function validateSelectedVariants(
  product: ProductCartRecord,
  size: string,
  color: string
): void {
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  const colors = Array.isArray(product.colors) ? product.colors : [];
  const normalizedSize =
    sizes.length === 0 && size === "Free Size" ? "" : size;
  const normalizedColor =
    colors.length === 0 && color === "Default" ? "" : color;
  const sizeIsValid =
    sizes.length === 0
      ? normalizedSize === ""
      : sizes.includes(size);
  const colorIsValid =
    colors.length === 0
      ? normalizedColor === ""
      : colors.includes(color);

  if (!sizeIsValid || !colorIsValid) {
    throw new CartError(
      "The selected size or color is not available for this product.",
      409
    );
  }
}

function serializeCartItem(
  item: ICartItem,
  product: ProductCartRecord
): SerializedCartItem {
  return {
    id: String(item._id),
    productId: String(product._id),
    name: product.name,
    slug: product.slug,
    image: product.images[0] || "",
    price: product.discountPrice ?? product.price,
    quantity: item.quantity,
    size: item.size,
    color: item.color,
    maxQuantity: product.stock,
    available: product.stock > 0,
  };
}

async function runCartTransaction<T>(
  callback: (session: ClientSession) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await callback(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function getCartResponse(
  owner: CartOwner
): Promise<CartResponse> {
  const cart = await findOrCreateCart(owner);
  const productIds = cart.items.map((item) => String(item.productId));
  const products: ProductCartRecord[] = await Product.find({
    _id: { $in: productIds },
  })
    .select("_id name slug images price discountPrice colors sizes stock")
    .lean()
    .exec();

  const productsById = new Map(
    products.map((product) => [String(product._id), product])
  );
  const items: SerializedCartItem[] = [];
  const unavailableItemIds: string[] = [];

  for (const item of cart.items) {
    const product = productsById.get(String(item.productId));
    if (!product) {
      unavailableItemIds.push(String(item._id));
      continue;
    }

    items.push(serializeCartItem(item, product));
  }

  return {
    owner: owner.type,
    items,
    warnings:
      unavailableItemIds.length > 0
        ? [
            `${unavailableItemIds.length} cart item(s) are no longer available.`,
          ]
        : [],
  };
}

export async function addCartItem(
  owner: CartOwner,
  input: CartItemInput,
  idempotencyKey: string
): Promise<{ item: SerializedCartItem; warnings: string[] }> {
  return runCartTransaction(async (session) => {
    const cart = await findOrCreateCart(owner, session);
    const existingByKey = cart.items.find(
      (item) => item.idempotencyKey === idempotencyKey
    );
    const product = await getProduct(input.productId, session);
    if (!product) {
      throw new CartError("This product is no longer available.", 409);
    }

    validateSelectedVariants(product, input.size, input.color);
    if (existingByKey) {
      return {
        item: serializeCartItem(existingByKey, product),
        warnings: [],
      };
    }

    if (product.stock < 1) {
      throw new CartError("This product is out of stock.", 409);
    }

    const existingProductQuantity = cart.items
      .filter((item) => String(item.productId) === input.productId)
      .reduce((total, item) => total + item.quantity, 0);
    const availableQuantity = product.stock - existingProductQuantity;
    if (availableQuantity < 1) {
      throw new CartError(
        `Only ${product.stock} item(s) are available for this product.`,
        409
      );
    }

    const quantity = Math.min(input.quantity, availableQuantity);
    const warnings =
      quantity < input.quantity
        ? ["Quantity was adjusted to the available stock."]
        : [];
    const existingVariant = cart.items.find(
      (item) =>
        String(item.productId) === input.productId &&
        item.size === input.size &&
        item.color === input.color
    );

    if (existingVariant) {
      existingVariant.quantity += quantity;
      existingVariant.idempotencyKey = idempotencyKey;
    } else {
      cart.items.push({
        productId: new mongoose.Types.ObjectId(input.productId),
        quantity,
        size: input.size,
        color: input.color,
        idempotencyKey,
      } as ICartItem);
    }

    await cart.save({ session });
    const savedItem =
      existingVariant ?? cart.items[cart.items.length - 1];

    return {
      item: serializeCartItem(savedItem, product),
      warnings,
    };
  });
}

export async function updateCartItem(
  owner: CartOwner,
  itemId: string,
  input: CartQuantityInput
): Promise<{ item: SerializedCartItem; warnings: string[] }> {
  return runCartTransaction(async (session) => {
    const cart = await findOrCreateCart(owner, session);
    const item = cart.items.id(itemId);
    if (!item) {
      throw new CartError("Cart item not found.", 404);
    }

    const product = await getProduct(String(item.productId), session);
    if (!product) {
      throw new CartError("This product is no longer available.", 409);
    }

    validateSelectedVariants(product, item.size, item.color);
    const otherProductQuantity = cart.items
      .filter(
        (cartItem) =>
          String(cartItem.productId) === String(item.productId) &&
          String(cartItem._id) !== String(item._id)
      )
      .reduce((total, cartItem) => total + cartItem.quantity, 0);

    if (input.quantity > product.stock - otherProductQuantity) {
      throw new CartError(
        `Only ${Math.max(0, product.stock - otherProductQuantity)} item(s) are available for this variant combination.`,
        409
      );
    }

    item.quantity = input.quantity;
    await cart.save({ session });

    return {
      item: serializeCartItem(item, product),
      warnings: [],
    };
  });
}

export async function deleteCartItem(
  owner: CartOwner,
  itemId: string
): Promise<void> {
  await runCartTransaction(async (session) => {
    const cart = await findOrCreateCart(owner, session);
    const item = cart.items.id(itemId);
    if (!item) {
      throw new CartError("Cart item not found.", 404);
    }

    item.deleteOne();
    await cart.save({ session });
  });
}
