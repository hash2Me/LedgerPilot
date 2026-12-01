import { TaxAssistantRequest } from "@/lib/validations/tax-assistant.schema";

export interface TaxAssistantReply {
  answer: string;
  referencedForms: string[];
  suggestedPrompts: string[];
  mode: "live-ai" | "knowledge-base";
}

export class TaxAssistantService {
  /**
   * Answer a tax, compliance, or document preparation inquiry within strict CPA scope
   */
  static async answerQuestion(input: TaxAssistantRequest): Promise<TaxAssistantReply> {
    const entityContext = input.clientEntity
      ? `The client entity context is ${input.clientEntity}${
          input.clientName ? ` (${input.clientName})` : ""
        }.`
      : "No specific client entity type was selected; provide general US business & individual tax guidance where applicable.";

    const systemPrompt = `You are LedgerPilot Tax Guide, a context-bounded AI assistant inside a CPA client portal.
Your role is to help business owners and accounting staff understand US tax compliance, bookkeeping categories, required tax documents, and IRS deadlines.

Rules:
1. Stay strictly within accounting, bookkeeping, US tax preparation, IRS forms, and document requirements. If asked unrelated off-topic questions, politely redirect to tax/accounting topics.
2. ${entityContext}
3. Never fabricate IRS rules or guarantee tax savings. End substantive tax guidance with a brief reminder that final filing positions should be confirmed with the assigned CPA.
4. Output valid JSON matching:
{
  "answer": "Clear, structured markdown response with concise bullet points",
  "referencedForms": ["Form 1099-NEC", "Form W-9"],
  "suggestedPrompts": ["2-3 helpful follow-up questions"]
}`;

    const openaiApiKey = process.env.OPENAI_API_KEY;
    const groqApiKey = process.env.GROQ_API_KEY;

    const historyMessages = (input.history || []).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // 1. Try OpenAI when a real key is configured
    if (openaiApiKey && !openaiApiKey.includes("your-openai-api-key")) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openaiApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4o",
            messages: [
              { role: "system", content: systemPrompt },
              ...historyMessages,
              { role: "user", content: input.message },
            ],
            response_format: { type: "json_object" },
            temperature: 0.2,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const parsed = JSON.parse(data.choices[0]?.message?.content || "{}");
          if (parsed.answer) {
            return {
              answer: parsed.answer,
              referencedForms: Array.isArray(parsed.referencedForms) ? parsed.referencedForms : [],
              suggestedPrompts: Array.isArray(parsed.suggestedPrompts) ? parsed.suggestedPrompts : [],
              mode: "live-ai",
            };
          }
        }
      } catch (err) {
        console.warn("OpenAI tax assistant call failed, falling back:", err);
      }
    }

    // 2. Try Groq Llama 3.3 70B when configured
    if (groqApiKey && !groqApiKey.includes("your-groq-api-key")) {
      try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${groqApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
              { role: "system", content: systemPrompt },
              ...historyMessages,
              { role: "user", content: input.message },
            ],
            response_format: { type: "json_object" },
            temperature: 0.2,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const parsed = JSON.parse(data.choices[0]?.message?.content || "{}");
          if (parsed.answer) {
            return {
              answer: parsed.answer,
              referencedForms: Array.isArray(parsed.referencedForms) ? parsed.referencedForms : [],
              suggestedPrompts: Array.isArray(parsed.suggestedPrompts) ? parsed.suggestedPrompts : [],
              mode: "live-ai",
            };
          }
        }
      } catch (err) {
        console.warn("Groq tax assistant call failed, falling back:", err);
      }
    }

    // 3. Deterministic CPA Knowledge-Base Fallback
    return this.buildKnowledgeBaseReply(input.message, input.clientEntity);
  }

  private static buildKnowledgeBaseReply(
    query: string,
    entity?: string
  ): TaxAssistantReply {
    const q = query.toLowerCase();

    if (q.includes("1099") || q.includes("contractor") || q.includes("w-9") || q.includes("w9")) {
      return {
        mode: "knowledge-base",
        referencedForms: ["Form W-9", "Form 1099-NEC", "Form 1096"],
        suggestedPrompts: [
          "What is the deadline for filing 1099-NEC?",
          "Do I send a 1099 to an S-Corp or C-Corp vendor?",
          "Which payment methods are excluded (1099-K)?",
        ],
        answer:
          "**1099-NEC & Contractor Compliance Checklist:**\n\n" +
          "• **Collect Form W-9 First:** Always obtain a signed W-9 before paying an independent contractor or non-corporate vendor.\n" +
          "• **Filing Threshold:** Issue **Form 1099-NEC** to any US contractor (individual, sole prop, or LLC taxed as partnership/disregarded entity) paid **$600 or more** during the tax year via cash, check, or ACH.\n" +
          "• **Card/Third-Party Payments:** Payments made via credit card or PayPal Goods & Services are generally reported by the payment processor on Form 1099-K instead.\n" +
          "• **Deadline:** Both recipient copies and IRS filings for Form 1099-NEC are due **January 31**.\n\n" +
          "_Note: Confirm entity exceptions (such as payments to attorneys or medical providers) with your assigned CPA._",
      };
    }

    if (q.includes("s-corp") || q.includes("s corp") || q.includes("2553") || q.includes("entity") || entity === "S_CORP") {
      return {
        mode: "knowledge-base",
        referencedForms: ["Form 2553", "Form 1120-S", "Schedule K-1", "Form 941"],
        suggestedPrompts: [
          "What counts as reasonable compensation for an S-Corp owner?",
          "When is Form 1120-S due?",
          "What documents do I need for S-Corp year-end close?",
        ],
        answer:
          "**S-Corporation Key Compliance Rules:**\n\n" +
          "• **S-Corp Election (Form 2553):** Must generally be filed within **2 months and 15 days** after the start of the tax year (typically **March 15** for calendar-year businesses), though late-election relief may apply.\n" +
          "• **Reasonable Compensation:** Shareholder-employees actively working in the business must take a reasonable W-2 salary subject to payroll taxes (Form 941 / W-2) before taking tax-advantaged distributions.\n" +
          "• **Annual Return:** Form **1120-S** and **Schedule K-1** statements are due **March 15** (or September 15 with an extension via Form 7004).\n\n" +
          "_Upload your payroll summary and Articles of Incorporation in the Document Requests portal so your CPA can verify compliance._",
      };
    }

    if (q.includes("deadline") || q.includes("quarter") || q.includes("estimated") || q.includes("when")) {
      return {
        mode: "knowledge-base",
        referencedForms: ["Form 1040-ES", "Form 1120-S", "Form 1065", "Form 1120"],
        suggestedPrompts: [
          "How do I calculate quarterly estimated tax safe harbor?",
          "What happens if we file an extension with Form 7004?",
          "Which documents are needed before tax deadline?",
        ],
        answer:
          "**Key Federal Tax & Estimated Payment Deadlines (Calendar-Year):**\n\n" +
          "• **Jan 31:** W-2s to employees & Form 1099-NEC to contractors/IRS.\n" +
          "• **Mar 15:** Partnerships (**Form 1065**) & S-Corps (**Form 1120-S**) returns or extensions.\n" +
          "• **Apr 15:** Individuals (**Form 1040**), C-Corps (**Form 1120**), and Q1 estimated tax payment.\n" +
          "• **Quarterly Estimates:** **Apr 15** (Q1), **Jun 15** (Q2), **Sep 15** (Q3), and **Jan 15** of the following year (Q4).\n\n" +
          "_Note: State filing deadlines may vary—verify state-specific schedules with your CPA._",
      };
    }

    if (q.includes("deduct") || q.includes("expense") || q.includes("179") || q.includes("meal") || q.includes("receipt") || q.includes("r&d")) {
      return {
        mode: "knowledge-base",
        referencedForms: ["Form 4562 (Section 179)", "Schedule C", "Form 6765 (R&D)"],
        suggestedPrompts: [
          "Are business meals 50% or 100% deductible?",
          "What qualifies for Section 179 equipment deduction?",
          "How should I upload receipts for review?",
        ],
        answer:
          "**Common Business Deduction & Substantiation Guidelines:**\n\n" +
          "• **Ordinary & Necessary Rule:** Expenses must be common and helpful for your trade or business, with itemized receipts retained.\n" +
          "• **Equipment & Software (Section 179):** Qualifying capital equipment placed in service during the year may be eligible for immediate expensing on **Form 4562**.\n" +
          "• **Business Meals:** Typically **50% deductible** when directly associated with active business discussion and documented with vendor, date, attendees, and business purpose.\n" +
          "• **R&D Tax Credit (Section 41):** Technical software/product development wages and cloud costs may qualify if backed by sprint/time-tracking logs (**Form 6765**).\n\n" +
          "_Drop any receipts or invoices into the Invoices page—our AI staging queue will categorize them for your CPA's approval._",
      };
    }

    if (q.includes("document") || q.includes("upload") || q.includes("statement") || q.includes("need") || q.includes("checklist")) {
      return {
        mode: "knowledge-base",
        referencedForms: ["Bank Statements", "Payroll Journals", "Form W-9 / 1099", "Prior Year Return"],
        suggestedPrompts: [
          "Where do I upload requested bank statements?",
          "What file formats does LedgerPilot accept?",
          "How do I know when my CPA verifies a document?",
        ],
        answer:
          `**Standard Monthly & Tax-Prep Document Checklist${entity ? ` (${entity})` : ""}:**\n\n` +
          "• **Banking & Cards:** Monthly PDF statements for all business checking, savings, and credit card accounts.\n" +
          "• **Payroll:** Quarterly **Form 941** filings, annual **W-2 / W-3** summaries, and payroll register exports (Gusto/ADP).\n" +
          "• **Vendors & Contractors:** Signed **Form W-9** for every contractor paid $600+.\n" +
          "• **Receipts & Invoices:** Upload individual bills in **Invoices & Receipts** or fulfill specific CPA requests in **Document Requests** (PDF, PNG, JPG up to 25 MB).\n\n" +
          "_Once submitted, your CPA reviews and marks each item as **VERIFIED**._",
      };
    }

    return {
      mode: "knowledge-base",
      referencedForms: ["Form W-9", "Form 1099-NEC", "Form 1040-ES"],
      suggestedPrompts: [
        "What documents do I need to upload for quarterly close?",
        "When are 1099-NEC forms and W-9s due?",
        "How do S-Corp elections and Form 2553 work?",
      ],
      answer:
        `I can help with US business tax preparation, bookkeeping categories, IRS filing deadlines, and LedgerPilot document checklists${
          entity ? ` tailored for your **${entity}** entity` : ""
        }.\n\n` +
        "Try asking about:\n" +
        "• **Contractor 1099-NEC / W-9 rules** and deadlines\n" +
        "• **Entity compliance** (LLC, S-Corp Form 2553, C-Corp)\n" +
        "• **Expense deductions** (Section 179 equipment, business meals, R&D credits)\n" +
        "• **Quarterly estimated taxes** & required closing documents\n\n" +
        "_Note: Guidance here is informational; confirm final tax positions with your assigned CPA._",
    };
  }
}
