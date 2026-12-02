import { connectDB } from "@/lib/mongoDB";
import { requireCustomer } from "@/lib/auth/authorization";
import Order from "@/models/order";
import {
    CUSTOMER_ORDER_FIELDS,
    customerJson,
    getCustomerAuthErrorResponse,
    serializeCustomerOrder,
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
        const order = await Order.findOne({
            _id: id,
            userId: session.user.id,
        })
            .select(CUSTOMER_ORDER_FIELDS)
            .lean()
            .exec();

        if (!order) {
            return customerJson({ message: "Order not found." }, 404);
        }

        return customerJson({ order: serializeCustomerOrder(order) });
    } catch (error) {
        const authResponse = getCustomerAuthErrorResponse(error);
        if (authResponse) {
            return authResponse;
        }

        console.error("GET /api/account/orders/[id] error:", error);
        return customerJson({ message: "Failed to load account order." }, 500);
    }
}
