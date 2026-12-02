import "dotenv/config";
import mongoose from "mongoose";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { connectDB } from "../lib/mongoDB.ts";
import { hashPassword, validatePassword } from "../lib/auth/password.ts";
import User from "../models/user.ts";

class ProvisioningError extends Error {}

function isDuplicateKeyError(error) {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
    );
}

function promptSecret(label) {
    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
        return Promise.reject(
            new ProvisioningError("Run this command directly in an interactive terminal.")
        );
    }

    stdout.write(label);
    stdin.setRawMode(true);
    stdin.resume();

    return new Promise((resolve, reject) => {
        let value = "";

        function finish(error) {
            stdin.removeListener("data", onData);
            stdin.setRawMode(false);
            stdout.write("\n");
            if (error) {
                reject(error);
            } else {
                resolve(value);
            }
        }

        function onData(buffer) {
            for (const character of buffer.toString("utf8")) {
                if (character === "\u0003") {
                    finish(new ProvisioningError("Admin setup cancelled."));
                    return;
                }
                if (character === "\r" || character === "\n") {
                    finish();
                    return;
                }
                if (character === "\u007f" || character === "\b") {
                    value = [...value].slice(0, -1).join("");
                    continue;
                }
                value += character;
            }
        }

        stdin.on("data", onData);
    });
}

async function main() {
    const prompts = createInterface({ input: stdin, output: stdout });
    let fullName;
    let email;
    try {
        fullName = (await prompts.question("Admin full name: ")).trim();
        email = (await prompts.question("Admin email: ")).trim().toLowerCase();
    } finally {
        prompts.close();
    }

    if (!fullName || fullName.length > 100) {
        throw new ProvisioningError("Full name must be between 1 and 100 characters.");
    }
    if (
        !email ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        throw new ProvisioningError("Enter a valid email address.");
    }

    const password = await promptSecret("Admin password (input hidden): ");
    const confirmation = await promptSecret("Confirm password (input hidden): ");
    if (password !== confirmation) {
        throw new ProvisioningError("Passwords do not match.");
    }

    try {
        validatePassword(password);
    } catch (error) {
        if (error instanceof TypeError || error instanceof RangeError) {
            throw new ProvisioningError(
                "Password must be at least 12 characters and no more than 72 UTF-8 bytes."
            );
        }
        throw error;
    }

    const passwordHash = await hashPassword(password);
    await connectDB();

    if (await User.exists({ role: "admin" })) {
        throw new ProvisioningError("An admin account already exists; bootstrap is disabled.");
    }
    if (await User.exists({ email })) {
        throw new ProvisioningError("That email already belongs to an account.");
    }

    const db = mongoose.connection.db;
    if (!db) {
        throw new ProvisioningError("Database connection is unavailable.");
    }

    const bootstrapLocks = db.collection("_auth_bootstrap");
    try {
        await bootstrapLocks.insertOne({
            _id: "first-admin",
            createdAt: new Date(),
        });
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            throw new ProvisioningError(
                "First-admin provisioning has already been claimed; inspect the _auth_bootstrap lock before retrying."
            );
        }
        throw error;
    }

    try {
        const user = await User.create({
            fullName,
            email,
            passwordHash,
            role: "admin",
        });
        stdout.write(`Created the first admin account for ${user.email}.\n`);
    } catch (error) {
        if (await User.exists({ role: "admin" })) {
            throw new ProvisioningError(
                "An admin account now exists; no additional admin was created."
            );
        }

        await bootstrapLocks.deleteOne({ _id: "first-admin" });
        if (isDuplicateKeyError(error)) {
            throw new ProvisioningError("That email already belongs to an account.");
        }
        throw error;
    }
}

try {
    await main();
} catch (error) {
    if (error instanceof ProvisioningError) {
        console.error(error.message);
    } else {
        console.error("Admin provisioning failed. Check database connectivity and try again.");
    }
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
