import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatMoney, recalculateInvoiceTotals } from '../lib/validation.ts';
import type {
  ConfidenceLevel,
  InvoiceConfidence,
  InvoiceData,
  InvoiceLineItem,
  ProcessedInvoiceRecord,
} from '../types/invoice.ts';

interface InvoiceReviewPanelProps {
  record: ProcessedInvoiceRecord;
  onUpdateData: (
    nextData: InvoiceData,
    updatedConfidence?: Partial<InvoiceConfidence>
  ) => void;
  onExportCsv: () => void;
}

function ConfidenceText({ level }: { level: ConfidenceLevel }) {
  const map: Record<ConfidenceLevel, { label: string; className: string }> = {
    high: { label: 'High', className: 'text-emerald-700' },
    medium: { label: 'Medium', className: 'text-amber-700' },
    low: { label: 'Low', className: 'text-red-700' },
    unavailable: { label: 'Unavailable', className: 'text-slate-400' },
    manual: { label: 'Manual edit', className: 'text-blue-700' },
  };
  const info = map[level];
  return (
    <span className={`text-[11px] font-medium whitespace-nowrap ${info.className}`}>
      {info.label}
    </span>
  );
}

function parseNullableNumberInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatDiff(diff: number | null, currency: string | null): string {
  if (diff === null || !Number.isFinite(diff)) return '—';
  const sign = diff > 0 ? '+' : '';
  return `${sign}${formatMoney(diff, currency)}`;
}

