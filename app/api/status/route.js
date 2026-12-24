import { NextResponse } from "next/server";
import { getView } from "../../../lib/view.js";

export const dynamic = "force-dynamic";

// Non-sensitive status: who is the active account (no tokens).
export async function GET(req) {
  const view = await getView(req.cookies.get("gauth_demo")?.value);
  if (view.error && !view.active) return NextResponse.json({ mode: view.demo ? "demo" : "live", error: view.error }, { status: 500 });
  const mode = view.demo ? "demo" : "live";
  if (!view.active) return NextResponse.json({ mode, connected: false });
  const { email, name, connectedAt, scopes } = view.active;
  return NextResponse.json({ mode, connected: true, email, name, connectedAt, scopes });
}
