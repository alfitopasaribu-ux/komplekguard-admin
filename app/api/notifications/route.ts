import { NextRequest, NextResponse } from "next/server";
import { getUserFromCookie } from "@/lib/auth";
import { panelNotifications } from "@/lib/panel-notifications";

async function handle(request: NextRequest) {
  const session = await getUserFromCookie(request);
  if (!session || !["ADMIN", "KETUA_RT"].includes(session.role)) {
    return NextResponse.json({ success: false }, { status: 403 });
  }
  let body;
  if (request.method === "POST") {
    // Next can normalize a loopback IP to localhost behind a proxy. Match
    // the browser's actual host, and require same-origin on modern browsers.
    const origin = request.headers.get("origin");
    const site = request.headers.get("sec-fetch-site");
    const scheme = process.env.VERCEL ? "https:" : request.nextUrl.protocol;
    const host = request.headers.get("host");
    if (!origin || !host || origin !== scheme + "//" + host ||
        (site && site !== "same-origin") ||
        request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return NextResponse.json({ success: false }, { status: 403 });
    }
    body = await request.json().catch(() => null);
    // "review" is reserved for the verified server transaction.
    if (!body || Array.isArray(body) || !["read", "bind", "unbind"].includes(body.op)) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
  }
  try {
    const result = await panelNotifications(session.userId, body);
    return NextResponse.json(await result.json(), {
      status: result.status, headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ success: false, message: "Notifikasi belum tersedia." }, { status: 503 });
  }
}

export { handle as GET, handle as POST };
