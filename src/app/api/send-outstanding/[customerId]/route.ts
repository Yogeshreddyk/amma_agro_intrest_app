import { NextResponse } from "next/server";

import { sendCustomerOutstandingMessage } from "@/lib/actions";

type Context = {
  params: Promise<{ customerId: string }>;
};

export async function POST(_request: Request, context: Context) {
  const { customerId } = await context.params;
  const response = await sendCustomerOutstandingMessage(Number(customerId));
  return NextResponse.json(response);
}
