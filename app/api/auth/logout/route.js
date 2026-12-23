import { NextResponse } from "next/server";
import { appendHistory, clearActive, readActive } from "../../../../lib/store.js";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const previous = await readActive();
  await clearActive();
  if (previous) await appendHistory({ action: "disconnected", email: previous.email, name: previous.name });
  const base = process.env.APP_BASE_URL || new URL(req.url).origin;
  return NextResponse.redirect(`${base}/`);
}
