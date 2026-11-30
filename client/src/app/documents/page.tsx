'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, ExternalLink, FileText } from 'lucide-react';
import { documents, documentUrl, findDocument, scenarios } from '@/lib/scenarios';
import DemoBadge from '@/components/DemoBadge';

function DocumentsView() {
  const params = useSearchParams();
  const router = useRouter();
  const initialDoc = findDocument(params.get('doc') || '') || documents[0];
  const initialPage = Math.max(1, Number(params.get('page')) || 1);
  const [activeId, setActiveId] = useState(initialDoc?.id);
  const [page, setPage] = useState(initialPage);

  // Keep the viewer in sync when "Lihat sumber" links change the query string.
  useEffect(() => {
    const doc = findDocument(params.get('doc') || '');
    if (doc) setActiveId(doc.id);
    setPage(Math.max(1, Number(params.get('page')) || 1));
  }, [params]);

  const active = findDocument(activeId || '') || documents[0];

  const selectDocument = (id: string) => {
    setActiveId(id);
    setPage(1);
    router.replace(`/documents/?doc=${encodeURIComponent(id)}&page=1`, { scroll: false });
  };

  const citedBy = (docId: string) =>
    scenarios.filter((s) => s.sources.some((src) => src.document === docId)).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_20%_20%,rgba(45,212,191,0.26),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(99,102,241,0.24),transparent_32%),radial-gradient(circle_at_50%_80%,rgba(14,165,233,0.22),transparent_38%)]" />

      <div className="relative z-10 mx-auto max-w-6xl space-y-8 px-6 py-12">
        <motion.div
          className="flex flex-wrap items-start justify-between gap-4"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <div className="flex items-center gap-3">
              <BookOpen className="h-8 w-8 text-cyan-300" />
              <h1 className="text-3xl font-semibold text-white">Knowledge base</h1>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Bundled documents behind the chatbot answers and the admin OCR demo.
            </p>
            <DemoBadge withNote className="mt-3" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
            <Link
              href="/chatbot/"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-2 text-sm font-medium text-slate-900 shadow-lg shadow-cyan-500/25"
            >
              Open Chatbot
            </Link>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <motion.ul
            className="space-y-3"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {documents.map((doc) => {
              const selected = doc.id === active?.id;
              return (
                <li key={doc.id}>
                  <button
                    onClick={() => selectDocument(doc.id)}
                    aria-current={selected ? 'true' : undefined}
                    className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-cyan-300/60 bg-cyan-500/10'
                        : 'border-white/10 bg-slate-900/60 hover:border-cyan-300/40 hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <FileText className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-white">{doc.title}</p>
                        <p className="truncate text-xs text-slate-400">{doc.id}</p>
                        {doc.period && <p className="text-xs text-slate-400">Periode: {doc.period}</p>}
                        {doc.description && <p className="text-xs text-slate-300">{doc.description}</p>}
                        <p className="text-[11px] text-slate-500">
                          {doc.pages} hal. · dikutip oleh {citedBy(doc.id)} skenario chatbot
                        </p>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </motion.ul>

          {active && (
            <motion.div
              className="flex min-h-[70vh] flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl shadow-cyan-500/10 lg:col-span-2"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
                <p className="text-sm text-slate-200">
                  {active.id} · hal. {page}
                </p>
                <a
                  href={documentUrl(active, page)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-100 hover:bg-white/10"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open in new tab
                </a>
              </div>
              <iframe
                key={`${active.id}-${page}`}
                src={documentUrl(active, page)}
                title={active.title}
                className="w-full flex-1 bg-white"
              />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={null}>
      <DocumentsView />
    </Suspense>
  );
}
