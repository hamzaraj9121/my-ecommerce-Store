import assert from "node:assert/strict";
import test from "node:test";
import { completeCustomerPasswordReset } from "../lib/auth/passwordResetFlow.ts";

const now = new Date("2026-12-27T00:00:00.000Z");
const validTokenHash = "a".repeat(64);

function createRepository({
  emailExists = true,
  tokenHash = validTokenHash,
  expiresAt = new Date(now.getTime() + 30 * 60 * 1000),
  usedAt = null,
} = {}) {
  const state = {
    tokenHash,
    expiresAt,
    usedAt,
    passwordHash: "old-password-hash",
    sessions: ["session-a", "session-b"],
    consumeCalls: 0,
  };

  return {
    state,
    repository: {
      async findCustomerId(email) {
        return emailExists && email === "customer@example.com" ? "customer-id" : null;
      },
      async consumeToken(userId, submittedHash, submittedAt) {
        state.consumeCalls += 1;
        if (
          userId !== "customer-id" ||
          state.tokenHash !== submittedHash ||
          state.expiresAt <= submittedAt ||
          state.usedAt !== null
        ) {
          return false;
        }

        state.usedAt = submittedAt;
        return true;
      },
      async updatePassword(userId, passwordHash) {
        if (userId !== "customer-id") {
          return false;
        }
        state.passwordHash = passwordHash;
        return true;
      },
      async deleteSessions(userId) {
        if (userId === "customer-id") {
          state.sessions = [];
        }
      },
    },
  };
}

function createInput(tokenHash = validTokenHash) {
  return {
    email: "customer@example.com",
    tokenHash,
    passwordHash: "new-password-hash",
    now,
  };
}

test("expired, reused, and wrong reset tokens are rejected", async (t) => {
  const cases = [
    ["expired", { expiresAt: new Date(now.getTime() - 1) }],
    ["reused", { usedAt: new Date(now.getTime() - 1) }],
    ["wrong", {}],
  ];

  for (const [name, options] of cases) {
    await t.test(name, async () => {
      const { state, repository } = createRepository(options);
      const input = createInput(name === "wrong" ? "b".repeat(64) : validTokenHash);

      assert.equal(await completeCustomerPasswordReset(input, repository), false);
      assert.equal(state.passwordHash, "old-password-hash");
      assert.deepEqual(state.sessions, ["session-a", "session-b"]);
    });
  }
});

test("unknown email does not consume a reset token", async () => {
  const { state, repository } = createRepository({ emailExists: false });

  assert.equal(await completeCustomerPasswordReset(createInput(), repository), false);
  assert.equal(state.consumeCalls, 0);
  assert.deepEqual(state.sessions, ["session-a", "session-b"]);
});

test("successful reset consumes once and deletes all existing sessions", async () => {
  const { state, repository } = createRepository();

  assert.equal(await completeCustomerPasswordReset(createInput(), repository), true);
  assert.equal(state.passwordHash, "new-password-hash");
  assert.deepEqual(state.sessions, []);
  assert.equal(state.usedAt, now);
  assert.equal(await completeCustomerPasswordReset(createInput(), repository), false);
});
