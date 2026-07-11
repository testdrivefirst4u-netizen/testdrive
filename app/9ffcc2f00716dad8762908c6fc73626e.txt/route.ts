import { NextResponse } from "next/server";

// IndexNow key verification file — must be served at /<key>.txt with the bare key as
// the body. Bing/Yandex fetch this to confirm we own the domain before accepting pings.
export async function GET() {
  return new NextResponse("9ffcc2f00716dad8762908c6fc73626e", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
