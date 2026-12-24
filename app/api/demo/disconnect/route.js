import { isDemo } from "../../../../lib/mode.js";
import { disconnectDemo, validId } from "../../../../lib/demo.js";
import { demoIdFrom, seeOther } from "../../../../lib/http.js";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!isDemo()) return seeOther("/?error=demo-off");
  const id = demoIdFrom(req);
  if (!validId(id)) return seeOther("/?error=session");
  const result = await disconnectDemo(id);
  return seeOther(result.unchanged ? "/" : "/?notice=disconnected");
}
