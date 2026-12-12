import { useMemo, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { SAMPLE_INVOICES } from '../data/sampleInvoices.ts';
import type { SampleInvoice } from '../types/invoice.ts';

interface SampleLibraryProps {
  onLoadSample: (sample: SampleInvoice) => void;
  onLoadAndExtractSample: (sample: SampleInvoice) => void;
  extractingSampleId: string | null;
  isExtracting: boolean;
}

const LAYOUT_LABELS: Record<SampleInvoice['layout'], string> = {
  modern: 'Modern header',
  classic: 'Classic corporate',
  receipt: 'Thermal receipt',
  minimal: 'Minimal studio',
  ledger: 'Statement ledger',
};

export function SampleLibrary({
  onLoadSample,
  onLoadAndExtractSample,
  extractingSampleId,
  isExtracting,
}: SampleLibraryProps) {
  const [filter, setFilter] = useState<'all' | 'valid' | 'faulty'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAMPLE_INVOICES.filter((sample) => {
      if (filter !== 'all' && sample.category !== filter) return false;
      if (!q) return true;
      return (
        sample.vendorDisplay.toLowerCase().includes(q) ||
        sample.label.toLowerCase().includes(q) ||
        sample.industry.toLowerCase().includes(q) ||
        sample.currency.toLowerCase().includes(q) ||
        sample.expectedNote.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  return (
    <section
      aria-label="Sample invoice catalog"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Sample invoices (15 documents)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            10 valid invoices across multiple layouts and currencies, plus 5 invoices with intentional math, date, or missing-field errors. Extracting sends live text to the Gemini API.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search vendor or test case..."
              aria-label="Search sample invoices"
              className="w-full sm:w-56 rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'All (15)' },
                { id: 'valid', label: 'Valid (10)' },
                { id: 'faulty', label: 'With errors (5)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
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
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
              <th className="py-2.5 pl-5 pr-3 w-10">#</th>
              <th className="py-2.5 px-3">Vendor &amp; invoice</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Layout</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Currency</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Case type</th>
              <th className="py-2.5 px-3">Test notes</th>
              <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.map((sample, idx) => {
              const isRowLoading = isExtracting && extractingSampleId === sample.id;
              return (
                <tr key={sample.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 pl-5 pr-3 font-mono tabular-nums text-xs text-slate-500">
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-medium text-slate-900">{sample.vendorDisplay}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {sample.label} · {sample.preview.invoiceNumber ?? 'No invoice #'} ·{' '}
                      <span className="font-mono tabular-nums">{sample.preview.grandTotal}</span>
                    </p>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {LAYOUT_LABELS[sample.layout]}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {sample.currency}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium whitespace-nowrap">
                    {sample.category === 'valid' ? (
                      <span className="text-emerald-700">Valid</span>
                    ) : (
                      <span className="text-red-700">Intentional error</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 max-w-xs">
                    {sample.expectedNote}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadSample(sample)}
                        disabled={isExtracting}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadAndExtractSample(sample)}
                        disabled={isExtracting}
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isRowLoading && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        )}
                        {isRowLoading ? 'Extracting...' : 'Extract'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                  No sample invoices match your search filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
