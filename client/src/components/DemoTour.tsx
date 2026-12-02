"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Shield, User, X } from "lucide-react";
import { authService, DEMO_USERNAME } from "@/services/auth";
import { adminAuth, DEMO_ADMIN_USERNAME } from "@/services/admin";
import DemoModeIndicator from "@/components/DemoModeIndicator";

type Role = "Overview" | "User" | "Admin";

interface TourStep {
  role: Role;
  path: string;
  title: string;
  body: string;
  target?: string;
  session?: "user" | "admin";
}

const STEPS: TourStep[] = [
  {
    role: "Overview",
    path: "/",
    title: "Welcome to AI Reporting | Jacksonciek",
    body: "An AI reporting assistant that answers business questions from bookkeeping reports. This tour walks through both roles: first the User (dashboard, chatbot, documents), then the Admin (OCR data intake and transactions). Press Next to move page by page.",
  },
  {
    role: "User",
    path: "/",
    title: "Step 1 · Start as a User",
    body: "Users start here. \"Start login\" opens the sign-in page; \"Register account\" creates a new demo account. Next takes you to the login page.",
    target: "start-login",
  },
  {
    role: "User",
    path: "/login/",
    title: "Step 2 · Sign in",
    body: "The demo uses a local account named Jacksonciek, so no password is needed. Press \"Sign in as Demo User\" yourself, or press Next and the tour signs you in.",
    target: "login-form",
  },
  {
    role: "User",
    path: "/dashboard/",
    session: "user",
    title: "Step 3 · User dashboard",
    body: "The dashboard shows how many conversations you have and your question activity over the last 7 days. \"Open Chatbot\" starts a conversation.",
    target: "open-chatbot",
  },
  {
    role: "User",
    path: "/chatbot/",
    session: "user",
    title: "Step 4 · Ask the AI chatbot",
    body: "Pick a question chip: sales summary, top categories, sales by city, unpaid transactions, an Excel export, or a restricted question. The bot types its answer, draws charts, and attaches files.",
    target: "question-chips",
  },
  {
    role: "User",
    path: "/chatbot/",
    session: "user",
    title: "Step 5 · Check the source",
    body: "Every answer lists the report it came from. \"View source\" opens the PDF on the exact page. The restricted question shows the security guardrail refusing it. \"Reset conversation\" starts over.",
    target: "question-chips",
  },
  {
    role: "User",
    path: "/documents/",
    title: "Step 6 · Knowledge base",
    body: "All source reports live here. Select a document to read it in the built-in viewer and see how many chatbot answers cite it.",
  },
  {
    role: "Admin",
    path: "/admin-login/",
    title: "Step 7 · Switch to Admin",
    body: "Admins manage the data the chatbot answers from. The demo admin account is Jacksonciek-admin. Press Next and the tour signs you in.",
    target: "admin-login-submit",
  },
  {
    role: "Admin",
    path: "/admin/",
    session: "admin",
    title: "Step 8 · OCR data intake",
    body: "Pick one of the sample bookkeeping PDFs and run OCR. Progress moves through Upload → OCR → Done, then you review the extracted rows, fix any field, and confirm to save them.",
    target: "ocr-samples",
  },
  {
    role: "Admin",
    path: "/admin/",
    session: "admin",
    title: "Step 9 · Manage transactions",
    body: "Saved rows appear in the transactions table. Admins can add, edit, and delete records here, and review the OCR history.",
    target: "transactions",
  },
  {
    role: "Admin",
    path: "/admin/",
    session: "admin",
    title: "Step 10 · Reset demo",
    body: "Everything is stored in your browser only. \"Reset demo\" restores the original sample data and clears the OCR history and chats.",
    target: "reset-demo",
  },
  {
    role: "Admin",
    path: "/admin/chatbot/",
    session: "admin",
    title: "Step 11 · Admin chatbot",
    body: "Admins get the same AI chatbot to check the data after an import. Use \"Back to Admin Menu\" to return.",
    target: "question-chips",
  },
  {
    role: "Overview",
    path: "/",
    title: "You're all set",
    body: "That's the full flow: User signs in → dashboard → chatbot with sources → documents; Admin signs in → OCR intake → transactions → reset. Explore freely. Click the \"Demo mode\" badge at the bottom left to replay this tour.",
  },
];

const ROLE_STYLE: Record<Role, string> = {
  Overview: "bg-white/10 text-slate-200 border-white/20",
  User: "bg-cyan-500/15 text-cyan-200 border-cyan-300/40",
  Admin: "bg-violet-500/15 text-violet-200 border-violet-300/40",
};

