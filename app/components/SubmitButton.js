"use client";
import { useState } from "react";

// Shows a busy state from the moment the form is sent until the next page loads.
export default function SubmitButton({ children, className = "btn", ...rest }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="submit"
      className={className}
      aria-busy={busy ? "true" : "false"}
      onClick={(e) => {
        if (busy) e.preventDefault();
        else setTimeout(() => setBusy(true), 0);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
