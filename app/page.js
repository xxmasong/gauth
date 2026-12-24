import { cookies } from "next/headers";
import { getView } from "../lib/view.js";
import { DEMO_ACCOUNTS } from "../lib/demo.js";
import Header from "./components/Header.js";
import Avatar from "./components/Avatar.js";
import LocalTime from "./components/LocalTime.js";
import SubmitButton from "./components/SubmitButton.js";

export const dynamic = "force-dynamic";

const SCOPE_NAMES = {
  drive: "Drive", spreadsheets: "Sheets", documents: "Docs", presentations: "Slides", calendar: "Calendar",
  "forms.body": "Forms", "gmail.modify": "Gmail", contacts: "Contacts", tasks: "Tasks",
};

const NOTICES = {
  connected: "Account connected. The n8n credential now points at it.",
  switched: "Account switched. n8n was told and its credential updated.",
  disconnected: "Account disconnected. Workflows using it will pause until you connect another.",
  same: "That account is already active. Nothing changed.",
  reset: "Demo data reset to the starting sample.",
};
const ERRORS = {
  session: "Your demo session expired. Reload the page to start a new one.",
  "demo-off": "Demo actions are off because this server runs in live mode.",
  oauth: "Google sign-in did not finish. Try again.",
  state: "Sign-in check failed (state mismatch). Start the sign-in again.",
  key: "Tokens were not stored: GAUTH_ENCRYPTION_KEY is missing or invalid.",
};

function scopeNames(scopes) {
  const names = scopes.map((s) => SCOPE_NAMES[s.split("/").pop()]).filter(Boolean);
  return [...new Set(names)];
}

function Envelope({ sealed }) {
  const [v, iv, tag, ct] = sealed.split(".");
  const short = ct.length > 120 ? `${ct.slice(0, 120)}…` : ct;
  return (
    <div className="envelope" aria-label="Sealed token value as stored on disk">
      <b>{v}</b>.<i title="IV">{iv}</i>.<i title="Auth tag">{tag}</i>.{short}
    </div>
  );
}

