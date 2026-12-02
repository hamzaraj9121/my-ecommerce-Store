export class OriginValidationError extends Error {
    readonly status = 403;

    constructor() {
        super("Request Origin is not allowed");
        this.name = "OriginValidationError";
    }
}

function normalizeOrigin(value: string): string | null {
    try {
        const url = new URL(value);
        if (
            (url.protocol !== "http:" && url.protocol !== "https:") ||
            url.username ||
            url.password ||
            url.pathname !== "/" ||
            url.search ||
            url.hash
        ) {
            return null;
        }

        return url.origin;
    } catch {
        return null;
    }
}

export function validateRequestOrigin(request: Request): void {
    const configuredOrigin =
        process.env.APP_ORIGIN?.trim() ||
        (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
    if (!configuredOrigin) {
        throw new Error("APP_ORIGIN must be configured for Origin validation");
    }

    const expectedOrigin = normalizeOrigin(configuredOrigin);
    if (!expectedOrigin) {
        throw new Error("APP_ORIGIN must be a valid HTTP or HTTPS origin");
    }

    const requestOrigin = request.headers.get("origin");
    if (!requestOrigin || normalizeOrigin(requestOrigin) !== expectedOrigin) {
        throw new OriginValidationError();
    }
}
