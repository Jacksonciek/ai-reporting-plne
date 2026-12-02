import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Send,
  Bot,
  User,
  Download,
  FileText,
  Copy,
  Check,
  Sparkles,
  RotateCcw,
  BookOpen,
  ShieldAlert,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Message } from "@/types";
import { scenarios } from "@/lib/scenarios";
import BarChart from "@/components/BarChart";
import DemoBadge, { DEMO_NOTE } from "@/components/DemoBadge";
import { COPYRIGHT } from "@/components/SiteFooter";
import PdfViewerModal, { PdfTarget } from "@/components/PdfViewerModal";

interface ChatInterfaceProps {
  roomId: string | null;
  sidebarExpanded: boolean;
  messages: Message[];
  onSendMessage: (message: string) => Promise<void>;
  isBotTyping: boolean;
  onNewChat: () => void;
  onResetConversation: () => Promise<void>;
  onTypingDone: (messageId: string) => void;
}

type Segment = { text: string; bold: boolean };

const parseBold = (text: string): Segment[] => {
  const segments: Segment[] = [];
  const regex = /\*\*([\s\S]*?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) segments.push({ text: text.slice(lastIndex, match.index), bold: false });
    segments.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) segments.push({ text: text.slice(lastIndex), bold: false });
  return segments.length ? segments : [{ text, bold: false }];
};

const renderSegments = (segments: Segment[], visibleChars = Infinity) => {
  const nodes: React.ReactNode[] = [];
  let remaining = visibleChars;
  segments.forEach((segment, index) => {
    if (remaining <= 0) return;
    const shown = segment.text.slice(0, remaining);
    remaining -= shown.length;
    nodes.push(segment.bold ? <strong key={index}>{shown}</strong> : <React.Fragment key={index}>{shown}</React.Fragment>);
  });
  return nodes;
};

/** Reveals a scripted answer gradually so it feels like a streamed LLM reply. */
const TypewriterText: React.FC<{
  text: string;
  onProgress: () => void;
  onDone: () => void;
}> = ({ text, onProgress, onDone }) => {
  const segments = useMemo(() => parseBold(text), [text]);
  const total = useMemo(() => segments.reduce((sum, s) => sum + s.text.length, 0), [segments]);
  const [visible, setVisible] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    // Finish any answer in roughly 2–3 seconds regardless of its length.
    const step = Math.max(2, Math.ceil(total / 130));
    const timer = setInterval(() => {
      setVisible((prev) => Math.min(prev + step, total));
    }, 18);
    return () => clearInterval(timer);
  }, [total]);

  useEffect(() => {
    onProgress();
    if (visible >= total && !doneRef.current) {
      doneRef.current = true;
      onDone();
    }
  }, [visible, total, onProgress, onDone]);

  return (
    <>
      {renderSegments(segments, visible)}
      {visible < total && (
        <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-cyan-300/80" />
      )}
    </>
  );
};

const EmptyState: React.FC = () => (
  <motion.div
    className="flex-1 flex items-center justify-center p-8"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6 }}
  >
    <div className="text-center max-w-md">
      <motion.div
        animate={{
          rotate: 360,
          scale: [1, 1.1, 1],
        }}
        transition={{
          rotate: { duration: 20, repeat: Infinity, ease: "linear" },
          scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
        }}
      >
        <Sparkles className="w-16 h-16 mx-auto mb-4 text-cyan-300" />
      </motion.div>
      <motion.h3
        className="text-2xl font-semibold text-white mb-2 bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        Ready to chat
      </motion.h3>
      <motion.p
        className="text-slate-300"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        Pick one of the questions below to see how AI Reporting answers from the report data.
      </motion.p>
    </div>
  </motion.div>
);

