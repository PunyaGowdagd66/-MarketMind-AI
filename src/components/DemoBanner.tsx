import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function DemoDataLabel({ text = 'DEMO DATA' }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap shrink-0">
      {text}
    </span>
  );
}

export function DemoBanner({ onSignInClick }: { onSignInClick?: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs sm:text-sm"
    >
      <div className="flex items-center gap-2 font-medium">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>DEMO DATA — Illustrative information, not verified live market data.</span>
      </div>
      {onSignInClick && (
        <button
          type="button"
          onClick={onSignInClick}
          className="px-3 py-1 rounded-md text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0"
        >
          Sign In for Live Workspace
        </button>
      )}
    </div>
  );
}
