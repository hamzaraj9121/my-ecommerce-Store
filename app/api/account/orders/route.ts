import { connectDB } from "@/lib/mongoDB";
import { requireCustomer } from "@/lib/auth/authorization";
import Order from "@/models/order";
import {
    CUSTOMER_ORDER_FIELDS,
    customerJson,
    getCustomerAuthErrorResponse,
    parseOrderPagination,
    serializeCustomerOrder,
} from "./_utils";

export async function GET(request: Request) {
    try {
        const session = await requireCustomer(request);
        const pagination = parseOrderPagination(new URL(request.url).searchParams);
        if (!pagination) {
            return customerJson(
                { message: "Invalid order pagination parameters." },
                400
            );
        }

        await connectDB();
        const filter = { userId: session.user.id };
        const [orders, total] = await Promise.all([
            Order.find(filter)
                .select(CUSTOMER_ORDER_FIELDS)
                .sort({ createdAt: -1, _id: -1 })
                .skip(pagination.skip)
                .limit(pagination.limit)
                .lean()
                .exec(),
            Order.countDocuments(filter).exec(),
        ]);

        return customerJson({
            orders: orders.map((order) => serializeCustomerOrder(order)),
            pagination: {
                page: pagination.page,
                limit: pagination.limit,
                total,
                totalPages: Math.ceil(total / pagination.limit),
            },
        });
    } catch (error) {
        const authResponse = getCustomerAuthErrorResponse(error);
        if (authResponse) {
            return authResponse;
        }

        console.error("GET /api/account/orders error:", error);
        return customerJson({ message: "Failed to load account orders." }, 500);
    }
}
