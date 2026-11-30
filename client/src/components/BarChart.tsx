import React from "react";
import { ScenarioChart } from "@/types";
import { formatRupiah } from "@/lib/scenarios";

// Replaces the matplotlib PNG the original backend generated and uploaded to Cloudinary.
const compact = (value: number) => {
  if (value >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
  if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  return formatRupiah(value);
};

export default function BarChart({ chart }: { chart: ScenarioChart }) {
  const max = Math.max(...chart.data.map((d) => d.value), 1);

  return (
    <figure className="mt-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
      <figcaption className="mb-3 text-xs font-medium uppercase tracking-[0.15em] text-slate-400">
        {chart.title}
      </figcaption>
      <div className="space-y-2" role="list">
        {chart.data.map((item, index) => (
          <div
            key={item.label}
            role="listitem"
            className="grid grid-cols-[minmax(7rem,9rem)_1fr_auto] items-center gap-3 text-xs"
            title={`${item.label}: ${formatRupiah(item.value)}`}
          >
            <span className="truncate text-slate-300">{item.label}</span>
            <div className="h-3 overflow-hidden rounded-full bg-white/5">
              <div
                className={`h-full rounded-full ${index === 0 ? "bg-gradient-to-r from-cyan-400 to-emerald-400" : "bg-gradient-to-r from-cyan-500/70 to-indigo-500/70"}`}
                style={{ width: `${Math.max((item.value / max) * 100, 2)}%` }}
              />
            </div>
            <span className="tabular-nums text-slate-200">{compact(item.value)}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
