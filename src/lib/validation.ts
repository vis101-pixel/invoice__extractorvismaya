import { z } from 'zod';
import type {
  ConfidenceLevel,
  InvoiceConfidence,
  InvoiceData,
  InvoiceLineItem,
  LineItemCheck,
  TotalsComparison,
  ValidationIssue,
  ValidationReport,
  ValidationStatus,
} from '../types/invoice.ts';

export const ROUNDING_TOLERANCE = 0.02;

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isValidIsoDate(value: string): boolean {
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const isoDateStringSchema = z
  .string()
  .refine((val) => val.trim() === '' || isValidIsoDate(val), {
    message: 'Must be a valid calendar date in YYYY-MM-DD format.',
  });

const finiteNullableNumberSchema = z
  .number({
    error: 'Must be a numeric value or null.',
  })
  .finite('Must be a finite numeric amount.')
  .nullable();

export const invoiceLineItemSchema = z.object({
  description: z.string().nullable(),
  quantity: finiteNullableNumberSchema,
  unitPrice: finiteNullableNumberSchema,
  lineTotal: finiteNullableNumberSchema,
});

export const invoiceDataSchema = z.object({
  vendorName: z.string().nullable(),
  invoiceNumber: z.string().nullable(),
  invoiceDate: isoDateStringSchema.nullable(),
  dueDate: isoDateStringSchema.nullable(),
  currency: z.string().nullable(),
  lineItems: z.array(invoiceLineItemSchema),
  subtotal: finiteNullableNumberSchema,
  tax: finiteNullableNumberSchema,
  grandTotal: finiteNullableNumberSchema,
});

export const rawConfidenceSchema = z
  .object({
    vendor: z.enum(['high', 'medium', 'low']).nullable().optional(),
    invoiceNumber: z.enum(['high', 'medium', 'low']).nullable().optional(),
    date: z.enum(['high', 'medium', 'low']).nullable().optional(),
    lineItems: z.enum(['high', 'medium', 'low']).nullable().optional(),
    tax: z.enum(['high', 'medium', 'low']).nullable().optional(),
    total: z.enum(['high', 'medium', 'low']).nullable().optional(),
  })
  .nullable()
  .optional();

function toNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[,\s]/g, '');
    if (cleaned === '') return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function normalizeRawInvoiceData(raw: unknown): InvoiceData {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawItems = Array.isArray(obj.lineItems) ? obj.lineItems : [];

  const lineItems: InvoiceLineItem[] = rawItems.map((entry) => {
    const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};
    return {
      description: toNullableString(item.description),
      quantity: toNullableNumber(item.quantity),
      unitPrice: toNullableNumber(item.unitPrice),
      lineTotal: toNullableNumber(item.lineTotal),
    };
  });

  const rawCurrency = toNullableString(obj.currency);

  return {
    vendorName: toNullableString(obj.vendorName),
    invoiceNumber: toNullableString(obj.invoiceNumber),
    invoiceDate: toNullableString(obj.invoiceDate),
    dueDate: toNullableString(obj.dueDate),
    currency: rawCurrency ? rawCurrency.toUpperCase() : null,
    lineItems,
    subtotal: toNullableNumber(obj.subtotal),
    tax: toNullableNumber(obj.tax),
    grandTotal: toNullableNumber(obj.grandTotal),
  };
}

