import React, { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, FileText, XCircle } from "lucide-react";
import { documentUrl, findDocument } from "@/lib/scenarios";

export interface PdfTarget {
  document: string;
  page: number;
}

export default function PdfViewerModal({
  target,
  onClose,
}: {
  target: PdfTarget | null;
  onClose: () => void;
}) {
  const doc = target ? findDocument(target.document) : undefined;

  useEffect(() => {
    if (!target) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, onClose]);

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-md" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Document viewer"
            className="relative flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/95 shadow-2xl shadow-cyan-500/15"
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-cyan-300" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {doc?.title || target.document}
                  </p>
                  <p className="text-xs text-slate-400">
                    {target.document} · hal. {target.page}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {doc && (
                  <>
                    <Link
                      href={`/documents/?doc=${encodeURIComponent(doc.id)}&page=${target.page}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-100 hover:bg-white/10"
                    >
                      Semua dokumen
                    </Link>
                    <a
                      href={documentUrl(doc, target.page)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-100 hover:bg-white/10"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Tab baru
                    </a>
                  </>
                )}
                <button
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-100 hover:bg-white/10"
                >
                  <XCircle className="h-4 w-4" />
                  Tutup
                </button>
              </div>
            </div>
            {doc ? (
              <iframe
                key={`${doc.id}-${target.page}`}
                src={documentUrl(doc, target.page)}
                title={doc.title}
                className="h-full w-full flex-1 bg-white"
              />
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-slate-300">
                Dokumen tidak ditemukan.
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
