import mongoose, { type Types } from "mongoose";
import Cart from "@/models/cart";
import Product from "@/models/product";
import {
  CartError,
  findOrCreateCart,
  validateSelectedVariants,
  type ProductCartRecord,
} from "@/lib/cart/serverCart";

interface MergeItem {
  _id?: Types.ObjectId;
  productId: Types.ObjectId;
  quantity: number;
  size: string;
  color: string;
  idempotencyKey?: string;
}

interface MergeResult {
  warnings: string[];
}

function getVariantKey(
  productId: string,
  size: string,
  color: string
): string {
  return `${productId}:${size}:${color}`;
}

export async function mergeGuestCartIntoCustomer(
  userId: string,
  guestTokenHash: string
): Promise<MergeResult> {
  const session = await mongoose.startSession();
  const warnings: string[] = [];

  try {
    await session.withTransaction(async () => {
      const guestCart = await Cart.findOne({ guestTokenHash })
        .session(session)
        .exec();
      if (!guestCart) {
        return;
      }

      const customerCart = await findOrCreateCart(
        { type: "customer", userId },
        session
      );
      const productIds = [
        ...new Set(
          [...customerCart.items, ...guestCart.items].map((item) =>
            String(item.productId)
          )
        ),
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
      const mergedItems: MergeItem[] = [];

      for (const productId of productIds) {
        const product = productsById.get(productId);
        if (!product) {
          warnings.push(
            "An unavailable cart item was removed during account merge."
          );
          continue;
        }

        const customerItems: MergeItem[] = [];
        const guestItems: MergeItem[] = [];

        for (const item of customerCart.items) {
          if (String(item.productId) !== productId) {
            continue;
          }
          try {
            validateSelectedVariants(product, item.size, item.color);
            customerItems.push({
              _id: item._id,
              productId: item.productId,
              quantity: item.quantity,
              size: item.size,
              color: item.color,
              idempotencyKey: item.idempotencyKey,
            });
          } catch (error) {
            if (error instanceof CartError) {
              warnings.push(
                "An unavailable cart item was removed during account merge."
              );
            } else {
              throw error;
            }
          }
        }

        for (const item of guestCart.items) {
          if (String(item.productId) !== productId) {
            continue;
          }
          try {
            validateSelectedVariants(product, item.size, item.color);
            guestItems.push({
              productId: item.productId,
              quantity: item.quantity,
              size: item.size,
              color: item.color,
              idempotencyKey: item.idempotencyKey,
            });
          } catch (error) {
            if (error instanceof CartError) {
              warnings.push(
                "An unavailable cart item was removed during account merge."
              );
            } else {
              throw error;
            }
          }
        }

        if (product.stock < 1) {
          warnings.push(
            "Out-of-stock cart items were removed during account merge."
          );
          continue;
        }

        let remainingQuantity = product.stock;
        const mergedVariants = new Map<string, MergeItem>();

        for (const item of customerItems) {
          const quantity = Math.min(item.quantity, remainingQuantity);
          if (quantity < item.quantity) {
            warnings.push(
              "A cart item quantity was reduced to available stock."
            );
          }
          if (quantity > 0) {
            const mergedItem = { ...item, quantity };
            mergedItems.push(mergedItem);
            mergedVariants.set(
              getVariantKey(productId, item.size, item.color),
              mergedItem
            );
            remainingQuantity -= quantity;
          }
        }

        for (const item of guestItems) {
          const quantity = Math.min(item.quantity, remainingQuantity);
          if (quantity < item.quantity) {
            warnings.push(
              "A cart item quantity was reduced to available stock."
            );
          }
          if (quantity < 1) {
            continue;
          }

          const variantKey = getVariantKey(
            productId,
            item.size,
            item.color
          );
          const existingVariant = mergedVariants.get(variantKey);
          if (existingVariant) {
            existingVariant.quantity += quantity;
          } else {
            const mergedItem = { ...item, quantity };
            mergedItems.push(mergedItem);
            mergedVariants.set(variantKey, mergedItem);
          }
          remainingQuantity -= quantity;
        }
      }

      customerCart.set("items", mergedItems);
      await customerCart.save({ session });
      await Cart.deleteOne({ _id: guestCart._id }, { session });
    });
  } finally {
    await session.endSession();
  }

  return { warnings };
}
