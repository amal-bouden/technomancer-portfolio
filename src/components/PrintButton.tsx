"use client";

/** Opens the print dialog; the print stylesheet turns the page into a plain one-page CV. */
export default function PrintButton({ label, className }: { label: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {label}
    </button>
  );
}
