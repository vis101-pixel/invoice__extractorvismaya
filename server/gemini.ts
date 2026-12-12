import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { GenerateContentResponse, Part } from '@google/genai';

export const EXTRACTION_MODEL = 'gemini-4-hydrogen';

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add your API key in Settings > Secrets or your .env file.'
    );
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }

  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }

  return cachedClient;
}

const SYSTEM_INSTRUCTION = `You are a precise invoice and receipt data extraction engine.
Your job is to transcribe fields from the provided PDF, image, or plain-text invoice into the fixed JSON schema.

Strict rules:
1. Extract ONLY values explicitly present in the document. NEVER invent, guess, or fabricate missing values.
2. Missing scalar fields MUST be null. If there are no line items, return an empty array [].
3. NEVER fix arithmetic mistakes, NEVER recalculate line totals, and NEVER adjust subtotal, tax, or grand total. Copy the exact printed numbers verbatim so an independent validation system can detect mismatches.
4. For invoiceDate and dueDate:
   - Convert valid, unambiguous dates (e.g. "November 5, 2026", "14.11.2026", "11/08/2026") to ISO format YYYY-MM-DD.
   - If the document prints an impossible or malformed calendar date (for example "2026-02-30" or "13/45/2026"), preserve that exact string verbatim without correcting it.
   - If absent, return null.
5. For currency: return the 3-letter ISO 4217 code (e.g., USD, EUR, GBP, CAD, AUD, INR, JPY) when clearly indicated by a symbol or code; otherwise return null.
6. Return numeric amounts as plain JSON numbers without currency symbols or thousands commas.
7. If the vendor name header is torn off, redacted, explicitly marked missing, or absent, return vendorName as null. Do NOT substitute the customer/Bill To name or street address as the vendor name.
8. If there is no invoice or receipt number, return invoiceNumber as null. Do NOT substitute a PO number, work order, or tax ID unless it is explicitly labeled as the invoice/receipt number.
9. For confidence (vendor, invoiceNumber, date, lineItems, tax, total):
   - Provide "high", "medium", or "low" ONLY when clarity can be genuinely judged from the source labels and legibility.
   - Return null whenever a field is missing or confidence cannot be reliably determined.`;

const confidenceLevelSchema = {
  type: Type.STRING,
  enum: ['high', 'medium', 'low'],
  nullable: true,
};

const invoiceResponseSchema = {
  type: Type.OBJECT,
  properties: {
    vendorName: {
      type: Type.STRING,
      nullable: true,
      description: 'Legal or trade name of the seller/issuer. Null if missing or unreadable.',
    },
    invoiceNumber: {
      type: Type.STRING,
      nullable: true,
      description: 'Invoice or receipt identifier exactly as printed. Null if missing.',
    },
    invoiceDate: {
      type: Type.STRING,
      nullable: true,
      description: 'Invoice issue date as YYYY-MM-DD, or verbatim text if invalid/malformed. Null if missing.',
    },
    dueDate: {
      type: Type.STRING,
      nullable: true,
      description: 'Payment due date as YYYY-MM-DD, or verbatim text if invalid/malformed. Null if absent.',
    },
    currency: {
      type: Type.STRING,
      nullable: true,
      description: '3-letter ISO 4217 currency code (e.g. USD, EUR, GBP, CAD). Null if unknown.',
    },
    lineItems: {
      type: Type.ARRAY,
      description: 'List of billed line items in order. Empty array if none found.',
      items: {
        type: Type.OBJECT,
        properties: {
          description: {
            type: Type.STRING,
            nullable: true,
            description: 'Line item description as printed.',
          },
          quantity: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Numeric quantity billed. Null if not shown.',
          },
          unitPrice: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Numeric price per unit. Null if not shown.',
          },
          lineTotal: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Exact printed total for this line item (do not recalculate).',
          },
        },
        required: ['description', 'quantity', 'unitPrice', 'lineTotal'],
      },
    },
    subtotal: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Exact printed subtotal before tax (do not recalculate). Null if missing.',
    },
    tax: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Exact printed total tax / VAT / GST / HST amount. Null if missing.',
    },
    grandTotal: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Exact printed grand total / amount due (do not recalculate). Null if missing.',
    },
    confidence: {
      type: Type.OBJECT,
      nullable: true,
      description: 'Qualitative extraction confidence per field, or null when missing or uncertain.',
      properties: {
        vendor: confidenceLevelSchema,
        invoiceNumber: confidenceLevelSchema,
        date: confidenceLevelSchema,
        lineItems: confidenceLevelSchema,
        tax: confidenceLevelSchema,
        total: confidenceLevelSchema,
      },
      required: ['vendor', 'invoiceNumber', 'date', 'lineItems', 'tax', 'total'],
    },
  },
  required: [
    'vendorName',
    'invoiceNumber',
    'invoiceDate',
    'dueDate',
    'currency',
    'lineItems',
    'subtotal',
    'tax',
    'grandTotal',
    'confidence',
  ],
};

function isTransientError(error: unknown): boolean {
  const status =
    (error as { status?: number; statusCode?: number })?.status ??
    (error as { status?: number; statusCode?: number })?.statusCode;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    message.includes('unavailable') ||
    message.includes('timeout') ||
    message.includes('econnreset') ||
    message.includes('fetch failed')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ExtractionInput {
  fileBuffer?: Buffer;
  mimeType?: string;
  text?: string;
}

export async function extractInvoiceJsonText(input: ExtractionInput): Promise<string> {
  const ai = getGeminiClient();
  const parts: Part[] = [];

  if (input.fileBuffer && input.mimeType) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType,
        data: input.fileBuffer.toString('base64'),
      },
    });
    parts.push({
      text: 'Extract all invoice or receipt fields from the attached document verbatim into the requested JSON schema. Do not correct math errors or invent missing values.',
    });
  } else if (input.text) {
    parts.push({
      text: `Extract all invoice or receipt fields from the following document text verbatim into the requested JSON schema. Do not correct math errors or invent missing values.\n\n--- BEGIN DOCUMENT ---\n${input.text}\n--- END DOCUMENT ---`,
    });
  } else {
    const err = new Error('Provide either an invoice file (PDF, JPG, JPEG, PNG) or invoice text.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: EXTRACTION_MODEL,
        contents: { parts },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: invoiceResponseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const text = response.text?.trim();
      if (!text) {
        const emptyErr = new Error('The AI model returned an empty response. Please try again.');
        (emptyErr as Error & { statusCode?: number }).statusCode = 502;
        throw emptyErr;
      }

      return text;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts && isTransientError(error)) {
        await sleep(750 * attempt);
        continue;
      }
      break;
    }
  }

  throw lastError;
}