const TypingIndicator: React.FC = () => (
  <motion.div
    className="flex items-start space-x-3"
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.3 }}
    aria-label="Bot is typing"
  >
    <div className="w-8 h-8 rounded-full bg-cyan-500/20 backdrop-blur-md border border-cyan-300/40 flex items-center justify-center">
      <Bot className="w-4 h-4 text-cyan-200" />
    </div>
    <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-sm">
      <div className="flex space-x-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 bg-cyan-300 rounded-full"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              delay: i * 0.2,
            }}
          />
        ))}
      </div>
    </div>
  </motion.div>
);

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  roomId,
  sidebarExpanded,
  messages,
  onSendMessage,
  isBotTyping,
  onNewChat,
  onResetConversation,
  onTypingDone,
}) => {
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [copyNotification, setCopyNotification] = useState<string | null>(null);
  const [pdfTarget, setPdfTarget] = useState<PdfTarget | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const copyNotificationTimeout = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const isRevealing = messages.some((msg) => msg.animate);
  const isBusy = isBotTyping || isRevealing;

  const usedScenarioIds = useMemo(
    () =>
      new Set(
        messages
          .filter((msg) => msg.role === "user" && msg.scenarioId)
          .map((msg) => msg.scenarioId as string)
      ),
    [messages]
  );
  const availableScenarios = scenarios.filter((s) => !usedScenarioIds.has(s.id));

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "end" });
  }, []);

  const followTyping = useCallback(() => scrollToBottom(false), [scrollToBottom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isBotTyping, scrollToBottom]);

  useEffect(() => {
    return () => {
      if (copyNotificationTimeout.current) {
        clearTimeout(copyNotificationTimeout.current);
      }
    };
  }, []);

  const copyToClipboard = async (text: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(text.replace(/\*\*/g, ""));
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
      if (copyNotificationTimeout.current) {
        clearTimeout(copyNotificationTimeout.current);
      }
      setCopyNotification("Message copied to clipboard");
      copyNotificationTimeout.current = setTimeout(
        () => setCopyNotification(null),
        2500
      );
    } catch (error) {
      console.error("Failed to copy text:", error);
    }
  };

  const askScenario = async (question: string) => {
    if (isBusy) return;
    await onSendMessage(question);
  };

  const renderExtras = (message: Message) => (
    <>
      {message.chart && <BarChart chart={message.chart} />}

      {message.image && (
        <motion.div
          className="mt-3"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <img
            src={message.image}
            alt="Generated content"
            className="max-w-full h-auto rounded-lg border border-white/10 shadow-xl backdrop-blur-sm"
            style={{ maxHeight: "400px" }}
          />
        </motion.div>
      )}

      {(message.excel || message.document) && (
        <motion.div
          className="mt-3 p-3 bg-slate-900/60 backdrop-blur-md rounded-lg border border-white/10"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex items-center space-x-3">
            <FileText className={`w-5 h-5 ${message.excel ? "text-emerald-300" : "text-cyan-300"}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">
                {message.excel ? "Excel Document Attachment" : "Document Attachment"}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {message.attachmentLabel || "Click to download"}
              </p>
            </div>
            <motion.a
              href={message.excel || message.document}
              download
              className="p-2 bg-white/5 backdrop-blur-sm rounded-lg transition-all duration-200 hover:bg-white/10 border border-white/10 text-slate-100"
              title="Download"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Download className={`w-4 h-4 ${message.excel ? "text-emerald-300" : "text-cyan-300"}`} />
            </motion.a>
          </div>
        </motion.div>
      )}

      {(message.sources?.length || message.sourceNote) && (
        <motion.div
          className="mt-3 border-t border-white/10 pt-3 space-y-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {message.sources?.map((source) => (
            <div
              key={`${source.document}-${source.page}`}
              className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-cyan-300" />
                Source: {source.document}, p. {source.page}
              </span>
              <button
                onClick={() => setPdfTarget(source)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-300/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-100 hover:bg-cyan-500/20 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                View source
              </button>
            </div>
          ))}
          {message.sourceNote && (
            <p className="inline-flex items-start gap-1.5 text-xs text-slate-400">
              <ShieldAlert className="w-3.5 h-3.5 mt-0.5 text-amber-300 shrink-0" />
              {message.sourceNote}
            </p>
          )}
        </motion.div>
      )}
    </>
  );

  const renderMessageContent = (message: Message) => {
    const typing = message.role === "assistant" && message.animate;
    return (
      <div className="space-y-3">
        <div className="whitespace-pre-wrap leading-relaxed text-slate-100">
          {typing ? (
            <TypewriterText
              text={message.content}
              onProgress={followTyping}
              onDone={() => onTypingDone(message.id)}
            />
          ) : (
            renderSegments(parseBold(message.content))
          )}
        </div>
        {!typing && renderExtras(message)}
      </div>
    );
  };

  return (
    <>
      <AnimatePresence>
        {copyNotification && (
          <motion.div
            className="fixed top-4 inset-x-0 flex justify-center z-50 pointer-events-none"
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <motion.div
              className="pointer-events-auto px-4 py-3 rounded-2xl bg-slate-900/90 border border-white/10 shadow-lg backdrop-blur-lg flex items-center space-x-3"
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
            >
              <Check className="w-5 h-5 text-emerald-300" />
              <span className="text-sm font-medium text-white">
                {copyNotification}
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PdfViewerModal target={pdfTarget} onClose={() => setPdfTarget(null)} />

      <div
        className={`
      flex flex-col h-screen transition-all duration-300 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800
      ${sidebarExpanded ? "ml-80" : "ml-16"}
    `}
    >
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200/30 rounded-full blur-3xl animate-pulse"></div>
        <div
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200/25 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        ></div>
      </div>

      {/* Header */}
      <motion.div
        className="border-b border-white/10 backdrop-blur-lg bg-slate-900/80 p-4 relative z-10 shadow-sm"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <motion.div
              whileHover={{ rotate: 15, scale: 1.1 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <Bot className="w-6 h-6 text-cyan-300" />
            </motion.div>
            <span className="font-medium text-slate-100">
              {roomId ? "AI Assistant" : "New Conversation"}
            </span>
            <DemoBadge />
          </div>
          <AnimatePresence>
            {messages.length > 0 && (
              <motion.div
                className="flex items-center gap-2"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                <motion.button
                  onClick={onResetConversation}
                  disabled={isBusy}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 hover:border-amber-300/50 transition-all duration-200 text-slate-100 hover:bg-white/10 shadow-sm disabled:opacity-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset conversation
                </motion.button>
                <motion.button
                  onClick={onNewChat}
                  disabled={isBusy}
                  className="px-4 py-2 text-sm bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 hover:border-cyan-300/50 transition-all duration-200 text-slate-100 hover:bg-white/10 shadow-sm disabled:opacity-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  New chat
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Messages Area */}
      {messages.length === 0 && !isBotTyping ? (
        <EmptyState />
      ) : (
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-track-slate-900 scrollbar-thumb-slate-600">
          <div className="max-w-4xl mx-auto p-4 space-y-6">
            <AnimatePresence>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  className={`flex items-start space-x-3 group ${
                    message.role === "user"
                      ? "flex-row-reverse space-x-reverse"
                      : ""
                  }`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <motion.div
                    className={`
                      w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                      ${
                        message.role === "user"
                          ? "bg-gradient-to-r from-cyan-500 to-indigo-500 shadow-lg"
                          : "bg-slate-900/70 border border-white/10 shadow-sm"
                      }
                    `}
                    whileHover={{ scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 10 }}
                  >
                    {message.role === "user" ? (
                      <User className="w-4 h-4 text-white" />
                    ) : (
                      <Bot className="w-4 h-4 text-cyan-200" />
                    )}
                  </motion.div>

                  <div
                    className={`
                      max-w-3xl backdrop-blur-md rounded-2xl p-4 relative group/message
                      ${
                        message.role === "user"
                          ? "bg-gradient-to-r from-cyan-900/60 to-indigo-900/60 border border-cyan-300/30 shadow-md"
                          : "bg-slate-900/70 border border-white/10 shadow-sm text-slate-100"
                      }
                    `}
                  >
                    {renderMessageContent(message)}

                    <div className="flex items-center justify-between mt-3 text-xs text-slate-400">
                      <div>{new Date(message.created_at).toLocaleTimeString()}</div>
                      <div className="flex items-center space-x-2 opacity-0 group-hover/message:opacity-100 transition-opacity duration-200">
                        <motion.button
                          onClick={() => copyToClipboard(message.content, message.id)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-100 border border-white/10 shadow-sm"
                          title="Copy message"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {copiedMessageId === message.id ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <Copy className="w-4 h-4 text-white" />
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            <AnimatePresence>
              {isBotTyping && <TypingIndicator />}
            </AnimatePresence>

            <div ref={messagesEndRef} />
          </div>
        </div>
      )}

      {/* Input Area — demo: scripted questions instead of free text */}
      <motion.div
        className="border-t border-white/10 backdrop-blur-md bg-slate-900/70 p-4 relative z-10 shadow-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="max-w-4xl mx-auto space-y-3">
          <div data-tour="question-chips" className="flex flex-wrap items-center gap-2" aria-label="Demo question options">
            {availableScenarios.length > 0 ? (
              <>
                <span className="text-xs uppercase tracking-[0.15em] text-slate-400 mr-1">
                  {messages.length ? "Ask another:" : "Pick a question:"}
                </span>
                {availableScenarios.map((scenario) => (
                  <motion.button
                    key={scenario.id}
                    onClick={() => askScenario(scenario.question)}
                    disabled={isBusy}
                    title={scenario.question}
                    className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-500/10 px-3 py-1.5 text-sm text-cyan-50 hover:bg-cyan-500/20 hover:border-cyan-300/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    whileHover={{ scale: isBusy ? 1 : 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                    {scenario.label}
                  </motion.button>
                ))}
              </>
            ) : (
              <span className="text-sm text-slate-300">
                You have tried every demo scenario. Click{" "}
                <button
                  onClick={onResetConversation}
                  disabled={isBusy}
                  className="font-semibold text-cyan-300 hover:text-white underline-offset-2 hover:underline"
                >
                  Reset conversation
                </button>{" "}
                untuk mengulang.
              </span>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <textarea
              disabled
              aria-disabled="true"
              placeholder="Hi Jacksonciek, free typing is off in demo mode. Pick a question above"
              rows={1}
              className="w-full resize-none rounded-2xl border border-white/10 bg-slate-900/50 p-4 text-white placeholder-slate-500 cursor-not-allowed"
              style={{ minHeight: "56px", maxHeight: "200px" }}
            />
            <button
              type="button"
              disabled
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-6 py-3 text-slate-900 font-semibold opacity-40 cursor-not-allowed shadow-lg shadow-cyan-500/20"
            >
              <Send className="w-5 h-5" />
              <span>Send</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-400 text-center mt-3">{DEMO_NOTE}</p>
        <p className="text-[11px] text-slate-500 text-center mt-1">{COPYRIGHT}</p>
      </motion.div>
      </div>
    </>
  );
};

export default ChatInterface;
