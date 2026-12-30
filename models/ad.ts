import mongoose, { Schema } from "mongoose";

const adSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    videoUrl: {
      type: String,
      required: true,
    },
    videoPublicId: {
      type: String,
      required: true,
    },
    posterUrl: {
      type: String,
      required: true,
    },
    order: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  { timestamps: true }
);

adSchema.index({ isActive: 1, order: 1 });

const Ad = mongoose.models.Ad || mongoose.model("Ad", adSchema);

export default Ad;
