export default function NotFound() {
  return (
    <div className="shell">
      <main className="chooser">
        <h1>Page not found</h1>
        <p>There is nothing at this address.</p>
        <a className="btn btn-primary" href="/">
          Back to the switcher
        </a>
      </main>
    </div>
  );
}
