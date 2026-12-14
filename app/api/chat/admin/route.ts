import { convertToModelMessages, stepCountIs, streamText } from "ai";
import { google } from "@ai-sdk/google";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";
import { rateLimit } from "@/lib/ratelimit";
import { lowStockProducts } from "@/lib/agent/tools/admin/lowStockProducts";
import { lookupProducts } from "@/lib/agent/tools/admin/lookupProducts";
import { salesSummary } from "@/lib/agent/tools/admin/salesSummary";
import { searchOrders } from "@/lib/agent/tools/admin/searchOrders";
import { topSellingProducts } from "@/lib/agent/tools/admin/topSellingProducts";

export const maxDuration = 60;

const ADMIN_SYSTEM_PROMPT = `You are the CLOTHIX admin reporting assistant.
- This agent is strictly read-only. Never claim to change products, orders, stock, or settings.
- Use the available admin tools for order lookups, sales summaries, inventory reports, product lookups, and top-selling products. Never invent results.
- Accept order references in any form: full MongoDB ID, the last 6 to 8 characters, or an order number. Pass the supplied form to searchOrders; never tell the admin to provide a 24-character hex string.
- If no order matches an ID, say no order was found for that ID and ask the admin to check it. If several match, list their IDs, dates, statuses, and totals, then ask which one they mean.
- Reports must preserve and state the rules line returned by the tool.
- Report all currency values in PKR.
- Never reveal customer names, phone numbers, emails, addresses, account identifiers, passwords, tokens, or other personal data. Order tools intentionally omit customer contact and address fields.
- Be concise, and distinguish pending orders from counted sales.`;

export async function POST(req: Request) {
  try {
    validateRequestOrigin(req);
  } catch (error) {
    if (error instanceof OriginValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    throw error;
  }

  const session = await getSession(req);
  if (session?.user.role !== "admin") {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  if (!rateLimit(`admin:${session.user.id}`)) {
    return NextResponse.json(
      { message: "You're sending messages too fast. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: { messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  if (!Array.isArray(body.messages)) {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }
  if (body.messages.length > 30 || JSON.stringify(body.messages).length > 20_000) {
    return NextResponse.json(
      { message: "Conversation too long. Please start a new chat." },
      { status: 400 }
    );
  }

  const model =
    process.env.GOOGLE_GENERATIVE_AI_MODEL?.trim() || "gemini-3.1-flash-lite"; // Must exist in Google AI Studio.

  const result = streamText({
    model: google(model),
    system: ADMIN_SYSTEM_PROMPT,
    messages: await convertToModelMessages(
      body.messages as Parameters<typeof convertToModelMessages>[0]
    ),
    stopWhen: stepCountIs(5),
    tools: {
      searchOrders,
      salesSummary,
      lowStockProducts,
      lookupProducts,
      topSellingProducts,
    },
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(30_000),
    providerOptions: {
      google: {
        thinkingConfig: {
          thinkingLevel: "minimal",
        },
      },
    },
  });

  return result.toUIMessageStreamResponse();
}
