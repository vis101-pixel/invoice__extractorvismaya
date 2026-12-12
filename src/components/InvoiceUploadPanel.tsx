import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { AlertCircle, FileText, Loader2, Upload, X } from 'lucide-react';
import { SAMPLE_INVOICES } from '../data/sampleInvoices.ts';
import type { SampleInvoice } from '../types/invoice.ts';

export type InputMode = 'file' | 'text';

const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const ACCEPTED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

interface InvoiceUploadPanelProps {
  inputMode: InputMode;
  onInputModeChange: (mode: InputMode) => void;
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;
  pastedText: string;
  onPastedTextChange: (value: string) => void;
  loadedSample: SampleInvoice | null;
  onSelectSample: (sample: SampleInvoice) => void;
  onClearInput: () => void;
  onExtract: () => void;
  onOpenSamplesTab: () => void;
  isExtracting: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onValidationError: (message: string) => void;
  compact?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFileSelection(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = file.type === '' ? hasValidExt : ACCEPTED_MIME_TYPES.has(file.type);

  if (!hasValidExt || !hasValidMime) {
    return `Invalid file type "${file.name}". Please upload a PDF, JPG, JPEG, or PNG file.`;
  }

  if (file.size === 0) {
    return `The file "${file.name}" is empty. Please choose a readable invoice file.`;
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `The file "${file.name}" exceeds the 10 MB size limit.`;
  }

  return null;
}

export function InvoiceUploadPanel({
  inputMode,
  onInputModeChange,
  selectedFile,
  onSelectFile,
  pastedText,
  onPastedTextChange,
  loadedSample,
  onSelectSample,
  onClearInput,
  onExtract,
  onOpenSamplesTab,
  isExtracting,
  errorMessage,
  onDismissError,
  onValidationError,
  compact = false,
}: InvoiceUploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const error = validateFileSelection(file);
    if (error) {
      onValidationError(error);
      return;
    }
    onDismissError();
    onSelectFile(file);
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isExtracting) return;
    handleFiles(event.dataTransfer.files);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isExtracting) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleQuickSampleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const sampleId = event.target.value;
    if (!sampleId) return;
    const match = SAMPLE_INVOICES.find((s) => s.id === sampleId);
    if (match) {
      onDismissError();
      onSelectSample(match);
    }
  };

  const canExtract =
    !isExtracting &&
    (inputMode === 'file' ? selectedFile !== null : pastedText.trim().length > 0);

  return (
    <section
      aria-label="Invoice input"
      className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Upload or paste an invoice
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Supports PDF, JPG, JPEG, PNG files up to 10 MB, or raw invoice text.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Input method"
          className="inline-flex items-center p-1 bg-slate-100 rounded-md self-start sm:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'file'}
            onClick={() => onInputModeChange('file')}
            disabled={isExtracting}
            className={`px-3 py-1.5 text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'file'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'text'}
            onClick={() => onInputModeChange('text')}
            disabled={isExtracting}
            className={`px-3 py-1.5 text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'text'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Paste Text
          </button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-5 flex items-start justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
            <p className="break-words">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="text-red-600 hover:text-red-800 p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="mt-5">
        {inputMode === 'file' ? (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={handleFileInputChange}
              className="sr-only"
              id="invoice-file-upload"
              disabled={isExtracting}
            />

            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => !isExtracting && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isExtracting) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={isExtracting ? -1 : 0}
              aria-label="Choose or drop an invoice PDF or image file"
              className={`rounded-md border border-dashed transition-colors flex flex-col items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                compact ? 'px-5 py-7' : 'px-6 py-11'
              } ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-blue-500 hover:bg-slate-50'
              } ${isExtracting ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <Upload className="w-6 h-6 text-blue-700" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-900">
                Drop your invoice or receipt here, or{' '}
                <span className="text-blue-700 underline underline-offset-2">browse files</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Accepted formats: PDF, JPG, JPEG, PNG · Maximum size 10 MB
              </p>
            </div>

            {selectedFile && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {selectedFile.type || 'Document'} · {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClearInput}
                  disabled={isExtracting}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>
            {loadedSample && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pb-2.5 border-b border-slate-200">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="font-medium text-slate-900 truncate">
                    Loaded sample: {loadedSample.fileName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      loadedSample.category === 'faulty' ? 'text-red-700 font-medium' : 'text-emerald-700 font-medium'
                    }
                  >
                    {loadedSample.category === 'faulty' ? 'Contains intentional error' : 'Valid sample'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClearInput}
                  disabled={isExtracting}
                  className="text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Clear text
                </button>
              </div>
            )}

            <label htmlFor="invoice-text-input" className="sr-only">
              Paste invoice or receipt text
            </label>
            <textarea
              id="invoice-text-input"
              value={pastedText}
              onChange={(e) => onPastedTextChange(e.target.value)}
              disabled={isExtracting}
              rows={compact ? 7 : 10}
              placeholder="Paste invoice or receipt text here (vendor name, invoice number, date, line items, subtotal, tax, and grand total)..."
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50"
            />
          </div>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <label htmlFor="quick-sample-select" className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
            Quick sample:
          </label>
          <select
            id="quick-sample-select"
            value={loadedSample?.id ?? ''}
            onChange={handleQuickSampleChange}
            disabled={isExtracting}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 max-w-xs w-full sm:w-auto focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            <option value="">Select from 15 demo invoices...</option>
            <optgroup label="Valid Invoices (10)">
              {SAMPLE_INVOICES.filter((s) => s.category === 'valid').map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.vendorDisplay} ({sample.currency})
                </option>
              ))}
            </optgroup>
            <optgroup label="Invoices with Intentional Errors (5)">
              {SAMPLE_INVOICES.filter((s) => s.category === 'faulty').map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.vendorDisplay} — {sample.label}
                </option>
              ))}
            </optgroup>
          </select>
          <button
            type="button"
            onClick={onOpenSamplesTab}
            className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all 15 samples
          </button>
        </div>

        <button
          type="button"
          onClick={onExtract}
          disabled={!canExtract}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isExtracting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Extracting Invoice Data...
            </>
          ) : (
            'Extract Invoice Data'
          )}
        </button>
      </div>
    </section>
  );
}
