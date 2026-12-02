import { connectDB } from "@/lib/mongoDB";
import AuthRateLimit from "@/models/authRateLimit";

interface RateLimitBucket {
    count: number;
    resetAt: number;
}

export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetAt: Date;
}

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, RateLimitBucket>();
let nextCleanupAt = 0;
let productionIndexPromise: Promise<void> | null = null;

function removeExpiredBuckets(now: number): void {
    if (now < nextCleanupAt && buckets.size < MAX_BUCKETS) {
        return;
    }

    for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) {
            buckets.delete(key);
        }
    }

    nextCleanupAt = now + 60_000;
}

function validateOptions(
    key: string,
    options: { limit?: number; windowMs?: number }
): { normalizedKey: string; limit: number; windowMs: number } {
    const normalizedKey = key.trim();
    const limit = options.limit ?? 5;
    const windowMs = options.windowMs ?? 15 * 60 * 1000;

    if (!normalizedKey) {
        throw new TypeError("Rate-limit key must not be empty");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new RangeError("Rate-limit limit must be a positive integer");
    }
    if (!Number.isFinite(windowMs) || windowMs <= 0) {
        throw new RangeError("Rate-limit window must be a positive number");
    }

    return { normalizedKey, limit, windowMs };
}

function checkDevelopmentRateLimit(
    normalizedKey: string,
    limit: number,
    windowMs: number
): RateLimitResult {
    const now = Date.now();
    removeExpiredBuckets(now);

    let bucket = buckets.get(normalizedKey);
    if (!bucket || bucket.resetAt <= now) {
        if (!bucket && buckets.size >= MAX_BUCKETS) {
            throw new Error("Development rate-limit capacity exceeded");
        }

        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(normalizedKey, bucket);
    }

    if (bucket.count >= limit) {
        return {
            allowed: false,
            remaining: 0,
            resetAt: new Date(bucket.resetAt),
        };
    }

    bucket.count += 1;
    return {
        allowed: true,
        remaining: limit - bucket.count,
        resetAt: new Date(bucket.resetAt),
    };
}

function isDuplicateKeyError(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
    );
}

async function checkProductionRateLimit(
    key: string,
    limit: number,
    windowMs: number
): Promise<RateLimitResult> {
    await connectDB();

    if (!productionIndexPromise) {
        productionIndexPromise = AuthRateLimit.collection
            .createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 })
            .then(() => undefined)
            .catch((error: unknown) => {
                productionIndexPromise = null;
                throw error;
            });
    }
    await productionIndexPromise;

    const now = new Date();
    const resetAt = new Date(now.getTime() + windowMs);
    const windowExpired = {
        $lte: [{ $ifNull: ["$resetAt", new Date(0)] }, now],
    };
    const update = [
        {
            $set: {
                count: {
                    $cond: [
                        windowExpired,
                        1,
                        { $add: [{ $ifNull: ["$count", 0] }, 1] },
                    ],
                },
                resetAt: { $cond: [windowExpired, resetAt, "$resetAt"] },
            },
        },
    ];

    let bucket;
    try {
        bucket = await AuthRateLimit.findOneAndUpdate(
            { _id: key },
            update,
            { upsert: true, new: true, setDefaultsOnInsert: false }
        )
            .lean()
            .exec();
    } catch (error) {
        if (!isDuplicateKeyError(error)) {
            throw error;
        }

        bucket = await AuthRateLimit.findOneAndUpdate(
            { _id: key },
            update,
            { new: true, setDefaultsOnInsert: false }
        )
            .lean()
            .exec();
    }

    if (!bucket) {
        throw new Error("Failed to update the authentication rate limit");
    }

    return {
        allowed: bucket.count <= limit,
        remaining: Math.max(0, limit - bucket.count),
        resetAt: bucket.resetAt,
    };
}

/**
 * Uses process memory in development and shared MongoDB counters in production.
 * The development store resets on restart and is not shared across instances.
 */
export async function checkAuthRateLimit(
    key: string,
    options: { limit?: number; windowMs?: number } = {}
): Promise<RateLimitResult> {
    const { normalizedKey, limit, windowMs } = validateOptions(key, options);

    if (process.env.NODE_ENV === "production") {
        return checkProductionRateLimit(normalizedKey, limit, windowMs);
    }

    return checkDevelopmentRateLimit(normalizedKey, limit, windowMs);
}
