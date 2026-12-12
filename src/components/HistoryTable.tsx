import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Search,
  Trash2,
} from 'lucide-react';
import { formatMoney } from '../lib/validation.ts';
import type { ProcessedInvoiceRecord, ValidationStatus } from '../types/invoice.ts';

export type HistoryFilter = 'all' | ValidationStatus | 'needs_review';

interface HistoryTableProps {
  records: ProcessedInvoiceRecord[];
  activeRecordId: string | null;
  filter: HistoryFilter;
  onFilterChange: (filter: HistoryFilter) => void;
  onOpenRecord: (id: string) => void;
  onExportRecord: (record: ProcessedInvoiceRecord) => void;
  onExportAll: () => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onGoToUpload: () => void;
  onGoToSamples: () => void;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function HistoryTable({
  records,
  activeRecordId,
  filter,
  onFilterChange,
  onOpenRecord,
  onExportRecord,
  onExportAll,
  onDeleteRecord,
  onClearAll,
  onGoToUpload,
  onGoToSamples,
}: HistoryTableProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((record) => {
      if (filter === 'valid' && record.validation.status !== 'valid') return false;
      if (filter === 'mismatch' && !record.validation.hasMismatch) return false;
      if (filter === 'review' && record.validation.status !== 'review') return false;
      if (filter === 'needs_review' && !record.validation.requiresHumanReview) return false;

      if (!q) return true;
      return (
        (record.data.vendorName ?? '').toLowerCase().includes(q) ||
        (record.data.invoiceNumber ?? '').toLowerCase().includes(q) ||
        record.source.fileName.toLowerCase().includes(q)
      );
    });
  }, [records, filter, query]);

  return (
    <section
      aria-label="Session processing history"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="p-5 border-b border-slate-200 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Session processing history
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Invoices extracted during this browser session. Select any row to inspect, edit, or export.
            </p>
          </div>

          {records.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onExportAll}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export All CSV
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear history
              </button>
            </div>
          )}
        </div>

        {records.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-md self-start">
              {(
                [
                  { id: 'all', label: `All (${records.length})` },
                  {
                    id: 'valid',
                    label: `Valid (${records.filter((r) => r.validation.status === 'valid').length})`,
                  },
                  {
                    id: 'mismatch',
                    label: `Mismatch (${records.filter((r) => r.validation.hasMismatch).length})`,
                  },
                  {
                    id: 'needs_review',
                    label: `Needs review (${records.filter((r) => r.validation.requiresHumanReview).length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFilterChange(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter vendor, invoice #, file..."
                aria-label="Filter history"
                className="w-full sm:w-64 rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>
        )}
      </div>

      {records.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <FileText className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            No invoices processed yet
          </p>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Upload a PDF or image invoice, paste invoice text, or run one of the 15 sample invoices to populate your session history.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToUpload}
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer"
            >
              Upload invoice
            </button>
            <button
              type="button"
              onClick={onGoToSamples}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Browse samples
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 pl-5 pr-3">Vendor &amp; file</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Invoice #</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Invoice date</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Grand total</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Validation</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Human review</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Time</th>
                <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((record) => {
                const isActive = record.id === activeRecordId;
                return (
                  <tr
                    key={record.id}
                    className={`transition-colors ${
                      isActive ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() => onOpenRecord(record.id)}
                        className="text-left group cursor-pointer"
                      >
                        <p className="font-medium text-slate-900 group-hover:text-blue-700">
                          {record.data.vendorName ?? 'Missing vendor name'}
                        </p>
                        <p className="text-xs text-slate-500 truncate max-w-[260px]">
                          {record.source.fileName}
                          {record.editedByUser ? ' · Edited' : ''}
                        </p>
                      </button>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-800 whitespace-nowrap">
                      {record.data.invoiceNumber ?? '—'}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {record.data.invoiceDate ?? '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-medium text-slate-900 whitespace-nowrap">
                      {formatMoney(record.data.grandTotal, record.data.currency)}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium whitespace-nowrap">
                      {record.validation.status === 'valid' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Valid
                        </span>
                      ) : record.validation.hasMismatch ? (
                        <span className="inline-flex items-center gap-1.5 text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          Mismatch
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-700">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Needs review
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                      {record.validation.requiresHumanReview ? 'Required' : 'No'}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {formatTime(record.processedAt)}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenRecord(record.id)}
                          className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Review
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportRecord(record)}
                          aria-label={`Export ${record.source.fileName} to CSV`}
                          className="p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-blue-50 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(record.id)}
                          aria-label={`Delete ${record.source.fileName} from history`}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    No records match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
