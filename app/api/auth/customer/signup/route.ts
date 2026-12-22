import { NextResponse } from "next/server";
import { POST as registerCustomer } from "@/app/api/auth/register/route";
import { POST as loginCustomer } from "@/app/api/auth/login/route";

function createRequest(
  request: Request,
  body: unknown
): Request {
  return new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify(body),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid request body." },
      { status: 400 }
    );
  }

  const signupResponse = await registerCustomer(
    createRequest(request, body)
  );
  if (!signupResponse.ok) {
    return signupResponse;
  }

  return loginCustomer(createRequest(request, body));
}
