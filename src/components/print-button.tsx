"use client";

/** Opens the browser's print dialog, where "Save as PDF" is one of the choices. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-mark text-mark-ink cursor-pointer rounded-md px-4 py-2 font-semibold print:hidden"
    >
      Print or save as PDF
    </button>
  );
}
