import { NextResponse } from "next/server";

const GO2RTC_STREAMS_URL = "http://127.0.0.1:1984/api/streams";

export async function GET() {
  try {
    const response = await fetch(GO2RTC_STREAMS_URL, {
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "go2rtc unavailable" }, { status: 503 });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "go2rtc unavailable" }, { status: 503 });
  }
}
