import mongoose from "mongoose";

interface MongooseCache {
    connection: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
}

declare global {
    var mongooseCache: MongooseCache | undefined;
}

const cached = globalThis.mongooseCache ?? {
    connection: null,
    promise: null,
};

globalThis.mongooseCache = cached;

async function connectDB(): Promise<typeof mongoose> {
    const mongoUri = process.env.MONGODB_URI?.trim();
    if (!mongoUri) {
        throw new Error("Missing required MONGODB_URI environment variable");
    }

    if (cached.connection?.connection.readyState === 1) {
        return cached.connection;
    }

    if (cached.connection) {
        cached.connection = null;
        cached.promise = null;
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(mongoUri)
            .then((connection) => {
                console.log(`MongoDB connected: ${connection.connection.host}`);
                return connection;
            })
            .catch((error) => {
                cached.promise = null;
                console.error("MongoDB connection failed:", error);
                throw error;
            });
    }

    cached.connection = await cached.promise;
    return cached.connection;
}

export { connectDB };
export default connectDB;
