import { isDemo } from "../../../../lib/mode.js";
import { resetWorkspace, validId } from "../../../../lib/demo.js";
import { demoIdFrom, seeOther } from "../../../../lib/http.js";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!isDemo()) return seeOther("/?error=demo-off");
  const id = demoIdFrom(req);
  if (!validId(id)) return seeOther("/?error=session");
  await resetWorkspace(id);
  return seeOther("/?notice=reset");
}
