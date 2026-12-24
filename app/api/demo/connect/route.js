import { isDemo } from "../../../../lib/mode.js";
import { connectDemo, validId } from "../../../../lib/demo.js";
import { demoIdFrom, seeOther } from "../../../../lib/http.js";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!isDemo()) return seeOther("/?error=demo-off");
  const id = demoIdFrom(req);
  if (!validId(id)) return seeOther("/?error=session");
  const form = await req.formData().catch(() => null);
  const email = form?.get("email");
  try {
    const result = await connectDemo(id, String(email || ""));
    if (result.unchanged) return seeOther("/?notice=same");
    return seeOther(`/?notice=${result.event.event === "account.switched" ? "switched" : "connected"}`);
  } catch {
    return seeOther("/connect?error=account");
  }
}