const normalize = (p: string) => (p.endsWith("/") ? p : `${p}/`);

const ensureSession = async (kind?: "user" | "admin") => {
  if (kind === "user" && !authService.isAuthenticated()) await authService.login(DEMO_USERNAME);
  if (kind === "admin" && !adminAuth.isAuthenticated()) await adminAuth.login(DEMO_ADMIN_USERNAME);
};

export default function DemoTour() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  // Plain React state: a browser refresh always starts the tour again from step 1.
  const [open, setOpen] = useState(true);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const step = STEPS[index];
  const onStepPage = normalize(pathname) === normalize(step.path);

  const goTo = useCallback(
    async (next: number) => {
      const target = STEPS[next];
      await ensureSession(target.session);
      setRect(null);
      setIndex(next);
      if (normalize(pathname) !== normalize(target.path)) router.push(target.path);
    },
    [pathname, router]
  );

  // Find and follow the highlighted element; pages render it after their own data loads.
  useEffect(() => {
    if (!open || !step.target || !onStepPage) {
      setRect(null);
      return;
    }
    let scrolled = false;
    const update = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (!el) return setRect(null);
      if (!scrolled) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        scrolled = true;
      }
      setRect(el.getBoundingClientRect());
    };
    update();
    const timer = window.setInterval(update, 300);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, step.target, onStepPage]);

  const close = () => setOpen(false);
  const restart = () => {
    setOpen(true);
    goTo(0);
  };
  const isLast = index === STEPS.length - 1;

  return (
    <>
      <DemoModeIndicator onClick={restart} />

      <AnimatePresence>
        {open && rect && (
          <motion.div
            key="spotlight"
            className="pointer-events-none fixed z-[70] rounded-2xl border-2 border-cyan-300"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              top: rect.top - 6,
              left: rect.left - 6,
              width: rect.width + 12,
              height: rect.height + 12,
              boxShadow: [
                "0 0 0 9999px rgba(2,6,23,0.55), 0 0 0 0 rgba(34,211,238,0.6)",
                "0 0 0 9999px rgba(2,6,23,0.55), 0 0 0 10px rgba(34,211,238,0)",
              ],
            }}
            exit={{ opacity: 0 }}
            transition={{ boxShadow: { duration: 1.6, repeat: Infinity }, default: { duration: 0.3 } }}
          />
        )}
      </AnimatePresence>

      {/* The first step is a required, centered welcome: the page stays blocked until the visitor starts the tour. */}
      <AnimatePresence>
        {open && index === 0 && (
          <motion.div
            key="welcome-backdrop"
            className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {open && (
          <motion.div
            key={index}
            role="dialog"
            aria-label="Demo guide"
            aria-modal={index === 0 ? true : undefined}
            className={`fixed z-[80] rounded-3xl border border-white/15 bg-slate-900/95 p-5 text-slate-100 shadow-2xl shadow-cyan-500/20 backdrop-blur-xl ${
              index === 0
                ? "inset-0 m-auto h-fit w-[calc(100%-2rem)] max-w-lg sm:p-7"
                : "inset-x-4 bottom-16 mx-auto max-w-md sm:left-auto sm:right-6 sm:mx-0 sm:w-[28rem]"
            }`}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.25 }}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.15em] ${ROLE_STYLE[step.role]}`}
              >
                {step.role === "Admin" ? <Shield className="h-3 w-3" /> : <User className="h-3 w-3" />}
                {step.role === "Overview" ? "Demo guide" : `${step.role} flow`}
              </span>
              {index > 0 && (
                <button onClick={close} aria-label="Close guide" className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <h2 className="text-lg font-semibold text-white">{step.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{step.body}</p>

            <div className="mt-4 flex gap-1" aria-hidden>
              {STEPS.map((s, i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    i <= index ? (s.role === "Admin" ? "bg-violet-400" : "bg-cyan-400") : "bg-white/10"
                  }`}
                />
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                {index + 1} / {STEPS.length}
              </span>
              <div className="flex items-center gap-2">
                {index > 0 && (
                  <button
                    onClick={() => goTo(index - 1)}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                )}
                <button
                  onClick={() => (isLast ? close() : goTo(index + 1))}
                  className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 hover:opacity-90"
                >
                  {isLast ? "Finish" : index === 0 ? "Start the tour" : "Next"} {!isLast && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
