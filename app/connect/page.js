import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isDemo } from "../../lib/mode.js";
import { DEMO_ACCOUNTS, openWorkspace, validId } from "../../lib/demo.js";
import Header from "../components/Header.js";
import Avatar from "../components/Avatar.js";
import SubmitButton from "../components/SubmitButton.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choose an account · gauth" };

export default async function Connect({ searchParams }) {
  if (!isDemo()) redirect("/api/auth/login");
  const id = cookies().get("gauth_demo")?.value;
  let activeEmail = null;
  if (validId(id)) {
    const { state } = await openWorkspace(id);
    activeEmail = (await state.readActive().catch(() => null))?.email || null;
  }
  return (
    <div className="shell">
      <Header demo />
      <main className="chooser">
        <h1>Choose an account</h1>
        <p>This stands in for Google&apos;s sign-in. These accounts are fictional; picking one stores fake tokens and sends a simulated n8n webhook.</p>
        {searchParams?.error ? (
          <div className="notice error" role="alert">
            That account is not in the demo list. Pick one below.
          </div>
        ) : null}
        <ul className="accounts">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email}>
              <form method="post" action="/api/demo/connect">
                <input type="hidden" name="email" value={a.email} />
                <SubmitButton className="account-btn">
                  <Avatar small name={a.name} email={a.email} hue={a.hue} />
                  <span style={{ minWidth: 0 }}>
                    <span className="t-title" style={{ display: "block" }}>{a.name}</span>
                    <span className="t-sub" style={{ display: "block", overflowWrap: "anywhere" }}>{a.email}</span>
                  </span>
                  {a.email === activeEmail ? <span className="now">Active</span> : null}
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
        <a className="btn btn-quiet" href="/">
          Cancel
        </a>
      </main>
    </div>
  );
}
