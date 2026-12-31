import { requireCustomer } from "@/lib/auth/authorization";
import {
  customerJson,
  getCustomerAuthErrorResponse,
} from "../../orders/_utils";
import {
  addCustomerTicketReply,
  findCustomerTicket,
  SupportTicketError,
} from "@/lib/supportTickets";
import { customerTicketReplySchema } from "@/lib/validation/supportTicket";

function isObjectId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireCustomer(request);
    const { id } = await params;
    if (!isObjectId(id)) {
      return customerJson({ message: "Invalid ticket ID." }, 400);
    }
    const ticket = await findCustomerTicket(id, session.user.id);
    if (!ticket) {
      return customerJson({ message: "Ticket not found." }, 404);
    }
    return customerJson({ ticket });
  } catch (error) {
    const authResponse = getCustomerAuthErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("GET /api/account/tickets/[id] error:", error);
    return customerJson({ message: "Failed to load support ticket." }, 500);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireCustomer(request);
    const { id } = await params;
    if (!isObjectId(id)) {
      return customerJson({ message: "Invalid ticket ID." }, 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return customerJson({ message: "Invalid request body." }, 400);
    }
    const parsed = customerTicketReplySchema.safeParse(body);
    if (!parsed.success) {
      return customerJson({ message: "Invalid ticket reply." }, 400);
    }

    const ticket = await addCustomerTicketReply(
      id,
      session.user.id,
      parsed.data.text
    );
    if (!ticket) {
      return customerJson({ message: "Ticket not found." }, 404);
    }
    return customerJson({ ticket });
  } catch (error) {
    const authResponse = getCustomerAuthErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof SupportTicketError) {
      return customerJson({ message: error.message }, error.status);
    }
    console.error("POST /api/account/tickets/[id] error:", error);
    return customerJson({ message: "Failed to send ticket reply." }, 500);
  }
}
