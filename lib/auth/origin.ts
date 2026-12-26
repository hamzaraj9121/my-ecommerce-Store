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

function getConfiguredOrigin(): string {
    const configuredOrigin =
        process.env.APP_ORIGIN?.trim() ||
        (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
    if (!configuredOrigin) {
        throw new Error("APP_ORIGIN must be configured for Origin validation");
    }
    return configuredOrigin;
}

function getExpectedOrigin(): string {
    const expectedOrigin = normalizeOrigin(getConfiguredOrigin());
    if (!expectedOrigin) {
        throw new Error("APP_ORIGIN must be a valid HTTP or HTTPS origin");
    }
    return expectedOrigin;
}

export function validateRequestOrigin(request: Request): void {
    const expectedOrigin = getExpectedOrigin();

    const requestOrigin = request.headers.get("origin");
    if (!requestOrigin || normalizeOrigin(requestOrigin) !== expectedOrigin) {
        throw new OriginValidationError();
    }
}

export function validateRequestOriginForRead(request: Request): void {
    if (request.headers.has("origin")) {
        validateRequestOrigin(request);
        return;
    }

    const referer = request.headers.get("referer");
    if (!referer) {
        throw new OriginValidationError();
    }

    let refererOrigin: string | null = null;
    try {
        const url = new URL(referer);
        if (
          (url.protocol === "http:" || url.protocol === "https:") &&
          !url.username &&
          !url.password
        ) {
          refererOrigin = url.origin;
        }
    } catch {
        refererOrigin = null;
    }

    if (refererOrigin !== getExpectedOrigin()) {
        throw new OriginValidationError();
    }
}
