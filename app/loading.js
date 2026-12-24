export default function Loading() {
  return (
    <div className="shell" aria-busy="true">
      <span className="sr-only" role="status">Loading</span>
      <div className="grid">
        <div className="skeleton card-account" />
        <div className="skeleton card-webhook" />
      </div>
    </div>
  );
}
