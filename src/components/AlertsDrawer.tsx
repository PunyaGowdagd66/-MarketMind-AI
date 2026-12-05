import React from 'react';
import { Bell, Check, X } from 'lucide-react';
import type { MarketAlert } from '../types/marketmind';

interface AlertsDrawerProps {
  open: boolean;
  onClose: () => void;
  alerts: MarketAlert[];
  onMarkRead: (alertId: string) => void;
}

export function AlertsDrawer({ open, onClose, alerts, onMarkRead }: AlertsDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-label="Market Alerts"
        className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Market Alerts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts panel"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {alerts.length === 0 ? (
            <div className="text-center py-12 text-sm text-slate-500 dark:text-slate-400">
              No alerts triggered yet. Alerts appear automatically when analyzed data reveals notable sentiment shifts, pricing gaps, or demand trends.
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.alertId}
                className={`p-4 rounded-xl border transition-colors ${
                  alert.readStatus
                    ? 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-75'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`font-semibold uppercase tracking-wide ${
                          alert.severity === 'high'
                            ? 'text-red-600 dark:text-red-400'
                            : alert.severity === 'medium'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-teal-600 dark:text-teal-400'
                        }`}
                      >
                        {alert.severity} severity
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{alert.createdAt.slice(0, 10)}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {alert.title}
                    </h3>
                  </div>

                  {!alert.readStatus && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(alert.alertId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark read
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {alert.description}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Alerts are generated strictly from analyzed project evidence when a research pipeline executes.
        </div>
      </div>
    </div>
  );
}