export function InvoiceReviewPanel({
  record,
  onUpdateData,
  onExportCsv,
}: InvoiceReviewPanelProps) {
  const [activeTab, setActiveTab] = useState<'edit' | 'json'>('edit');
  const [copied, setCopied] = useState(false);

  const { data, confidence, validation } = record;
  const { totalsComparison } = validation;

  const hasFieldError = (fieldName: string) =>
    validation.allIssues.some((issue) => issue.field === fieldName);

  const updateScalarField = <K extends keyof InvoiceData>(
    key: K,
    value: InvoiceData[K],
    confidenceKey?: keyof InvoiceConfidence
  ) => {
    onUpdateData(
      { ...data, [key]: value },
      confidenceKey ? { [confidenceKey]: 'manual' } : undefined
    );
  };

  const updateLineItem = <K extends keyof InvoiceLineItem>(
    index: number,
    key: K,
    value: InvoiceLineItem[K]
  ) => {
    const nextItems = data.lineItems.map((item, i) =>
      i === index ? { ...item, [key]: value } : item
    );
    onUpdateData({ ...data, lineItems: nextItems }, { lineItems: 'manual' });
  };

  const addLineItem = () => {
    const nextItems: InvoiceLineItem[] = [
      ...data.lineItems,
      { description: null, quantity: 1, unitPrice: null, lineTotal: null },
    ];
    onUpdateData({ ...data, lineItems: nextItems }, { lineItems: 'manual' });
  };

  const removeLineItem = (index: number) => {
    const nextItems = data.lineItems.filter((_, i) => i !== index);
    onUpdateData({ ...data, lineItems: nextItems }, { lineItems: 'manual' });
  };

  const handleApplyCalculatedTotals = () => {
    const recalculated = recalculateInvoiceTotals(data);
    onUpdateData(recalculated, { lineItems: 'manual', total: 'manual' });
  };

  const jsonPayload = JSON.stringify(
    {
      ...data,
      confidence,
      validation: {
        status: validation.status,
        schemaValid: validation.schemaValid,
        hasMismatch: validation.hasMismatch,
        requiresHumanReview: validation.requiresHumanReview,
        totalsComparison: validation.totalsComparison,
        issues: validation.allIssues,
      },
    },
    null,
    2
  );

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const inputBase =
    'w-full rounded-md border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2';
  const inputNormal = 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-600/20';
  const inputError = 'border-red-400 bg-red-50/40 focus:border-red-600 focus:ring-red-600/20';

  return (
    <section
      aria-label="Extracted invoice data and validation"
      className="bg-white border border-slate-200 rounded-lg flex flex-col overflow-hidden"
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Extracted data &amp; validation
          </h2>
          <p className="text-xs text-slate-500">
            Edits re-run Zod schema and rule-based math checks immediately.
            {record.editedByUser ? ' · Modified' : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'edit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Edit fields
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('json')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'json'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              JSON
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Status Banner */}
      <div className="px-5 pt-5">
        {validation.status === 'valid' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-emerald-900">
                  Calculations verified · Schema valid
                </p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Required fields, dates, line-item math, subtotal, tax, and grand total all match within rounding tolerance.
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-emerald-800 whitespace-nowrap">
              Human review: Not required
            </span>
          </div>
        ) : validation.hasMismatch ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-900">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 mt-0.5 text-red-700 shrink-0" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-semibold text-red-900">
                    Totals mismatch detected · Human review required
                  </p>
                  <p className="text-xs text-red-800 mt-0.5">
                    {validation.allIssues.length}{' '}
                    {validation.allIssues.length === 1 ? 'issue' : 'issues'} flagged by independent validation. Review the comparison below against the original document.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleApplyCalculatedTotals}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                Apply calculated totals
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 text-amber-700 shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-amber-950">
                  Attention needed · Human review required
                </p>
                <p className="text-xs text-amber-900 mt-0.5">
                  {validation.allIssues.length}{' '}
                  {validation.allIssues.length === 1 ? 'issue' : 'issues'} detected (missing required fields or invalid format). Totals math has no mismatch.
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-amber-900 whitespace-nowrap">
              Review flagged
            </span>
          </div>
        )}

        {/* Expected vs Extracted Summary + Issue List */}
        {(validation.allIssues.length > 0 || totalsComparison.lineItemsSum !== null) && (
          <div className="mt-4 border border-slate-200 rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left">
                    <th className="py-2 px-3 font-medium">Calculation check</th>
                    <th className="py-2 px-3 font-medium text-right whitespace-nowrap">Expected</th>
                    <th className="py-2 px-3 font-medium text-right whitespace-nowrap">Extracted</th>
                    <th className="py-2 px-3 font-medium text-right whitespace-nowrap">Difference</th>
                    <th className="py-2 px-3 font-medium text-right whitespace-nowrap">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-700">
                      Sum of line items vs. subtotal
                    </td>
                    <td className="py-2 px-3 text-right text-slate-900">
                      {formatMoney(totalsComparison.lineItemsSum, data.currency)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-900">
                      {formatMoney(totalsComparison.extractedSubtotal, data.currency)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {formatDiff(totalsComparison.subtotalDifference, data.currency)}
                    </td>
                    <td className="py-2 px-3 text-right font-sans font-medium whitespace-nowrap">
                      {totalsComparison.subtotalMatches === null ? (
                        <span className="text-slate-400">Incomplete</span>
                      ) : totalsComparison.subtotalMatches ? (
                        <span className="text-emerald-700">Match</span>
                      ) : (
                        <span className="text-red-700">Mismatch</span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-700">
                      Subtotal + tax vs. grand total
                    </td>
                    <td className="py-2 px-3 text-right text-slate-900">
                      {formatMoney(totalsComparison.expectedGrandTotal, data.currency)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-900">
                      {formatMoney(totalsComparison.extractedGrandTotal, data.currency)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {formatDiff(totalsComparison.grandTotalDifference, data.currency)}
                    </td>
                    <td className="py-2 px-3 text-right font-sans font-medium whitespace-nowrap">
                      {totalsComparison.grandTotalMatches === null ? (
                        <span className="text-slate-400">Incomplete</span>
                      ) : totalsComparison.grandTotalMatches ? (
                        <span className="text-emerald-700">Match</span>
                      ) : (
                        <span className="text-red-700">Mismatch</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {validation.allIssues.length > 0 && (
              <ul className="divide-y divide-slate-100 border-t border-slate-200 bg-white">
                {validation.allIssues.map((issue) => (
                  <li
                    key={issue.id}
                    className="px-3 py-2 text-xs flex items-start justify-between gap-3"
                  >
                    <span
                      className={
                        issue.severity === 'error' ? 'text-red-800' : 'text-amber-800'
                      }
                    >
                      {issue.message}
                    </span>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                      {issue.source === 'schema' ? 'Zod schema' : 'Rule check'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {activeTab === 'json' ? (
        <div className="p-5 flex-1">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <p className="text-xs text-slate-500">
              Structured JSON with live validation results
            </p>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy JSON
                </>
              )}
            </button>
          </div>
          <pre className="rounded-md border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 overflow-auto max-h-[560px]">
            {jsonPayload}
          </pre>
        </div>
      ) : (
        <div className="p-5 space-y-6">
          {/* Header Fields */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="text-xs font-semibold text-slate-900">Invoice details</h3>
              <p className="text-[11px] text-slate-500">
                Right-aligned labels show model confidence, or Unavailable if undetermined.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-vendor" className="text-xs font-medium text-slate-700">
                    Vendor name
                  </label>
                  <ConfidenceText level={confidence.vendor} />
                </div>
                <input
                  id="field-vendor"
                  type="text"
                  value={data.vendorName ?? ''}
                  placeholder="Missing vendor name"
                  onChange={(e) =>
                    updateScalarField(
                      'vendorName',
                      e.target.value.trim() === '' ? null : e.target.value,
                      'vendor'
                    )
                  }
                  className={`${inputBase} ${hasFieldError('vendorName') ? inputError : inputNormal}`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-invoice-number" className="text-xs font-medium text-slate-700">
                    Invoice number
                  </label>
                  <ConfidenceText level={confidence.invoiceNumber} />
                </div>
                <input
                  id="field-invoice-number"
                  type="text"
                  value={data.invoiceNumber ?? ''}
                  placeholder="Missing invoice number"
                  onChange={(e) =>
                    updateScalarField(
                      'invoiceNumber',
                      e.target.value.trim() === '' ? null : e.target.value,
                      'invoiceNumber'
                    )
                  }
                  className={`${inputBase} font-mono ${hasFieldError('invoiceNumber') ? inputError : inputNormal}`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-currency" className="text-xs font-medium text-slate-700">
                    Currency (ISO code)
                  </label>
                  <span className="text-[11px] text-slate-400">Optional</span>
                </div>
                <input
                  id="field-currency"
                  type="text"
                  maxLength={6}
                  value={data.currency ?? ''}
                  placeholder="e.g. USD"
                  onChange={(e) =>
                    updateScalarField(
                      'currency',
                      e.target.value.trim() === '' ? null : e.target.value.toUpperCase()
                    )
                  }
                  className={`${inputBase} font-mono ${inputNormal}`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-invoice-date" className="text-xs font-medium text-slate-700">
                    Invoice date (YYYY-MM-DD)
                  </label>
                  <ConfidenceText level={confidence.date} />
                </div>
                <input
                  id="field-invoice-date"
                  type="text"
                  value={data.invoiceDate ?? ''}
                  placeholder="YYYY-MM-DD"
                  onChange={(e) =>
                    updateScalarField(
                      'invoiceDate',
                      e.target.value.trim() === '' ? null : e.target.value,
                      'date'
                    )
                  }
                  className={`${inputBase} font-mono tabular-nums ${hasFieldError('invoiceDate') ? inputError : inputNormal}`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-due-date" className="text-xs font-medium text-slate-700">
                    Due date (YYYY-MM-DD)
                  </label>
                  <span className="text-[11px] text-slate-400">If available</span>
                </div>
                <input
                  id="field-due-date"
                  type="text"
                  value={data.dueDate ?? ''}
                  placeholder="YYYY-MM-DD"
                  onChange={(e) =>
                    updateScalarField(
                      'dueDate',
                      e.target.value.trim() === '' ? null : e.target.value
                    )
                  }
                  className={`${inputBase} font-mono tabular-nums ${hasFieldError('dueDate') ? inputError : inputNormal}`}
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="pt-5 border-t border-slate-200">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <h3 className="text-xs font-semibold text-slate-900">
                  Line items ({data.lineItems.length})
                </h3>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <ConfidenceText level={confidence.lineItems} />
              </div>
              <button
                type="button"
                onClick={addLineItem}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add line item
              </button>
            </div>

            {data.lineItems.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 px-4 py-6 text-center text-xs text-slate-500">
                No line items extracted. Click &ldquo;Add line item&rdquo; to enter rows manually.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-2.5 font-medium">Description</th>
                      <th className="py-2 px-2 font-medium text-right w-20">Qty</th>
                      <th className="py-2 px-2 font-medium text-right w-28">Unit price</th>
                      <th className="py-2 px-2 font-medium text-right w-28">Line total</th>
                      <th className="py-2 px-2 font-medium text-right w-20">Check</th>
                      <th className="py-2 px-1.5 w-9">
                        <span className="sr-only">Remove row</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.lineItems.map((item, index) => {
                      const check = validation.lineChecks[index];
                      const isRowMismatch = check?.matches === false;
                      return (
                        <tr
                          key={index}
                          className={isRowMismatch ? 'bg-red-50/40' : 'bg-white'}
                        >
                          <td className="p-2 align-top">
                            <input
                              type="text"
                              aria-label={`Line ${index + 1} description`}
                              value={item.description ?? ''}
                              placeholder="Item description"
                              onChange={(e) =>
                                updateLineItem(
                                  index,
                                  'description',
                                  e.target.value === '' ? null : e.target.value
                                )
                              }
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                            {isRowMismatch && check.expectedLineTotal !== null && (
                              <p className="mt-1 text-[11px] text-red-700 font-mono tabular-nums">
                                Expected {formatMoney(check.expectedLineTotal, data.currency)}
                              </p>
                            )}
                          </td>
                          <td className="p-2 align-top">
                            <input
                              type="number"
                              step="any"
                              aria-label={`Line ${index + 1} quantity`}
                              value={item.quantity === null ? '' : item.quantity}
                              placeholder="0"
                              onChange={(e) =>
                                updateLineItem(
                                  index,
                                  'quantity',
                                  parseNullableNumberInput(e.target.value)
                                )
                              }
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-right font-mono tabular-nums text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                          </td>
                          <td className="p-2 align-top">
                            <input
                              type="number"
                              step="any"
                              aria-label={`Line ${index + 1} unit price`}
                              value={item.unitPrice === null ? '' : item.unitPrice}
                              placeholder="0.00"
                              onChange={(e) =>
                                updateLineItem(
                                  index,
                                  'unitPrice',
                                  parseNullableNumberInput(e.target.value)
                                )
                              }
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-right font-mono tabular-nums text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                          </td>
                          <td className="p-2 align-top">
                            <input
                              type="number"
                              step="any"
                              aria-label={`Line ${index + 1} total`}
                              value={item.lineTotal === null ? '' : item.lineTotal}
                              placeholder="0.00"
                              onChange={(e) =>
                                updateLineItem(
                                  index,
                                  'lineTotal',
                                  parseNullableNumberInput(e.target.value)
                                )
                              }
                              className={`w-full rounded border px-2 py-1.5 text-right font-mono tabular-nums text-xs text-slate-900 focus:outline-none focus:ring-1 ${
                                isRowMismatch
                                  ? 'border-red-400 bg-white focus:border-red-600 focus:ring-red-600'
                                  : 'border-slate-200 bg-white focus:border-blue-600 focus:ring-blue-600'
                              }`}
                            />
                          </td>
                          <td className="px-2 py-3 text-right align-top whitespace-nowrap font-medium">
                            {check?.matches === true ? (
                              <span className="text-emerald-700">OK</span>
                            ) : check?.matches === false ? (
                              <span className="text-red-700">Mismatch</span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="p-1.5 align-top text-center">
                            <button
                              type="button"
                              onClick={() => removeLineItem(index)}
                              aria-label={`Remove line item ${index + 1}`}
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="pt-5 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900 mb-3">Totals summary</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-subtotal" className="text-xs font-medium text-slate-700">
                    Subtotal
                  </label>
                  {totalsComparison.lineItemsSum !== null && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-500">
                      Sum: {formatMoney(totalsComparison.lineItemsSum, data.currency)}
                    </span>
                  )}
                </div>
                <input
                  id="field-subtotal"
                  type="number"
                  step="any"
                  value={data.subtotal === null ? '' : data.subtotal}
                  placeholder="0.00"
                  onChange={(e) =>
                    updateScalarField('subtotal', parseNullableNumberInput(e.target.value))
                  }
                  className={`${inputBase} text-right font-mono tabular-nums ${
                    hasFieldError('subtotal') ? inputError : inputNormal
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-tax" className="text-xs font-medium text-slate-700">
                    Tax
                  </label>
                  <ConfidenceText level={confidence.tax} />
                </div>
                <input
                  id="field-tax"
                  type="number"
                  step="any"
                  value={data.tax === null ? '' : data.tax}
                  placeholder="0.00"
                  onChange={(e) =>
                    updateScalarField('tax', parseNullableNumberInput(e.target.value), 'tax')
                  }
                  className={`${inputBase} text-right font-mono tabular-nums ${
                    hasFieldError('tax') ? inputError : inputNormal
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="field-grand-total" className="text-xs font-medium text-slate-700">
                    Grand total
                  </label>
                  <ConfidenceText level={confidence.total} />
                </div>
                <input
                  id="field-grand-total"
                  type="number"
                  step="any"
                  value={data.grandTotal === null ? '' : data.grandTotal}
                  placeholder="0.00"
                  onChange={(e) =>
                    updateScalarField(
                      'grandTotal',
                      parseNullableNumberInput(e.target.value),
                      'total'
                    )
                  }
                  className={`${inputBase} text-right font-mono tabular-nums font-semibold ${
                    hasFieldError('grandTotal') ? inputError : inputNormal
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
