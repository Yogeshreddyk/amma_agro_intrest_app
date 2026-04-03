import { NextResponse } from "next/server";

import { sendDailyOutstandingMessages } from "@/lib/actions";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authorization !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await sendDailyOutstandingMessages();
  return NextResponse.json({ sent: results.length, results });
}
