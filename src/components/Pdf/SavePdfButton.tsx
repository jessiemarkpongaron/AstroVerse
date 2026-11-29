/**
 * "Save as PDF": opens the browser's print dialog, where phones and computers offer
 * "Save as PDF". Print styles (index.css + print:hidden) leave only the reading, in light colors.
 */
export function SavePdfButton({ label = 'Save as PDF' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 font-medium print:hidden dark:border-dusk"
    >
      <span aria-hidden="true">⤓</span>
      {label}
    </button>
  );
}

/** Shown only on paper/PDF: where the reading came from. */
export function PrintHeader() {
  return (
    <p className="hidden border-b border-slate-300 pb-2 text-sm text-slate-600 print:block">
      ✦ AstroVerse · astroverse.digitalverseph.com
    </p>
  );
}
