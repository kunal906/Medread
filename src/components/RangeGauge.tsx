"use client";

import type { Status } from "@/data/biomarkers";

interface RangeGaugeProps {
  value: number;
  min: number;
  max: number;
  status: Status;
  unit: string;
}

export function RangeGauge({ value, min, max, status }: RangeGaugeProps) {
  // Compute a display window that always includes the value and the reference range with padding
  const range = max - min || 1;
  const pad = range * 0.6;
  const windowMin = Math.min(min - pad, value - range * 0.2, 0);
  const windowMax = Math.max(max + pad, value + range * 0.2);
  const span = windowMax - windowMin || 1;

  const toPct = (v: number) => ((v - windowMin) / span) * 100;
  const valuePct = Math.min(98, Math.max(2, toPct(value)));
  const minPct = toPct(min);
  const maxPct = toPct(max);

  const statusColor =
    status === "NORMAL"
      ? "bg-emerald-500"
      : status === "BORDERLINE"
        ? "bg-amber-500"
        : "bg-rose-500";

  const statusRing =
    status === "NORMAL"
      ? "ring-emerald-600"
      : status === "BORDERLINE"
        ? "ring-amber-600"
        : "ring-rose-600";

  return (
    <div className="w-full" aria-label={`Value ${value}, reference range ${min} to ${max}`}>
      <div className="relative h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
        {/* low zone */}
        <div
          className="absolute inset-y-0 left-0 bg-amber-200/80 dark:bg-amber-900/50"
          style={{ width: `${minPct}%` }}
        />
        {/* normal zone */}
        <div
          className="absolute inset-y-0 bg-emerald-200/90 dark:bg-emerald-900/50"
          style={{ left: `${minPct}%`, width: `${Math.max(0, maxPct - minPct)}%` }}
        />
        {/* high zone */}
        <div
          className="absolute inset-y-0 right-0 bg-rose-200/80 dark:bg-rose-900/50"
          style={{ left: `${maxPct}%` }}
        />
        {/* value marker */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-700 ease-out"
          style={{ left: `${valuePct}%` }}
        >
          <div className={`h-5 w-5 rounded-full ${statusColor} ring-2 ring-white dark:ring-slate-900 shadow-md ${statusRing}`} />
        </div>
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
        <span style={{ marginLeft: `${Math.max(0, minPct - 4)}%` }} className="shrink-0">
          {min}
        </span>
        <span className="sr-only">to</span>
        <span style={{ marginRight: `${Math.max(0, 100 - maxPct - 4)}%` }} className="shrink-0 text-right">
          {max}
        </span>
      </div>
    </div>
  );
}
