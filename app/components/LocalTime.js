"use client";
import { useEffect, useState } from "react";

const fmt = (iso, style) =>
  new Date(iso).toLocaleString([], style === "short" ? { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" } : { dateStyle: "medium", timeStyle: "short" });

function relative(iso) {
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 36) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

// Server renders UTC; the browser swaps in the visitor's own time zone.
export default function LocalTime({ iso, style = "short", rel = false }) {
  const [text, setText] = useState(() => new Date(iso).toISOString().slice(0, 16).replace("T", " ") + " UTC");
  useEffect(() => setText(rel ? relative(iso) : fmt(iso, style)), [iso, style, rel]);
  return (
    <time dateTime={iso} title={new Date(iso).toISOString()}>
      {text}
    </time>
  );
}
