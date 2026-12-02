import React from "react";
import { FlaskConical } from "lucide-react";

export const DEMO_NOTE =
  "Demo version with prepared scenarios. The original version uses the OpenAI API (GPT-4o) and a Flask backend.";

export default function DemoBadge({
  withNote = false,
  className = "",
}: {
  withNote?: boolean;
  className?: string;
}) {
  return (
    <div className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200"
        title={DEMO_NOTE}
      >
        <FlaskConical className="h-3 w-3" />
        Demo mode
      </span>
      {withNote && <span className="text-xs text-slate-400">{DEMO_NOTE}</span>}
    </div>
  );
}
