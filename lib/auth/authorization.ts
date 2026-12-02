import { connectDB } from "@/lib/mongoDB";
import Order from "@/models/order";
import {
    createAuthDiagnosticContext,
    getSession,
    logAuthDiagnostic,
    type AuthDiagnosticContext,
    type AuthenticatedSession,
} from "@/lib/auth/session";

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

function getErrorName(error: unknown): string {
    return error instanceof Error ? error.name : "UnknownError";
}

export async function requireAuth(
    request?: Request,
    diagnosticContext?: AuthDiagnosticContext
): Promise<AuthenticatedSession> {
    const context =
        diagnosticContext ??
        createAuthDiagnosticContext("requireAuth", request);

    try {
        const session = await getSession(request, context);
        if (!session) {
            logAuthDiagnostic(
                context,
                "requireAuth threw",
                "AuthenticationError (getSession returned null)"
            );
            throw new AuthenticationError();
        }

        logAuthDiagnostic(context, "requireAuth passed", true);
        return session;
    } catch (error) {
        if (!(error instanceof AuthenticationError)) {
            logAuthDiagnostic(context, "requireAuth threw", getErrorName(error));
        }
        throw error;
    }
}

export async function requireAdmin(
    request?: Request,
    diagnosticContext?: AuthDiagnosticContext
): Promise<AuthenticatedSession> {
    const context =
        diagnosticContext ??
        createAuthDiagnosticContext("requireAdmin", request);

    try {
        const session = await requireAuth(request, context);
        if (session.user.role !== "admin") {
            logAuthDiagnostic(
                context,
                "requireAdmin threw",
                "AuthorizationError (role is not admin)"
            );
            throw new AuthorizationError();
        }

        logAuthDiagnostic(context, "requireAdmin passed", true);
        return session;
    } catch (error) {
        if (!(error instanceof AuthorizationError)) {
            logAuthDiagnostic(context, "requireAdmin threw", getErrorName(error));
        }
        throw error;
    }
}

export async function requireCustomer(
    request?: Request,
    diagnosticContext?: AuthDiagnosticContext
): Promise<AuthenticatedSession> {
    const context =
        diagnosticContext ??
        createAuthDiagnosticContext("requireCustomer", request);

    try {
        const session = await requireAuth(request, context);
        if (session.user.role !== "customer") {
            logAuthDiagnostic(
                context,
                "requireCustomer threw",
                "AuthorizationError (role is not customer)"
            );
            throw new AuthorizationError();
        }

        logAuthDiagnostic(context, "requireCustomer passed", true);
        return session;
    } catch (error) {
        if (!(error instanceof AuthorizationError)) {
            logAuthDiagnostic(context, "requireCustomer threw", getErrorName(error));
        }
        throw error;
    }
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
