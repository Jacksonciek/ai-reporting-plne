"use client";

import { motion } from "framer-motion";
import { DEMO_NOTE } from "@/components/DemoBadge";

export default function DemoModeIndicator({ onClick }: { onClick: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      title={`${DEMO_NOTE} Click to replay the guided tour.`}
      className="fixed bottom-4 left-4 z-[60] inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-slate-950/85 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200 shadow-lg shadow-amber-500/20 backdrop-blur"
      initial={{ opacity: 0, y: 12 }}
      animate={{
        opacity: 1,
        y: [0, -3, 0],
        boxShadow: [
          "0 0 0 0 rgba(251,191,36,0.35)",
          "0 0 0 8px rgba(251,191,36,0)",
          "0 0 0 0 rgba(251,191,36,0)",
        ],
      }}
      transition={{ y: { duration: 2.4, repeat: Infinity }, boxShadow: { duration: 2.4, repeat: Infinity } }}
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400" />
      </span>
      Demo mode
    </motion.button>
  );
}
