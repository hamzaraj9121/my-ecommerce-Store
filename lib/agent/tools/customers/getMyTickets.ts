import { tool } from "ai";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { listCustomerTickets } from "@/lib/supportTickets";

export function createGetMyTicketsTool(request: Request) {
  return tool({
    description:
      "List recent support tickets and their latest replies for the signed-in customer. Never accept or request a user ID. Guests cannot read tickets.",
    inputSchema: z.object({
      limit: z.number().int().min(1).max(10).default(5),
    }),
    execute: async ({ limit }) => {
      const session = await getSession(request);
      if (!session || session.user.role !== "customer") {
        return {
          authenticated: false,
          message: "Sign in to view your CLOTHIX support tickets.",
          tickets: [],
        };
      }

      const result = await listCustomerTickets(session.user.id, 1, limit);
      return {
        authenticated: true,
        found: result.tickets.length,
        tickets: result.tickets,
      };
    },
  });
}