function AccountCard({ view }) {
  const a = view.active;
  if (!a) {
    return (
      <section className="card card-account" aria-labelledby="acc-title">
        <h2 id="acc-title" className="label">
          Active account <span className="status off">None</span>
        </h2>
        <div className="empty">
          <p>No Google account is active. n8n workflows that use the gauth credential are paused until you connect one.</p>
          <a className="btn btn-primary" href="/connect">
            {view.demo ? "Connect a demo account" : "Sign in with Google"}
          </a>
        </div>
      </section>
    );
  }
  return (
    <section className="card card-account" aria-labelledby="acc-title">
      <h2 id="acc-title" className="label">
        Active account <span className="status">Connected</span>
      </h2>
      <div className="who">
        <Avatar name={a.name} email={a.email} hue={a.hue} picture={a.picture} />
        <div style={{ minWidth: 0 }}>
          <div className="who-name">{a.name || a.email}</div>
          <div className="who-email">{a.email}</div>
        </div>
      </div>
      <ul className="chips" aria-label="Granted Google scopes">
        {scopeNames(a.scopes).map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="actions">
        <a className="btn btn-primary" href="/connect">
          Switch account
        </a>
        <form method="post" action={view.demo ? "/api/demo/disconnect" : "/api/auth/logout"}>
          <SubmitButton className="btn btn-danger">Disconnect</SubmitButton>
        </form>
      </div>
      <p className="meta">
        Connected <LocalTime iso={a.connectedAt} style="long" />
        {a.n8nCredentialId ? <> · n8n credential <code>{a.n8nCredentialId}</code></> : null}
      </p>
    </section>
  );
}

function RestCard({ view }) {
  const a = view.active;
  return (
    <section className="card card-rest" aria-labelledby="rest-title">
      <h2 id="rest-title" className="label">Tokens at rest</h2>
      {view.sealed ? (
        <>
          <p className="reply">This is exactly what sits in the token file:</p>
          <Envelope sealed={view.sealed} />
          <dl className="kv">
            <dt>Cipher</dt>
            <dd>AES-256-GCM, 12-byte random IV</dd>
            <dt>Key</dt>
            <dd>
              <code>GAUTH_ENCRYPTION_KEY</code> (env, never on disk)
            </dd>
            <dt>Bound to</dt>
            <dd>{a?.email} (authenticated data)</dd>
            {a?.accessMasked ? (
              <>
                <dt>Access</dt>
                <dd className="mono">{a.accessMasked}</dd>
                <dt>Refresh</dt>
                <dd className="mono">{a.refreshMasked}</dd>
              </>
            ) : null}
          </dl>
          <p className="fine">
            {view.demo
              ? "Demo tokens are fake strings, sealed the same way real ones are. Without a configured key the demo uses a random key per server start."
              : "A wrong key or an edited file fails to open instead of returning garbage."}
          </p>
        </>
      ) : view.legacyPlaintext ? (
        <p className="reply">This record was written by an older version in plain text. It is sealed on the next sign-in.</p>
      ) : (
        <p className="fine">Nothing stored. Disconnecting deletes the token file.</p>
      )}
    </section>
  );
}

function WebhookCard({ view }) {
  const [last, ...older] = view.deliveries;
  return (
    <section className="card card-webhook" aria-labelledby="hook-title">
      <h2 id="hook-title" className="label">
        n8n notification
        {view.demo ? <span className="count">simulated</span> : null}
      </h2>
      {last ? (
        <>
          <div className="delivery-line">
            <span className="mono">POST {last.target}</span>
            <span className={last.ok ? "code-ok" : "code-bad"}>{last.status || "error"}</span>
            {typeof last.ms === "number" ? <span className="t-sub">{last.ms} ms</span> : null}
            <span className="t-sub">
              <LocalTime iso={last.at} rel />
            </span>
          </div>
          {last.response?.message ? <p className="reply">{last.response.message}</p> : null}
          {last.error ? <p className="reply">{last.error}</p> : null}
          <pre className="payload" aria-label="Webhook payload">{JSON.stringify(last.event, null, 2)}</pre>
          {older.length ? (
            <p className="fine">
              {older.length} earlier {older.length === 1 ? "delivery" : "deliveries"}, all {older.every((d) => d.ok) ? "accepted" : "logged"}. The payload never carries tokens.
            </p>
          ) : null}
        </>
      ) : (
        <p className="fine">
          No deliveries yet. Set <code>N8N_WEBHOOK_URL</code> to an n8n Webhook node and every switch is posted there.
        </p>
      )}
    </section>
  );
}

const TAGS = {
  "account.switched": ["Switched", "tag swap"],
  "account.connected": ["Connected", "tag"],
  "account.disconnected": ["Disconnected", "tag off"],
};

function HistoryCard({ view }) {
  const list = view.history;
  return (
    <section className="card card-history" aria-labelledby="hist-title">
      <h2 id="hist-title" className="label">
        Switch history <span className="count">{list.length} events</span>
      </h2>
      {list.length ? (
        <ol className="timeline">
          {list.map((h, i) => {
            const key = h.event || (h.action === "disconnected" ? "account.disconnected" : "account.connected");
            const [word, cls] = TAGS[key] || TAGS["account.connected"];
            return (
              <li key={h.at + h.email + i} className={i === 0 ? "newest" : undefined}>
                {h.action === "disconnected" ? <span className="dot-off" aria-hidden="true" /> : <Avatar small name={h.name} email={h.email} hue={hueFor(h.email)} />}
                <div className="t-main">
                  <div className="t-title">{h.name || h.email}</div>
                  <div className="t-sub">
                    <span className={cls}>{word}</span>
                    <span className="hide-sm">{h.email} · </span>n8n {h.n8n || "n/a"}
                  </div>
                </div>
                <div className="t-when">
                  <LocalTime iso={h.at} />
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="fine">No switches yet. Connect an account and it shows up here.</p>
      )}
    </section>
  );
}

const hueFor = (email) => DEMO_ACCOUNTS.find((a) => a.email === email)?.hue ?? 250;

export default async function Home({ searchParams }) {
  const view = await getView(cookies().get("gauth_demo")?.value);
  const notice = NOTICES[searchParams?.notice];
  const error = ERRORS[searchParams?.error] || view.error;

  return (
    <div className="shell">
      <Header demo={view.demo} />
      <main>
        <div className="intro">
          <h1>
            One Google account behind <em>every</em> n8n workflow.
          </h1>
          <p>
            Switch the identity your automations use in one step. gauth stores the tokens sealed, updates the n8n credential and tells your workflows.
            {view.demo ? " This is the demo: the accounts are fictional and nothing talks to Google." : ""}
          </p>
        </div>
        {notice ? (
          <div className="notice" role="status">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div className="notice error" role="alert">
            {error}
            <a href="/">Reload</a>
          </div>
        ) : null}
        <div className="grid">
          <AccountCard view={view} />
          <WebhookCard view={view} />
          <RestCard view={view} />
          <HistoryCard view={view} />
        </div>
      </main>
    </div>
  );
}
