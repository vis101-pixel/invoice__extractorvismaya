export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unavailable' | 'manual';

export type RawConfidenceLevel = 'high' | 'medium' | 'low' | null;

export interface InvoiceLineItem {
  description: string | null;
  quantity: number | null;
  unitPrice: number | null;
  lineTotal: number | null;
}

export interface InvoiceConfidence {
  vendor: ConfidenceLevel;
  invoiceNumber: ConfidenceLevel;
  date: ConfidenceLevel;
  lineItems: ConfidenceLevel;
  tax: ConfidenceLevel;
  total: ConfidenceLevel;
}

export interface InvoiceData {
  vendorName: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  currency: string | null;
  lineItems: InvoiceLineItem[];
  subtotal: number | null;
  tax: number | null;
  grandTotal: number | null;
}

export interface ValidationIssue {
  id: string;
  source: 'schema' | 'rule';
  code:
    | 'schema_type'
    | 'invalid_date'
    | 'missing_vendor'
    | 'missing_invoice_number'
    | 'missing_invoice_date'
    | 'missing_line_items'
    | 'incomplete_line_item'
    | 'invalid_amount'
    | 'missing_amount'
    | 'line_total_mismatch'
    | 'subtotal_mismatch'
    | 'grand_total_mismatch'
    | 'due_before_invoice';
  field: string;
  severity: 'error' | 'warning';
  message: string;
  expected?: number | string | null;
  extracted?: number | string | null;
  difference?: number | null;
}

export interface LineItemCheck {
  index: number;
  expectedLineTotal: number | null;
  extractedLineTotal: number | null;
  matches: boolean | null;
  difference: number | null;
  message: string | null;
}

export interface TotalsComparison {
  lineItemsSum: number | null;
  extractedSubtotal: number | null;
  subtotalMatches: boolean | null;
  subtotalDifference: number | null;
  expectedGrandTotal: number | null;
  extractedGrandTotal: number | null;
  grandTotalMatches: boolean | null;
  grandTotalDifference: number | null;
}

export type ValidationStatus = 'valid' | 'mismatch' | 'review';

export interface ValidationReport {
  schemaValid: boolean;
  schemaErrors: ValidationIssue[];
  ruleErrors: ValidationIssue[];
  allIssues: ValidationIssue[];
  hasMismatch: boolean;
  hasMissingFields: boolean;
  requiresHumanReview: boolean;
  status: ValidationStatus;
  totalsComparison: TotalsComparison;
  lineChecks: LineItemCheck[];
}

export type SampleLayout = 'modern' | 'classic' | 'receipt' | 'minimal' | 'ledger';

export interface SampleInvoice {
  id: string;
  fileName: string;
  label: string;
  vendorDisplay: string;
  industry: string;
  currency: string;
  layout: SampleLayout;
  category: 'valid' | 'faulty';
  expectedNote: string;
  rawText: string;
  preview: {
    headerTitle: string | null;
    headerAddress: string;
    headerMeta: string;
    billTo: string;
    invoiceNumber: string | null;
    invoiceDate: string | null;
    dueDate: string | null;
    items: Array<{
      description: string;
      qty: string;
      unitPrice: string;
      total: string;
    }>;
    subtotal: string;
    taxLabel: string;
    tax: string;
    grandTotal: string;
    footerNote: string;
  };
}

export type SourceKind = 'image' | 'pdf' | 'text' | 'sample';

export interface InvoiceSource {
  kind: SourceKind;
  fileName: string;
  mimeType: string;
  fileSize?: number;
  previewUrl?: string;
  rawText?: string;
  sampleId?: string;
}

export interface ProcessedInvoiceRecord {
  id: string;
  processedAt: string;
  source: InvoiceSource;
  data: InvoiceData;
  confidence: InvoiceConfidence;
  validation: ValidationReport;
  editedByUser: boolean;
  modelUsed: string;
}

export interface ExtractApiResponse {
  data: InvoiceData;
  confidence: InvoiceConfidence;
  validation: ValidationReport;
  modelUsed: string;
  rawSchemaValid: boolean;
}
