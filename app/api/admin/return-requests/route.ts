import { connectDB } from "@/lib/mongoDB";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOriginForRead } from "@/lib/auth/origin";
import {
  isReturnRequestStatus,
  isReturnRequestType,
} from "@/lib/returnRequests/adminValidation";
import ReturnRequest from "@/models/returnRequest";
import {
  adminJson,
  serializeAdminReturnRequest,
  type AdminReturnRequestRecord,
} from "./_utils";

function parsePagination(searchParams: URLSearchParams) {
  const pageValue = searchParams.get("page") ?? "1";
  const limitValue = searchParams.get("limit") ?? "20";
  const status = searchParams.get("status") ?? "";
  const type = searchParams.get("type") ?? "";

  for (const key of searchParams.keys()) {
    if (!["page", "limit", "status", "type"].includes(key)) {
      return null;
    }
  }
  if (
    !/^[1-9]\d*$/.test(pageValue) ||
    !/^[1-9]\d*$/.test(limitValue)
  ) {
    return null;
  }

  const page = Number(pageValue);
  const limit = Number(limitValue);
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    limit > 50
  ) {
    return null;
  }
  if (status && !isReturnRequestStatus(status)) {
    return null;
  }
  if (type && !isReturnRequestType(type)) {
    return null;
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    status,
    type,
  };
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    validateRequestOriginForRead(request);
    const pagination = parsePagination(
      new URL(request.url).searchParams
    );
    if (!pagination) {
      return adminJson(
        { message: "Invalid return request filters." },
        400
      );
    }

    await connectDB();
    const filter: Record<string, unknown> = {};
    if (pagination.status === "received") {
      filter.$or = [
        { status: "received" },
        { status: "approved", receivedAt: { $ne: null } },
      ];
    } else if (pagination.status === "approved") {
      filter.status = "approved";
      filter.receivedAt = null;
    } else if (pagination.status) {
      filter.status = pagination.status;
    }
    if (pagination.type) {
      filter.type = pagination.type;
    }

    const [requests, total] = await Promise.all([
      ReturnRequest.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean()
        .exec(),
      ReturnRequest.countDocuments(filter).exec(),
    ]);

    return adminJson({
      requests: requests.map((request) =>
        serializeAdminReturnRequest(
          request as unknown as AdminReturnRequestRecord
        )
      ),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("GET /api/admin/return-requests error:", error);
    return adminJson(
      { message: "Failed to load return requests." },
      500
    );
  }
}
