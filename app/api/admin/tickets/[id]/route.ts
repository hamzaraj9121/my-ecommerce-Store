import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import {
  validateRequestOrigin,
  validateRequestOriginForRead,
} from "@/lib/auth/origin";
import {
  findAdminTicket,
  SupportTicketError,
  updateAdminTicket,
} from "@/lib/supportTickets";
import { adminTicketUpdateSchema } from "@/lib/validation/supportTicket";
import { adminJson } from "../../return-requests/_utils";

function isObjectId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    validateRequestOriginForRead(request);
    const { id } = await params;
    if (!isObjectId(id)) {
      return adminJson({ message: "Invalid ticket ID." }, 400);
    }
    const ticket = await findAdminTicket(id);
    if (!ticket) return adminJson({ message: "Ticket not found." }, 404);
    return adminJson({ ticket });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("GET /api/admin/tickets/[id] error:", error);
    return adminJson({ message: "Failed to load support ticket." }, 500);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);
    const { id } = await params;
    if (!isObjectId(id)) {
      return adminJson({ message: "Invalid ticket ID." }, 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return adminJson({ message: "Invalid request body." }, 400);
    }
    const parsed = adminTicketUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return adminJson({ message: "Invalid ticket update." }, 400);
    }

    const ticket = await updateAdminTicket(id, parsed.data);
    if (!ticket) return adminJson({ message: "Ticket not found." }, 404);
    return adminJson({ ticket });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof SupportTicketError) {
      return adminJson({ message: error.message }, error.status);
    }
    console.error("PATCH /api/admin/tickets/[id] error:", error);
    return adminJson({ message: "Failed to update support ticket." }, 500);
  }
}
