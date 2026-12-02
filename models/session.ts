import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { IUser } from "./user";

export interface ISession extends Document {
  userId: mongoose.Types.ObjectId | IUser;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}

const SESSION_TTL_DAYS = 7;

const sessionSchema = new Schema<ISession>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// MongoDB TTL index — automatically deletes expired sessions
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

const Session: Model<ISession> =
  (mongoose.models.Session as Model<ISession>) ||
  mongoose.model<ISession>("Session", sessionSchema);

export default Session;
