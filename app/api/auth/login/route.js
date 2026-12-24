import { NextResponse } from "next/server";
import crypto from "crypto";
import { authUrl } from "../../../../lib/google.js";
import { isDemo } from "../../../../lib/mode.js";
import { seeOther } from "../../../../lib/http.js";

export const dynamic = "force-dynamic";

export async function GET() {
  // Demo mode never sends anyone to Google: show the simulated account chooser.
  if (isDemo()) return seeOther("/connect");
  const state = crypto.randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authUrl(state));
  // CSRF: stash state in a short-lived cookie, verified in the callback.
  res.cookies.set("oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    maxAge: 600,
    path: "/",
  });
  return res;
}
