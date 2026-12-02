import { connectDB } from "@/lib/mongoDB";
import Order from "@/models/order";
import { getSession, type AuthenticatedSession } from "@/lib/auth/session";

export class AuthenticationError extends Error {
    readonly status = 401;

    constructor() {
        super("Authentication required");
        this.name = "AuthenticationError";
    }
}

export class AuthorizationError extends Error {
    readonly status = 403;

    constructor() {
        super("You are not authorized to perform this action");
        this.name = "AuthorizationError";
    }
}

export async function requireAuth(request?: Request): Promise<AuthenticatedSession> {
    const session = await getSession(request);
    if (!session) {
        throw new AuthenticationError();
    }

    return session;
}

export async function requireAdmin(request?: Request): Promise<AuthenticatedSession> {
    const session = await requireAuth(request);
    if (session.user.role !== "admin") {
        throw new AuthorizationError();
    }

    return session;
}

export async function requireCustomer(request?: Request): Promise<AuthenticatedSession> {
    const session = await requireAuth(request);
    if (session.user.role !== "customer") {
        throw new AuthorizationError();
    }

    return session;
}

export async function customerOwnsOrder(
    orderId: string,
    request?: Request
): Promise<boolean> {
    const session = await requireCustomer(request);
    if (!/^[a-f\d]{24}$/i.test(orderId)) {
        return false;
    }

    await connectDB();
    const order = await Order.exists({
        _id: orderId,
        userId: session.user.id,
    });

    return order !== null;
}
