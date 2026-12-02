import mongoose, { Schema, type Model } from "mongoose";

interface IAuthRateLimit {
    _id: string;
    count: number;
    resetAt: Date;
}

const authRateLimitSchema = new Schema<IAuthRateLimit>(
    {
        _id: { type: String, required: true },
        count: { type: Number, required: true },
        resetAt: { type: Date, required: true },
    },
    { versionKey: false }
);

authRateLimitSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

const AuthRateLimit: Model<IAuthRateLimit> =
    (mongoose.models.AuthRateLimit as Model<IAuthRateLimit>) ||
    mongoose.model<IAuthRateLimit>("AuthRateLimit", authRateLimitSchema);

export default AuthRateLimit;
