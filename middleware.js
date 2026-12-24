import { NextResponse } from "next/server";

// Gives every visitor a random demo workspace id. The id is visible to the
// request that sets it, so the very first page view is already seeded.
export function middleware(req) {
  if (req.cookies.get("gauth_demo")?.value) return NextResponse.next();
  const id = crypto.randomUUID().replace(/-/g, "");
  const headers = new Headers(req.headers);
  const cookie = headers.get("cookie");
  headers.set("cookie", `${cookie ? `${cookie}; ` : ""}gauth_demo=${id}`);
  const res = NextResponse.next({ request: { headers } });
  res.cookies.set("gauth_demo", id, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.headers.get("x-forwarded-proto") === "https",
    maxAge: 60 * 60 * 24 * 14,
    path: "/",
  });
  return res;
}

export const config = { matcher: ["/((?!_next/|favicon|api/health).*)"] };
