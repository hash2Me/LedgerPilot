"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  referencedForms?: string[];
  suggestedPrompts?: string[];
  mode?: "live-ai" | "knowledge-base";
}

const STARTER_TOPICS = [
  {
    title: "1099-NEC & Contractor W-9s",
    prompt: "When do I need to collect a W-9 and file Form 1099-NEC for contractors?",
  },
  {
    title: "S-Corp Election (Form 2553)",
    prompt: "What are the deadlines and salary rules for an S-Corp election?",
  },
  {
    title: "Section 179 Equipment Deductions",
    prompt: "How do Section 179 equipment deductions and business meals work?",
  },
  {
    title: "Quarterly Close Checklist",
    prompt: "What documents do I need to upload for quarterly bookkeeping close?",
  },
];

export default function TaxAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "intro",
      role: "assistant",
      content:
        "Welcome to the **LedgerPilot Tax & Compliance Assistant**. Select a client entity context on the left or ask any question regarding IRS deadlines, required documents, 1099 compliance, or expense deductions.",
      referencedForms: ["Form W-9", "Form 1099-NEC", "Form 1120-S"],
    },
  ]);
  const [input, setInput] = useState("");
  const [entity, setEntity] = useState<string>("S_CORP");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function askQuestion(question: string) {
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/tax-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          ...(entity ? { clientEntity: entity } : {}),
          history: nextHistory
            .filter((m) => m.id !== "intro")
            .slice(-8)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to fetch tax guidance");
      }

      const data = json.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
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
          content: err?.message || "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1518]">Tax FAQ &amp; Compliance Assistant</h1>
          <p className="mt-1 text-sm text-slate-500">
            Context-bounded CPA inquiry assistant for tax rules, deadlines, and client document preparation.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/documents"
            className="rounded-lg border border-[#DFDDD4] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#FAF9F6] transition-colors"
          >
            Go to Document Requests &rarr;
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Context & Common Topics */}
        <div className="lg:col-span-4 space-y-4">
          <Card title="Client Tax Context" description="Tailor guidance to entity classification">
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-600">
                Entity Classification
              </label>
              <select
                value={entity}
                onChange={(e) => setEntity(e.target.value)}
                className="w-full rounded-lg border border-[#DFDDD4] bg-white px-3 py-2 text-sm text-[#0B1518] focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              >
                <option value="">General US Business Tax</option>
                <option value="LLC">LLC (Limited Liability Company)</option>
                <option value="S_CORP">S-Corp (Form 1120-S)</option>
                <option value="C_CORP">C-Corp (Form 1120)</option>
                <option value="SOLE_PROP">Sole Proprietorship (Schedule C)</option>
                <option value="PARTNERSHIP">Partnership (Form 1065)</option>
              </select>
            </div>
          </Card>

          <Card title="Common Tax Questions">
            <div className="space-y-2">
              {STARTER_TOPICS.map((topic) => (
                <button
                  key={topic.title}
                  type="button"
                  onClick={() => askQuestion(topic.prompt)}
                  className="w-full rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] p-3 text-left transition-colors hover:border-emerald-500 hover:bg-emerald-50/50"
                >
                  <p className="text-xs font-semibold text-[#0B1518]">{topic.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                    {topic.prompt}
                  </p>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Chat Workspace */}
        <div className="lg:col-span-8">
          <div className="flex h-[620px] flex-col overflow-hidden rounded-xl border border-[#E4E2DC] bg-white shadow-sm">
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAF9F6] px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-sm font-semibold text-slate-800">
                  LedgerPilot Tax Guide
                </span>
              </div>
              {entity && <Badge variant="info">Context: {entity}</Badge>}
            </div>

            {/* Message Thread */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === "user"
                        ? "bg-emerald-700 text-white"
                        : "border border-[#E4E2DC] bg-[#FAF9F6] text-slate-800"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {msg.role === "assistant" &&
                    msg.referencedForms &&
                    msg.referencedForms.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-slate-400">
                          Forms:
                        </span>
                        {msg.referencedForms.map((formName) => (
                          <Badge key={formName} variant="info">
                            {formName}
                          </Badge>
                        ))}
                      </div>
                    )}

                  {msg.role === "assistant" &&
                    msg.suggestedPrompts &&
                    msg.suggestedPrompts.length > 0 &&
                    msg.id === messages[messages.length - 1]?.id && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {msg.suggestedPrompts.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => askQuestion(p)}
                            className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors"
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))}

              {isLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent" />
                  <span>Analyzing tax rules &amp; IRS guidance...</span>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askQuestion(input);
              }}
              className="flex items-center gap-3 border-t border-[#E4E2DC] bg-[#FAF9F6] p-4"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a tax, deduction, or document compliance question..."
                className="flex-1 rounded-lg border border-[#DFDDD4] bg-white px-4 py-2.5 text-sm text-[#0B1518] placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
              <Button type="submit" isLoading={isLoading} disabled={!input.trim()}>
                Ask Assistant
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