function mapConfidence(value: unknown, hasValue: boolean): ConfidenceLevel {
  if (!hasValue) return 'unavailable';
  if (value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'unavailable';
}

export function normalizeConfidence(raw: unknown, data: InvoiceData): InvoiceConfidence {
  const parsed = rawConfidenceSchema.safeParse(raw);
  const c = parsed.success && parsed.data ? parsed.data : {};
  return {
    vendor: mapConfidence(c.vendor, Boolean(data.vendorName)),
    invoiceNumber: mapConfidence(c.invoiceNumber, Boolean(data.invoiceNumber)),
    date: mapConfidence(c.date, Boolean(data.invoiceDate)),
    lineItems: mapConfidence(c.lineItems, data.lineItems.length > 0),
    tax: mapConfidence(c.tax, data.tax !== null),
    total: mapConfidence(c.total, data.grandTotal !== null),
  };
}

export function formatMoney(amount: number | null, currency: string | null): string {
  if (amount === null || !Number.isFinite(amount)) return '—';
  const code = currency && /^[A-Z]{3}$/.test(currency.trim().toUpperCase())
    ? currency.trim().toUpperCase()
    : null;
  if (code) {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${code} ${amount.toFixed(2)}`;
    }
  }
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function validateSchemaWithZod(candidate: unknown): ValidationIssue[] {
  const result = invoiceDataSchema.safeParse(candidate);
  if (result.success) return [];

  return result.error.issues.map((issue, idx) => {
    const fieldPath = issue.path.length > 0 ? issue.path.join('.') : 'root';
    const isDateField = fieldPath === 'invoiceDate' || fieldPath === 'dueDate';
    let extractedValue: string | null = null;
    if (candidate && typeof candidate === 'object' && fieldPath in candidate) {
      const val = (candidate as Record<string, unknown>)[fieldPath];
      extractedValue = val === null || val === undefined ? null : String(val);
    }
    return {
      id: `schema-${idx}-${fieldPath}`,
      source: 'schema',
      code: isDateField ? 'invalid_date' : 'schema_type',
      field: fieldPath,
      severity: 'error',
      message: isDateField
        ? `${fieldPath === 'invoiceDate' ? 'Invoice date' : 'Due date'} "${extractedValue ?? ''}" is not a valid calendar date (expected YYYY-MM-DD).`
        : `Schema validation failed for "${fieldPath}": ${issue.message}`,
      expected: isDateField ? 'YYYY-MM-DD' : undefined,
      extracted: extractedValue,
    };
  });
}

function runRuleBasedValidation(data: InvoiceData): {
  ruleErrors: ValidationIssue[];
  lineChecks: LineItemCheck[];
  totalsComparison: TotalsComparison;
} {
  const ruleErrors: ValidationIssue[] = [];
  const lineChecks: LineItemCheck[] = [];
  const curr = data.currency;

  // 1. Required metadata fields
  if (!data.vendorName || data.vendorName.trim().length === 0) {
    ruleErrors.push({
      id: 'rule-missing-vendor',
      source: 'rule',
      code: 'missing_vendor',
      field: 'vendorName',
      severity: 'error',
      message: 'Missing vendor name. Confirm supplier name from the original document.',
    });
  }

  if (!data.invoiceNumber || data.invoiceNumber.trim().length === 0) {
    ruleErrors.push({
      id: 'rule-missing-invoice-number',
      source: 'rule',
      code: 'missing_invoice_number',
      field: 'invoiceNumber',
      severity: 'error',
      message: 'Missing invoice or receipt number.',
    });
  }

  if (!data.invoiceDate || data.invoiceDate.trim().length === 0) {
    ruleErrors.push({
      id: 'rule-missing-invoice-date',
      source: 'rule',
      code: 'missing_invoice_date',
      field: 'invoiceDate',
      severity: 'error',
      message: 'Missing invoice date.',
    });
  }

  // Chronological check when both dates are valid ISO dates
  if (
    data.invoiceDate &&
    data.dueDate &&
    isValidIsoDate(data.invoiceDate) &&
    isValidIsoDate(data.dueDate) &&
    data.dueDate < data.invoiceDate
  ) {
    ruleErrors.push({
      id: 'rule-due-before-invoice',
      source: 'rule',
      code: 'due_before_invoice',
      field: 'dueDate',
      severity: 'warning',
      message: `Due date (${data.dueDate}) is earlier than invoice date (${data.invoiceDate}).`,
      expected: `>= ${data.invoiceDate}`,
      extracted: data.dueDate,
    });
  }

  // 2. Line item structure & quantity * unitPrice === lineTotal
  let sumLineTotals = 0;
  let countedLineTotals = 0;

  if (data.lineItems.length === 0) {
    ruleErrors.push({
      id: 'rule-missing-line-items',
      source: 'rule',
      code: 'missing_line_items',
      field: 'lineItems',
      severity: 'warning',
      message: 'No line items were found on this document.',
    });
  } else {
    data.lineItems.forEach((item, index) => {
      const rowNum = index + 1;
      const missingParts: string[] = [];
      if (!item.description || item.description.trim() === '') missingParts.push('description');
      if (item.quantity === null) missingParts.push('quantity');
      if (item.unitPrice === null) missingParts.push('unit price');
      if (item.lineTotal === null) missingParts.push('line total');

      if (missingParts.length > 0) {
        ruleErrors.push({
          id: `rule-line-${rowNum}-incomplete`,
          source: 'rule',
          code: 'incomplete_line_item',
          field: `lineItems.${index}`,
          severity: 'warning',
          message: `Line item #${rowNum} is missing ${missingParts.join(', ')}.`,
        });
      }

      if (item.quantity !== null && item.quantity < 0) {
        ruleErrors.push({
          id: `rule-line-${rowNum}-neg-qty`,
          source: 'rule',
          code: 'invalid_amount',
          field: `lineItems.${index}.quantity`,
          severity: 'error',
          message: `Line item #${rowNum} has a negative quantity (${item.quantity}).`,
          extracted: item.quantity,
        });
      }

      if (item.lineTotal !== null && Number.isFinite(item.lineTotal)) {
        sumLineTotals = round2(sumLineTotals + item.lineTotal);
        countedLineTotals += 1;
      }

      if (item.quantity !== null && item.unitPrice !== null) {
        const expected = round2(item.quantity * item.unitPrice);
        if (item.lineTotal !== null) {
          const diff = round2(item.lineTotal - expected);
          const matches = Math.abs(diff) <= ROUNDING_TOLERANCE;
          const message = matches
            ? null
            : `Line #${rowNum} (${item.description || 'Unnamed item'}): ${item.quantity} × ${formatMoney(item.unitPrice, curr)} equals ${formatMoney(expected, curr)}, but extracted line total is ${formatMoney(item.lineTotal, curr)} (difference ${diff > 0 ? '+' : ''}${formatMoney(diff, curr)}).`;

          lineChecks.push({
            index,
            expectedLineTotal: expected,
            extractedLineTotal: item.lineTotal,
            matches,
            difference: diff,
            message,
          });

          if (!matches && message) {
            ruleErrors.push({
              id: `rule-line-${rowNum}-mismatch`,
              source: 'rule',
              code: 'line_total_mismatch',
              field: `lineItems.${index}.lineTotal`,
              severity: 'error',
              message,
              expected,
              extracted: item.lineTotal,
              difference: diff,
            });
          }
        } else {
          lineChecks.push({
            index,
            expectedLineTotal: expected,
            extractedLineTotal: null,
            matches: null,
            difference: null,
            message: null,
          });
        }
      } else {
        lineChecks.push({
          index,
          expectedLineTotal: null,
          extractedLineTotal: item.lineTotal,
          matches: null,
          difference: null,
          message: null,
        });
      }
    });
  }

  // 3. Monetary presence & negative checks
  if (data.subtotal === null) {
    ruleErrors.push({
      id: 'rule-missing-subtotal',
      source: 'rule',
      code: 'missing_amount',
      field: 'subtotal',
      severity: 'error',
      message: 'Missing subtotal amount.',
    });
  } else if (data.subtotal < 0) {
    ruleErrors.push({
      id: 'rule-negative-subtotal',
      source: 'rule',
      code: 'invalid_amount',
      field: 'subtotal',
      severity: 'error',
      message: `Subtotal is negative (${formatMoney(data.subtotal, curr)}). Verify if this is a credit memo.`,
      extracted: data.subtotal,
    });
  }

  if (data.tax !== null && data.tax < 0) {
    ruleErrors.push({
      id: 'rule-negative-tax',
      source: 'rule',
      code: 'invalid_amount',
      field: 'tax',
      severity: 'error',
      message: `Tax amount is negative (${formatMoney(data.tax, curr)}).`,
      extracted: data.tax,
    });
  }

  if (data.grandTotal === null) {
    ruleErrors.push({
      id: 'rule-missing-grand-total',
      source: 'rule',
      code: 'missing_amount',
      field: 'grandTotal',
      severity: 'error',
      message: 'Missing grand total amount.',
    });
  } else if (data.grandTotal < 0) {
    ruleErrors.push({
      id: 'rule-negative-grand-total',
      source: 'rule',
      code: 'invalid_amount',
      field: 'grandTotal',
      severity: 'error',
      message: `Grand total is negative (${formatMoney(data.grandTotal, curr)}). Verify if this is a credit memo.`,
      extracted: data.grandTotal,
    });
  }

  // 4. Sum of line items === subtotal (allowing rounding tolerance)
  const lineItemsSum = countedLineTotals > 0 ? sumLineTotals : null;
  let subtotalMatches: boolean | null = null;
  let subtotalDifference: number | null = null;

  if (lineItemsSum !== null && data.subtotal !== null) {
    subtotalDifference = round2(data.subtotal - lineItemsSum);
    subtotalMatches = Math.abs(subtotalDifference) <= ROUNDING_TOLERANCE;
    if (!subtotalMatches) {
      ruleErrors.push({
        id: 'rule-subtotal-mismatch',
        source: 'rule',
        code: 'subtotal_mismatch',
        field: 'subtotal',
        severity: 'error',
        message: `Sum of line items is ${formatMoney(lineItemsSum, curr)}, but extracted subtotal is ${formatMoney(data.subtotal, curr)} (difference ${subtotalDifference > 0 ? '+' : ''}${formatMoney(subtotalDifference, curr)}).`,
        expected: lineItemsSum,
        extracted: data.subtotal,
        difference: subtotalDifference,
      });
    }
  }

  // 5. Subtotal + tax === grandTotal (allowing rounding tolerance)
  let expectedGrandTotal: number | null = null;
  let grandTotalMatches: boolean | null = null;
  let grandTotalDifference: number | null = null;

  if (data.subtotal !== null) {
    const effectiveTax = data.tax ?? 0;
    expectedGrandTotal = round2(data.subtotal + effectiveTax);
    if (data.grandTotal !== null) {
      grandTotalDifference = round2(data.grandTotal - expectedGrandTotal);
      grandTotalMatches = Math.abs(grandTotalDifference) <= ROUNDING_TOLERANCE;
      if (!grandTotalMatches) {
        ruleErrors.push({
          id: 'rule-grand-total-mismatch',
          source: 'rule',
          code: 'grand_total_mismatch',
          field: 'grandTotal',
          severity: 'error',
          message: `Subtotal (${formatMoney(data.subtotal, curr)}) + Tax (${formatMoney(effectiveTax, curr)}) equals ${formatMoney(expectedGrandTotal, curr)}, but extracted grand total is ${formatMoney(data.grandTotal, curr)} (difference ${grandTotalDifference > 0 ? '+' : ''}${formatMoney(grandTotalDifference, curr)}).`,
          expected: expectedGrandTotal,
          extracted: data.grandTotal,
          difference: grandTotalDifference,
        });
      }
    }
  }

  return {
    ruleErrors,
    lineChecks,
    totalsComparison: {
      lineItemsSum,
      extractedSubtotal: data.subtotal,
      subtotalMatches,
      subtotalDifference,
      expectedGrandTotal,
      extractedGrandTotal: data.grandTotal,
      grandTotalMatches,
      grandTotalDifference,
    },
  };
}

