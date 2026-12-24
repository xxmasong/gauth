import Mark from "./Mark.js";
import ThemeToggle from "./ThemeToggle.js";
import SubmitButton from "./SubmitButton.js";

export default function Header({ demo }) {
  return (
    <header className="top">
      <a href="/" className="brand">
        <Mark />
        gauth
      </a>
      <span className={demo ? "mode" : "mode live"}>{demo ? "Demo mode" : "Live"}</span>
      <div className="top-actions">
        <ThemeToggle />
        <details className="menu">
          <summary className="btn btn-quiet" aria-label="More actions">
            Menu
          </summary>
          <div className="menu-list" role="menu">
            <a className="btn" role="menuitem" href="/connect">
              {demo ? "Choose a demo account" : "Sign in with Google"}
            </a>
            <a className="btn" role="menuitem" href="/api/status" target="_blank" rel="noreferrer">
              Status JSON
            </a>
            {demo ? (
              <form method="post" action="/api/demo/reset">
                <SubmitButton className="btn" role="menuitem">
                  Reset demo data
                </SubmitButton>
              </form>
            ) : null}
          </div>
        </details>
      </div>
    </header>
  );
}
