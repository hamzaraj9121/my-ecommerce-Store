import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier === "../supportTicketConstants" &&
      context.parentURL?.endsWith("/lib/validation/supportTicket.ts")
    ) {
      return nextResolve("../supportTicketConstants.ts", context);
    }
    return nextResolve(specifier, context);
  },
});

const {
  adminTicketUpdateSchema,
  createSupportTicketInputSchema,
  customerTicketReplySchema,
} = await import("../lib/validation/supportTicket.ts");

const validCreateInput = {
  category: "delivery",
  subject: "Package is delayed",
  description: "My order has not arrived yet.",
};

test("ticket creation trims text and defaults to preview confirmation", () => {
  const result = createSupportTicketInputSchema.safeParse({
    ...validCreateInput,
    subject: "  Package is delayed  ",
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.subject, "Package is delayed");
    assert.equal(result.data.confirmation, "preview");
  }
});

test("ticket creation rejects invalid categories, oversized text, and client user IDs", () => {
  for (const input of [
    { ...validCreateInput, category: "billing" },
    { ...validCreateInput, description: "x".repeat(4001) },
    { ...validCreateInput, userId: "attacker-controlled" },
    { ...validCreateInput, orderId: "not-an-object-id" },
  ]) {
    assert.equal(createSupportTicketInputSchema.safeParse(input).success, false);
  }
});

test("guest ticket contact details and admin update fields are validated", () => {
  assert.equal(
    createSupportTicketInputSchema.safeParse({
      ...validCreateInput,
      name: "Guest Customer",
      email: "guest@example.com",
    }).success,
    true
  );
  assert.equal(
    createSupportTicketInputSchema.safeParse({
      ...validCreateInput,
      email: "not-an-email",
    }).success,
    false
  );
  assert.equal(
    customerTicketReplySchema.safeParse({ text: "  Thanks  " }).success,
    true
  );
  assert.equal(
    customerTicketReplySchema.safeParse({ text: "x".repeat(4001) }).success,
    false
  );
  assert.equal(
    adminTicketUpdateSchema.safeParse({
      status: "waiting_customer",
      priority: "high",
      message: "Please share more details.",
    }).success,
    true
  );
  assert.equal(adminTicketUpdateSchema.safeParse({ status: "unknown" }).success, false);
  assert.equal(adminTicketUpdateSchema.safeParse({}).success, false);
});
