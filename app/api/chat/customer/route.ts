import { streamText, tool, convertToModelMessages, stepCountIs } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
// import { getSession } from '@/lib/auth';

export async function POST(req: Request) {
  const { messages } = await req.json();
  // const session = await getSession(); // your auth, server side

  const result = streamText({
    model: google('gemini-3.5-flash-lite'),
    system: 'You are the CLOTHIX customer support assistant. Only answer about the store...',
    messages: await convertToModelMessages(messages),
    stopWhen: stepCountIs(5),
    tools: {
      searchProducts: tool({
        description: 'Search products by name, category, size or price',
        inputSchema: z.object({ query: z.string(), maxPrice: z.number().optional() }),
        execute: async ({ query, maxPrice }) => { /* your MongoDB query */ },
      }),
      getMyOrders: tool({
        description: "Get the logged-in customer's recent orders",
        inputSchema: z.object({}),
        execute: async () => { /* uses session.user.id, never a model-supplied id */ },
      }),
    },
    onStepFinish: ({ toolCalls, toolResults }) => {
    console.log("TOOL CALLS:", JSON.stringify(toolCalls));
    console.log("TOOL RESULTS:", JSON.stringify(toolResults));
  },
  }
);

  return result.toUIMessageStreamResponse();
  
}