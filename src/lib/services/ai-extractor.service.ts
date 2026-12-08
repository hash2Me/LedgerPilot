import OpenAI from "openai";
import {
  aiInvoiceExtractionSchema,
  AiInvoiceExtraction,
} from "@/lib/validations/invoice.schema";

export type ExtractionMethod = "vision" | "pdf-text" | "simulated";

export interface AiExtractionResult extends AiInvoiceExtraction {
  isSimulated: boolean;
  extractionMethod: ExtractionMethod;
}

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export class AiExtractorService {
  private static getClient(): OpenAI | null {
    const apiKey = process.env.OPENAI_API_KEY;
    if (
      !apiKey ||
      apiKey.includes("your-openai-api-key") ||
      apiKey === "sk-proj-your-openai-api-key"
    ) {
      return null;
    }
    return new OpenAI({ apiKey });
  }

  /**
   * Extracts readable ASCII/UTF-8 text literals from uncompressed PDF streams
   * so text-based PDF invoices can be parsed without passing application/pdf to image_url.
   */
  static extractTextFromPdfBuffer(buffer: Buffer): string {
    const raw = buffer.toString("latin1");
    const matches = raw.match(/\(([^()\\]{2,200})\)\s*Tj/g) || [];
    const lines = matches
      .map((m) => m.replace(/^\(/, "").replace(/\)\s*Tj$/, "").trim())
      .filter((s) => /[a-zA-Z0-9]/.test(s));

    return lines.join(" ").replace(/\s+/g, " ").trim().slice(0, 12000);
  }

  /**
   * Extract structured financial metadata from an invoice image or PDF document
   */
  static async extractFromInvoice(
    base64Data: string,
    mimeType: string,
    fileName?: string
  ): Promise<AiExtractionResult> {
    const client = this.getClient();

    if (!client) {
      console.warn(
        "⚠️ No active OPENAI_API_KEY found. Utilizing intelligent mock extraction."
      );
      return this.generateSimulatedExtraction(fileName);
    }

    const basePrompt = `You are an expert CPA and automated bookkeeping auditor.
Analyze the attached invoice/receipt carefully and extract all transaction data into the requested JSON schema:
{
  "vendorName": string,
  "invoiceNumber": string | null,
  "transactionDate": "YYYY-MM-DD",
  "currency": "USD",
  "subtotal": number,
  "taxAmount": number,
  "totalAmount": number,
  "category": string,
  "confidenceScore": number (0-100),
  "items": [{ "description": string, "quantity": number, "unitPrice": number, "amount": number }]
}
Ensure all amounts (subtotal, taxAmount, totalAmount) are accurate numbers.
Calculate confidenceScore between 0 and 100 based on text clarity and completeness.`;

    try {
      if (mimeType === "application/pdf") {
        const pdfText = this.extractTextFromPdfBuffer(
          Buffer.from(base64Data, "base64")
        );
        if (pdfText.length < 25) {
          console.warn(
            "PDF contains no extractable text stream (likely scanned). Falling back to simulated extraction."
          );
          return this.generateSimulatedExtraction(fileName);
        }

        const response = await client.chat.completions.create({
          model: process.env.OPENAI_MODEL || "gpt-4o",
          messages: [
            {
              role: "system",
              content:
                "You are an automated invoice extraction system. Output purely valid JSON conforming to the schema.",
            },
            {
              role: "user",
              content: `${basePrompt}\n\nExtracted PDF text (${fileName || "invoice.pdf"}):\n${pdfText}`,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.1,
        });

        const rawContent = response.choices[0]?.message?.content || "{}";
        const validated = aiInvoiceExtractionSchema.parse(JSON.parse(rawContent));
        return {
          ...validated,
          isSimulated: false,
          extractionMethod: "pdf-text",
        };
      }

      if (!IMAGE_MIME_TYPES.has(mimeType)) {
        return this.generateSimulatedExtraction(fileName);
      }

      const response = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o",
        messages: [
          {
            role: "system",
            content:
              "You are an automated invoice extraction system. Output purely valid JSON conforming to the schema.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: basePrompt },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64Data}`,
                  detail: "high",
                },
              },
            ],
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
      });

      const rawContent = response.choices[0]?.message?.content || "{}";
      const validated = aiInvoiceExtractionSchema.parse(JSON.parse(rawContent));

      return {
        ...validated,
        isSimulated: false,
        extractionMethod: "vision",
      };
    } catch (error) {
      console.error("OpenAI extraction error:", error);
      return this.generateSimulatedExtraction(fileName);
    }
  }

  /**
   * Intelligent fallback extraction for development and test workflows
   */
  private static generateSimulatedExtraction(
    fileName?: string
  ): AiExtractionResult {
    const today = new Date().toISOString().split("T")[0];
    const isCoffeeOrMeal =
      fileName?.toLowerCase().includes("coffee") ||
      fileName?.toLowerCase().includes("meal");
    const isTechOrCloud =
      fileName?.toLowerCase().includes("aws") ||
      fileName?.toLowerCase().includes("cloud");

    if (isCoffeeOrMeal) {
      return {
        vendorName: "Blue Bottle Coffee",
        invoiceNumber: `REC-${Math.floor(1000 + Math.random() * 9000)}`,
        transactionDate: today,
        currency: "USD",
        subtotal: 18.5,
        taxAmount: 1.62,
        totalAmount: 20.12,
        category: "Meals & Entertainment",
        confidenceScore: 94,
        items: [
          {
            description: "Hayes Valley Espresso (x2)",
            quantity: 2,
            unitPrice: 5.5,
            amount: 11.0,
          },
          {
            description: "Almond Croissant",
            quantity: 1,
            unitPrice: 7.5,
            amount: 7.5,
          },
        ],
        isSimulated: true,
        extractionMethod: "simulated",
      };
    }

    if (isTechOrCloud) {
      return {
        vendorName: "Amazon Web Services",
        invoiceNumber: `INV-AWS-${Math.floor(100000 + Math.random() * 900000)}`,
        transactionDate: today,
        currency: "USD",
        subtotal: 480.0,
        taxAmount: 43.2,
        totalAmount: 523.2,
        category: "Software & Cloud Services",
        confidenceScore: 98,
        items: [
          {
            description: "Amazon EC2 Compute Instances",
            quantity: 1,
            unitPrice: 320.0,
            amount: 320.0,
          },
          {
            description: "Amazon S3 Standard Storage",
            quantity: 1,
            unitPrice: 160.0,
            amount: 160.0,
          },
        ],
        isSimulated: true,
        extractionMethod: "simulated",
      };
    }

    const subtotal = 145.0;
    const tax = 12.33;
    return {
      vendorName: "OfficeMax Supplies",
      invoiceNumber: `INV-${Math.floor(10000 + Math.random() * 90000)}`,
      transactionDate: today,
      currency: "USD",
      subtotal,
      taxAmount: tax,
      totalAmount: subtotal + tax,
      category: "Office Supplies",
      confidenceScore: 92,
      items: [
        {
          description: "Ergonomic Desk Accessories",
          quantity: 1,
          unitPrice: 85.0,
          amount: 85.0,
        },
        {
          description: "Recycled Print Paper (Case)",
          quantity: 2,
          unitPrice: 30.0,
          amount: 60.0,
        },
      ],
      isSimulated: true,
      extractionMethod: "simulated",
    };
  }
}
