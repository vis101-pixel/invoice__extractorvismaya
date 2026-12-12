import { useState } from 'react';
import { Download, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import { getSampleInvoiceById } from '../data/sampleInvoices.ts';
import type { InvoiceSource, SampleInvoice } from '../types/invoice.ts';

interface DocumentPreviewProps {
  source: InvoiceSource;
}

function SampleFormattedSheet({ sample }: { sample: SampleInvoice }) {
  const { preview, layout, currency } = sample;

  if (layout === 'receipt') {
    return (
      <div className="mx-auto max-w-sm bg-white border border-slate-300 p-6 font-mono text-xs text-slate-900">
        <div className="text-center pb-4 border-b border-dashed border-slate-400">
          {preview.headerTitle ? (
            <p className="text-sm font-semibold text-slate-950">{preview.headerTitle}</p>
          ) : (
            <p className="text-xs italic text-slate-400">[Vendor header torn off / missing]</p>
          )}
          <p className="mt-1 text-[11px] text-slate-600">{preview.headerAddress}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{preview.headerMeta}</p>
        </div>

        <div className="py-3 border-b border-dashed border-slate-400 space-y-1 text-[11px]">
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Receipt #:</span>
            <span>{preview.invoiceNumber ?? '—'}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Date:</span>
            <span>{preview.invoiceDate ?? '—'}</span>
          </div>
          {preview.dueDate && (
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Due Date:</span>
              <span>{preview.dueDate}</span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Currency:</span>
            <span>{currency}</span>
          </div>
        </div>

        <div className="py-3 border-b border-dashed border-slate-400 space-y-2.5">
          {preview.items.map((item, idx) => (
            <div key={idx}>
              <p className="text-slate-900">{item.description}</p>
              <div className="flex justify-between text-[11px] text-slate-600 tabular-nums mt-0.5">
                <span>
                  {item.qty} × {item.unitPrice}
                </span>
                <span className="text-slate-900">{item.total}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="py-3 space-y-1 tabular-nums">
          <div className="flex justify-between text-slate-700">
            <span>Subtotal</span>
            <span>{preview.subtotal}</span>
          </div>
          <div className="flex justify-between text-slate-700">
            <span>{preview.taxLabel}</span>
            <span>{preview.tax}</span>
          </div>
          <div className="flex justify-between pt-2 mt-2 border-t border-dashed border-slate-400 text-sm font-semibold text-slate-950">
            <span>Grand Total</span>
            <span>{preview.grandTotal}</span>
          </div>
        </div>

        <p className="mt-4 pt-3 border-t border-dashed border-slate-300 text-center text-[11px] text-slate-500">
          {preview.footerNote}
        </p>
      </div>
    );
  }

  const isModern = layout === 'modern';
  const isLedger = layout === 'ledger';
  const isMinimal = layout === 'minimal';

  return (
    <div className="bg-white border border-slate-200 rounded-md overflow-hidden text-xs text-slate-800">
      <div
        className={`px-6 py-5 border-b border-slate-200 ${
          isModern ? 'bg-blue-900 text-white' : isLedger ? 'bg-slate-100 text-slate-900' : 'bg-white text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {preview.headerTitle ? (
              <p className={`text-base font-semibold ${isModern ? 'text-white' : 'text-slate-900'}`}>
                {preview.headerTitle}
              </p>
            ) : (
              <p className="text-sm italic text-slate-400">[Vendor name absent]</p>
            )}
            <p className={`mt-1 text-[11px] ${isModern ? 'text-blue-100' : 'text-slate-600'}`}>
              {preview.headerAddress}
            </p>
            <p className={`mt-0.5 text-[11px] ${isModern ? 'text-blue-200' : 'text-slate-500'}`}>
              {preview.headerMeta}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className={`text-sm font-semibold tracking-tight ${isModern ? 'text-white' : 'text-slate-900'}`}>
              {isLedger ? 'Statement / Invoice' : 'Invoice'}
            </p>
            <p className={`mt-1 font-mono tabular-nums text-[11px] ${isModern ? 'text-blue-100' : 'text-slate-600'}`}>
              {preview.invoiceNumber ? preview.invoiceNumber : 'No invoice number printed'}
            </p>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Bill to</p>
            <p className="mt-1 text-slate-900 leading-relaxed">{preview.billTo}</p>
          </div>
          <dl className="space-y-1.5 sm:text-right font-mono tabular-nums text-[11px]">
            <div className="flex sm:justify-end gap-3">
              <dt className="text-slate-500 font-sans">Invoice date:</dt>
              <dd className="text-slate-900">{preview.invoiceDate ?? 'Not listed'}</dd>
            </div>
            <div className="flex sm:justify-end gap-3">
              <dt className="text-slate-500 font-sans">Due date:</dt>
              <dd className="text-slate-900">{preview.dueDate ?? 'Not listed'}</dd>
            </div>
            <div className="flex sm:justify-end gap-3">
              <dt className="text-slate-500 font-sans">Currency:</dt>
              <dd className="text-slate-900">{currency}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr
                className={`border-b ${
                  isMinimal ? 'border-slate-300' : 'border-slate-200 bg-slate-50'
                } text-[11px] font-medium text-slate-600`}
              >
                <th className="py-2 pr-3 pl-2">Description</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Qty</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Unit price</th>
                <th className="py-2 pl-2 pr-2 text-right whitespace-nowrap">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {preview.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-3 pl-2 text-slate-900">{item.description}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {item.qty}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {item.unitPrice}
                  </td>
                  <td className="py-2.5 pl-2 pr-2 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {item.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-200 flex justify-end">
          <dl className="w-full max-w-[230px] space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd className="font-mono text-slate-900">{preview.subtotal}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt>{preview.taxLabel}</dt>
              <dd className="font-mono text-slate-900">{preview.tax}</dd>
            </div>
            <div className="flex justify-between pt-2 mt-2 border-t border-slate-300 text-sm font-semibold text-slate-950">
              <dt>Grand Total</dt>
              <dd className="font-mono">{preview.grandTotal}</dd>
            </div>
          </dl>
        </div>

        <p className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-500">
          {preview.footerNote}
        </p>
      </div>
    </div>
  );
}

export function DocumentPreview({ source }: DocumentPreviewProps) {
  const [sampleView, setSampleView] = useState<'formatted' | 'raw'>('formatted');
  const [zoomed, setZoomed] = useState(false);

  const sample = source.sampleId ? getSampleInvoiceById(source.sampleId) : undefined;

  return (
    <section
      aria-label="Original invoice preview"
      className="bg-white border border-slate-200 rounded-lg flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-white">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">Original document</h2>
          <p className="text-xs text-slate-500 truncate">{source.fileName}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {sample && (
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setSampleView('formatted')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sampleView === 'formatted'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Formatted
              </button>
              <button
                type="button"
                onClick={() => setSampleView('raw')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sampleView === 'raw'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Raw text
              </button>
            </div>
          )}

          {source.kind === 'image' && source.previewUrl && (
            <button
              type="button"
              onClick={() => setZoomed((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {zoomed ? (
                <>
                  <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Fit
                </>
              ) : (
                <>
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                  Zoom
                </>
              )}
            </button>
          )}

          {source.kind === 'pdf' && source.previewUrl && (
            <a
              href={source.previewUrl}
              download={source.fileName}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download
            </a>
          )}
        </div>
      </div>

      <div className="p-4 bg-slate-50 flex-1 overflow-auto min-h-[420px] lg:max-h-[780px]">
        {source.kind === 'image' && source.previewUrl ? (
          <div className={zoomed ? 'overflow-auto' : 'flex items-start justify-center'}>
            <img
              src={source.previewUrl}
              alt={`Uploaded invoice preview: ${source.fileName}`}
              className={
                zoomed
                  ? 'max-w-none rounded border border-slate-200 bg-white'
                  : 'max-w-full h-auto rounded border border-slate-200 bg-white object-contain'
              }
            />
          </div>
        ) : source.kind === 'pdf' && source.previewUrl ? (
          <div className="h-[620px] w-full rounded border border-slate-200 bg-white overflow-hidden">
            <iframe
              src={source.previewUrl}
              title={`PDF invoice preview: ${source.fileName}`}
              className="w-full h-full border-0"
            />
          </div>
        ) : sample && sampleView === 'formatted' ? (
          <SampleFormattedSheet sample={sample} />
        ) : source.rawText ? (
          <pre className="whitespace-pre-wrap break-words rounded-md border border-slate-200 bg-white p-5 font-mono text-xs leading-relaxed text-slate-800">
            {source.rawText}
          </pre>
        ) : (
          <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center px-6 text-slate-500">
            <FileText className="w-8 h-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700">Preview unavailable</p>
            <p className="mt-1 text-xs text-slate-500 max-w-xs">
              Binary file previews are cleared when the browser tab reloads. Re-upload the file if you need to inspect the original image or PDF.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