export function validateInvoice(data: InvoiceData, rawForSchema?: unknown): ValidationReport {
  const schemaErrors = validateSchemaWithZod(rawForSchema !== undefined ? rawForSchema : data);
  const { ruleErrors, lineChecks, totalsComparison } = runRuleBasedValidation(data);
  const allIssues = [...schemaErrors, ...ruleErrors];

  const hasMismatch = ruleErrors.some(
    (issue) =>
      issue.code === 'line_total_mismatch' ||
      issue.code === 'subtotal_mismatch' ||
      issue.code === 'grand_total_mismatch'
  );

  const hasMissingFields = ruleErrors.some(
    (issue) =>
      issue.code === 'missing_vendor' ||
      issue.code === 'missing_invoice_number' ||
      issue.code === 'missing_invoice_date' ||
      issue.code === 'missing_amount' ||
      issue.code === 'missing_line_items'
  );

  const schemaValid = schemaErrors.length === 0;
  const requiresHumanReview = !schemaValid || allIssues.length > 0;

  let status: ValidationStatus = 'valid';
  if (hasMismatch) {
    status = 'mismatch';
  } else if (requiresHumanReview) {
    status = 'review';
  }

  return {
    schemaValid,
    schemaErrors,
    ruleErrors,
    allIssues,
    hasMismatch,
    hasMissingFields,
    requiresHumanReview,
    status,
    totalsComparison,
    lineChecks,
  };
}

export function recalculateInvoiceTotals(data: InvoiceData): InvoiceData {
  const updatedItems = data.lineItems.map((item) => {
    if (item.quantity !== null && item.unitPrice !== null) {
      return {
        ...item,
        lineTotal: round2(item.quantity * item.unitPrice),
      };
    }
    return item;
  });

  const numericTotals = updatedItems
    .map((item) => item.lineTotal)
    .filter((val): val is number => val !== null && Number.isFinite(val));

  const subtotal =
    numericTotals.length > 0
      ? round2(numericTotals.reduce((acc, val) => acc + val, 0))
      : data.subtotal;

  const tax = data.tax ?? 0;
  const grandTotal = subtotal !== null ? round2(subtotal + tax) : data.grandTotal;

  return {
    ...data,
    lineItems: updatedItems,
    subtotal,
    grandTotal,
  };
}
