import mongoose, {
  Schema,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export interface ICartItem extends Document {
  productId: Types.ObjectId;
  quantity: number;
  size: string;
  color: string;
  idempotencyKey?: string;
}

export interface ICart extends Document {
  userId?: Types.ObjectId;
  guestTokenHash?: string;
  items: Types.DocumentArray<ICartItem>;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    size: {
      type: String,
      default: "",
      trim: true,
    },
    color: {
      type: String,
      default: "",
      trim: true,
    },
    idempotencyKey: {
      type: String,
    },
  },
  { timestamps: false }
);

const cartSchema = new Schema<ICart>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    guestTokenHash: {
      type: String,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
    expiresAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

cartSchema.index({ userId: 1 }, { unique: true, sparse: true });
cartSchema.index(
  { guestTokenHash: 1 },
  { unique: true, sparse: true }
);
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Cart: Model<ICart> =
  (mongoose.models.Cart as Model<ICart>) ||
  mongoose.model<ICart>("Cart", cartSchema);

export default Cart;
