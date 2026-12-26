import { connectDB } from "@/lib/mongoDB";
import { requireCustomer } from "@/lib/auth/authorization";
import Order from "@/models/order";
import ReturnRequest from "@/models/returnRequest";
import {
    CUSTOMER_ORDER_DETAIL_FIELDS,
    customerJson,
    getCustomerAuthErrorResponse,
    serializeCustomerOrderDetail,
} from "../_utils";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireCustomer(request);
        const { id } = await params;
        if (!/^[a-f\d]{24}$/i.test(id)) {
            return customerJson({ message: "Invalid order ID." }, 400);
        }

        await connectDB();
        const [order, returnRequest] = await Promise.all([
            Order.findOne({
                _id: id,
                userId: session.user.id,
            })
                .select(CUSTOMER_ORDER_DETAIL_FIELDS)
                .lean()
                .exec(),
            ReturnRequest.findOne({
                orderId: id,
                userId: session.user.id,
            })
                  .select("_id type status createdAt adminNote receivedAt")
                .lean()
                .exec(),
        ]);

        if (!order) {
            return customerJson({ message: "Order not found." }, 404);
        }

        return customerJson({
            order: {
                ...serializeCustomerOrderDetail(order),
                returnRequest: returnRequest
                    ? {
                          id: String(returnRequest._id),
                          type: returnRequest.type,
                          status:
                              returnRequest.status === "approved" &&
                              returnRequest.receivedAt
                                  ? "received"
                                  : returnRequest.status,
                          createdAt: returnRequest.createdAt ?? null,
                          adminNote: returnRequest.adminNote ?? "",
                      }
                    : null,
            },
        });
    } catch (error) {
        const authResponse = getCustomerAuthErrorResponse(error);
        if (authResponse) {
            return authResponse;
        }

        console.error("GET /api/account/orders/[id] error:", error);
        return customerJson({ message: "Failed to load account order." }, 500);
    }
}
