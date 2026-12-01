"use client";

import { useState, useRef, useEffect } from "react";
import { Badge } from "@/components/ui/badge";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  referencedForms?: string[];
  suggestedPrompts?: string[];
  mode?: "live-ai" | "knowledge-base";
}

const QUICK_PROMPTS = [
  "What documents do I need for quarterly close?",
  "When are 1099-NEC and W-9 forms due?",
  "How does an S-Corp election (Form 2553) work?",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm **LedgerPilot Tax Guide**. Ask me about IRS deadlines, W-9 / 1099-NEC rules, entity compliance, deductions, or what documents to upload in your portal.",
  referencedForms: ["Form W-9", "Form 1099-NEC", "Form 1040-ES"],
  suggestedPrompts: QUICK_PROMPTS,
};

export function TaxAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [entity, setEntity] = useState<string>("");
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const history = nextMessages
        .filter((m) => m.id !== "welcome")
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/tax-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          ...(entity ? { clientEntity: entity } : {}),
          history,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to reach Tax Assistant");
      }

      const data = json.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.answer,
          referencedForms: data.referencedForms || [],
          suggestedPrompts: data.suggestedPrompts || [],
          mode: data.mode,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err?.message ||
            "Sorry, I couldn't process that question right now. Please try again.",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen && (
        <div className="mb-3 flex h-[520px] w-[360px] sm:w-[400px] flex-col overflow-hidden rounded-2xl border border-[#DFDDD4] bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-obsidian-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 10-9-9c0 1.488.36 2.89 1 4.127L3 21l4.873-1c1.236.64 2.639 1 4.127 1z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight text-[#FAF9F6]">
                  Tax &amp; Document Guide
                </p>
                <p className="text-[11px] text-emerald-300">
                  Context-bounded CPA assistant
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close Tax Guide"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Entity Context Selector */}
          <div className="flex items-center justify-between border-b border-[#EFECE5] bg-[#F7F6F2] px-3 py-2 text-xs">
            <span className="font-semibold text-slate-600">Entity Context:</span>
            <select
              value={entity}
              onChange={(e) => setEntity(e.target.value)}
              className="rounded-lg border border-[#DFDDD4] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1518] focus:border-emerald-600 focus:outline-none"
            >
              <option value="">General US Tax</option>
              <option value="LLC">LLC</option>
              <option value="S_CORP">S-Corp</option>
              <option value="C_CORP">C-Corp</option>
              <option value="SOLE_PROP">Sole Prop</option>
              <option value="PARTNERSHIP">Partnership</option>
            </select>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-emerald-700 text-white"
                      : "border border-[#E4E2DC] bg-[#FAF9F6] text-[#0B1518]"
                  }`}
                >
                  {m.content}
                </div>

                {m.role === "assistant" &&
                  m.referencedForms &&
                  m.referencedForms.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {m.referencedForms.map((f) => (
                        <Badge key={f} variant="info">
                          {f}
                        </Badge>
                      ))}
                    </div>
                  )}

                {m.role === "assistant" &&
                  m.suggestedPrompts &&
                  m.suggestedPrompts.length > 0 &&
                  m.id === messages[messages.length - 1]?.id && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.suggestedPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessage(prompt)}
                          className="rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 transition-colors text-left"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-slate-500">
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent" />
                <span>Checking tax rules &amp; checklist...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#E4E2DC] bg-[#FAF9F6] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about 1099s, deadlines, documents..."
              className="flex-1 rounded-xl border border-[#DFDDD4] bg-white px-3 py-2 text-xs text-[#0B1518] placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="ml-auto flex items-center gap-2 rounded-full bg-obsidian-900 px-4 py-3 text-sm font-semibold text-[#FAF9F6] shadow-xl shadow-black/20 ring-1 ring-emerald-500/40 transition-all hover:bg-obsidian-800 hover:scale-[1.02]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 10-9-9c0 1.488.36 2.89 1 4.127L3 21l4.873-1c1.236.64 2.639 1 4.127 1z" />
          </svg>
        </span>
        <span>{isOpen ? "Hide Tax Guide" : "Ask Tax Guide"}</span>
      </button>
    </div>
  );
}
