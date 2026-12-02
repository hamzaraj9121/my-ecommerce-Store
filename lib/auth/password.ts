import bcrypt from "bcryptjs";

const DEFAULT_SALT_ROUNDS = 12;
const MIN_SALT_ROUNDS = 10;
const MAX_SALT_ROUNDS = 15;
const MIN_PASSWORD_CODE_POINTS = 12;
const MAX_PASSWORD_BYTES = 72;

function getSaltRounds(): number {
    const configuredRounds = process.env.BCRYPT_SALT_ROUNDS;
    if (configuredRounds === undefined || configuredRounds.trim() === "") {
        return DEFAULT_SALT_ROUNDS;
    }

    if (!/^\d+$/.test(configuredRounds)) {
        throw new Error("BCRYPT_SALT_ROUNDS must be an integer between 10 and 15");
    }

    const rounds = Number(configuredRounds);
    if (!Number.isInteger(rounds) || rounds < MIN_SALT_ROUNDS || rounds > MAX_SALT_ROUNDS) {
        throw new Error("BCRYPT_SALT_ROUNDS must be an integer between 10 and 15");
    }

    return rounds;
}

export function validatePassword(password: unknown): asserts password is string {
    if (typeof password !== "string") {
        throw new TypeError("Password must be a string");
    }

    if ([...password].length < MIN_PASSWORD_CODE_POINTS) {
        throw new RangeError("Password must contain at least 12 characters");
    }

    if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
        throw new RangeError("Password must not exceed 72 UTF-8 bytes");
    }
}

export async function hashPassword(password: unknown): Promise<string> {
    validatePassword(password);
    return bcrypt.hash(password, getSaltRounds());
}

export async function verifyPassword(
    password: unknown,
    passwordHash: unknown
): Promise<boolean> {
    if (
        typeof password !== "string" ||
        typeof passwordHash !== "string" ||
        passwordHash.length === 0 ||
        Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES
    ) {
        return false;
    }

    return bcrypt.compare(password, passwordHash);
}
