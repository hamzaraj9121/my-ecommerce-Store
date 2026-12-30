import { tool } from "ai";
import { getSession } from "@/lib/auth/session";
import {
  createSupportTicket as persistSupportTicket,
  SupportTicketError,
} from "@/lib/supportTickets";
import { createSupportTicketInputSchema } from "@/lib/validation/supportTicket";

function isExplicitConfirmation(message: string): boolean {
  const normalized = message
    .trim()
    .toLowerCase()
    .replace(/[.!?۔]+$/u, "")
    .replace(/[,،]/gu, "")
    .replace(/\s+/g, " ");

  return /^(yes|yeah|yep|sure|okay|ok|confirm|confirmed|go ahead|create it|submit it|yes please|yes create it|yes submit it|please create it|please submit it|haan|han|jee|ji|theek hai|thik hai|bana do|banado|kar do|kardo|haan create kar do|haan submit kar do|جی|جی ہاں|ٹھیک ہے|بنا دیں|بنا دو|ہاں)$/u.test(normalized);
}

export function createCreateSupportTicketTool(
  request: Request,
  latestCustomerMessage: string,
  latestAssistantMessage: string
) {
  return tool({
    description:
      "Create a CLOTHIX support ticket. First call with confirmation='preview', then show the exact ticket summary and wait for the customer to explicitly confirm. Only after an explicit confirmation in the latest customer message, call again with the same details and confirmation='confirmed'. Never claim a ticket was created unless the tool returns created=true.",
    inputSchema: createSupportTicketInputSchema,
    execute: async (input) => {
      if (input.confirmation === "preview") {
        return {
          created: false,
          needsConfirmation: true,
          summary: {
            category: input.category,
            subject: input.subject,
            description: input.description,
            orderId: input.orderId ?? null,
          },
          message:
            "Show this summary to the customer and ask them to confirm before creating the ticket.",
        };
      }

      if (!isExplicitConfirmation(latestCustomerMessage)) {
        return {
          created: false,
          needsConfirmation: true,
          message:
            "The latest customer message is not an explicit confirmation. Show the ticket summary and ask for confirmation.",
        };
      }

      const assistantSummary = latestAssistantMessage.toLowerCase();
      const hasPresentedSummary =
        assistantSummary.includes(input.subject.trim().toLowerCase()) &&
        assistantSummary.includes(input.category.replaceAll("_", " ")) &&
        /ticket|support request/.test(assistantSummary);
      if (!hasPresentedSummary) {
        return {
          created: false,
          needsConfirmation: true,
          message:
            "Present the category and subject as a ticket summary, then ask for confirmation before creating it.",
        };
      }

      const session = await getSession(request);
      if (session?.user.role === "admin") {
        return {
          created: false,
          message: "Ticket creation is only available from customer support chat.",
        };
      }

      const isCustomer = session?.user.role === "customer";
      const name = isCustomer ? session.user.fullName : input.name;
      const email = isCustomer ? session.user.email : input.email;
      if (!name || !email) {
        return {
          created: false,
          needsMoreInformation: true,
          message: "Ask the guest for their name and email address.",
        };
      }

      try {
        const result = await persistSupportTicket(
          {
            userId: isCustomer ? session.user.id : null,
            name,
            email,
            orderId: input.orderId,
            category: input.category,
            subject: input.subject,
            description: input.description,
          },
          request
        );

        return {
          created: true,
          duplicate: result.duplicate,
          ticketNumber: result.ticket.ticketNumber,
          status: result.ticket.status,
          message: result.duplicate
            ? "An active ticket with these details already exists; return its ticket number."
            : "Ticket created. Return the ticket number to the customer.",
        };
      } catch (error) {
        if (error instanceof SupportTicketError) {
          return {
            created: false,
            message: error.message,
          };
        }
        throw error;
      }
    },
  });
}
