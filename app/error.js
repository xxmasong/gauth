"use client";

export default function Error({ reset }) {
  return (
    <div className="shell">
      <main className="chooser">
        <h1>Something went wrong</h1>
        <p>The page could not load the account state. Your stored data is unchanged.</p>
        <div className="actions">
          <button className="btn btn-primary" type="button" onClick={() => reset()}>
            Try again
          </button>
          <a className="btn" href="/">
            Home
          </a>
        </div>
      </main>
    </div>
  );
}
