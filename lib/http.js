// Relative 303 redirects: correct behind the front-door proxy, whatever Host it sends.
export function seeOther(location) {
  return new Response(null, { status: 303, headers: { location, "cache-control": "no-store" } });
}

export const demoIdFrom = (req) => req.cookies.get("gauth_demo")?.value;
