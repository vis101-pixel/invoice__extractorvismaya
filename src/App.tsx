import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { DashboardStats } from './components/DashboardStats.tsx';
import { DocumentPreview } from './components/DocumentPreview.tsx';
import { HistoryTable } from './components/HistoryTable.tsx';
import type { HistoryFilter } from './components/HistoryTable.tsx';
import { InvoiceReviewPanel } from './components/InvoiceReviewPanel.tsx';
import { InvoiceUploadPanel } from './components/InvoiceUploadPanel.tsx';
import type { InputMode } from './components/InvoiceUploadPanel.tsx';
import { SampleLibrary } from './components/SampleLibrary.tsx';
import { SAMPLE_INVOICES } from './data/sampleInvoices.ts';
import { exportAllInvoicesCsv, exportSingleInvoiceCsv } from './lib/csv.ts';
import { validateInvoice } from './lib/validation.ts';
import type {
  ExtractApiResponse,
  InvoiceConfidence,
  InvoiceData,
  InvoiceSource,
  ProcessedInvoiceRecord,
  SampleInvoice,
} from './types/invoice.ts';

type ActiveView = 'workspace' | 'samples' | 'history';

const SESSION_STORAGE_KEY = 'invoice_extractor_session_records_v1';

function loadSessionRecords(): ProcessedInvoiceRecord[] {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((record: ProcessedInvoiceRecord) => ({
      ...record,
      // Object URLs created with URL.createObjectURL do not survive page reloads
      source: {
        ...record.source,
        previewUrl: undefined,
      },
    }));
  } catch {
    return [];
  }
}

function saveSessionRecords(records: ProcessedInvoiceRecord[]): void {
  try {
    const serializable = records.map((record) => ({
      ...record,
      source: {
        ...record.source,
        previewUrl: undefined,
      },
    }));
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota issues for very large pasted documents
  }
}

function createRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `inv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('workspace');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [inputMode, setInputMode] = useState<InputMode>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [loadedSample, setLoadedSample] = useState<SampleInvoice | null>(null);
  const [showUploadBox, setShowUploadBox] = useState(true);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractingSampleId, setExtractingSampleId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [records, setRecords] = useState<ProcessedInvoiceRecord[]>(() => loadSessionRecords());
  const [activeRecordId, setActiveRecordId] = useState<string | null>(() => {
    const initial = loadSessionRecords();
    return initial.length > 0 ? initial[0].id : null;
  });
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');

  const createdBlobUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    saveSessionRecords(records);
  }, [records]);

  useEffect(() => {
    const urls = createdBlobUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const activeRecord = records.find((r) => r.id === activeRecordId) ?? null;

  const handleSelectFile = (file: File | null) => {
    setSelectedFile(file);
    if (file) {
      setLoadedSample(null);
      setInputMode('file');
    }
  };

  const handlePastedTextChange = (value: string) => {
    setPastedText(value);
    if (loadedSample && value !== loadedSample.rawText) {
      setLoadedSample(null);
    }
  };

  const handleClearInput = () => {
    setSelectedFile(null);
    setPastedText('');
    setLoadedSample(null);
    setErrorMessage(null);
  };

  const handleLoadSample = (sample: SampleInvoice) => {
    setLoadedSample(sample);
    setSelectedFile(null);
    setPastedText(sample.rawText);
    setInputMode('text');
    setErrorMessage(null);
    setShowUploadBox(true);
    setActiveView('workspace');
  };

  const runExtraction = async (params: {
    file?: File;
    text?: string;
    sample?: SampleInvoice | null;
  }) => {
    setErrorMessage(null);
    setIsExtracting(true);
    setExtractingSampleId(params.sample?.id ?? null);

    let blobUrl: string | undefined;

    try {
      let response: Response;
      let source: InvoiceSource;

      if (params.file) {
        const formData = new FormData();
        formData.append('file', params.file);

        blobUrl = URL.createObjectURL(params.file);
        const isPdf =
          params.file.type === 'application/pdf' ||
          params.file.name.toLowerCase().endsWith('.pdf');

        source = {
          kind: isPdf ? 'pdf' : 'image',
          fileName: params.file.name,
          mimeType: params.file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
          fileSize: params.file.size,
          previewUrl: blobUrl,
        };

        response = await fetch('/api/extract', {
          method: 'POST',
          body: formData,
        });
      } else {
        const rawText = (params.text ?? '').trim();
        if (!rawText) {
          throw new Error('Please upload an invoice file or paste invoice text before extracting.');
        }

        source = params.sample
          ? {
              kind: 'sample',
              fileName: params.sample.fileName,
              mimeType: 'text/plain',
              rawText,
              sampleId: params.sample.id,
            }
          : {
              kind: 'text',
              fileName: `pasted_invoice_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.txt`,
              mimeType: 'text/plain',
              rawText,
            };

        response = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: rawText, fileName: source.fileName }),
        });
      }

      let payload: ExtractApiResponse & { error?: string };
      try {
        payload = (await response.json()) as ExtractApiResponse & { error?: string };
      } catch {
        throw new Error(
          `Server returned an unreadable response (HTTP ${response.status}). Please try again.`
        );
      }

      if (!response.ok) {
        throw new Error(payload.error || `Extraction failed with status ${response.status}.`);
      }

      if (blobUrl) {
        createdBlobUrlsRef.current.push(blobUrl);
      }

      const newRecord: ProcessedInvoiceRecord = {
        id: createRecordId(),
        processedAt: new Date().toISOString(),
        source,
        data: payload.data,
        confidence: payload.confidence,
        validation: payload.validation,
        editedByUser: false,
        modelUsed: payload.modelUsed,
      };

      setRecords((prev) => [newRecord, ...prev]);
      setActiveRecordId(newRecord.id);
      setShowUploadBox(false);
      setActiveView('workspace');
    } catch (error) {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to extract invoice data. Please check your connection and try again.';
      setErrorMessage(message);
      setShowUploadBox(true);
      setActiveView('workspace');
    } finally {
      setIsExtracting(false);
      setExtractingSampleId(null);
    }
  };

  const handleExtractFromPanel = () => {
    if (inputMode === 'file' && selectedFile) {
      void runExtraction({ file: selectedFile });
    } else if (inputMode === 'text' && pastedText.trim().length > 0) {
      void runExtraction({ text: pastedText, sample: loadedSample });
    } else {
      setErrorMessage('Please upload a PDF/image file or paste invoice text before extracting.');
    }
  };

  const handleLoadAndExtractSample = (sample: SampleInvoice) => {
    setLoadedSample(sample);
    setSelectedFile(null);
    setPastedText(sample.rawText);
    setInputMode('text');
    void runExtraction({ text: sample.rawText, sample });
  };

  const handleUpdateActiveData = (
    nextData: InvoiceData,
    updatedConfidence?: Partial<InvoiceConfidence>
  ) => {
    if (!activeRecordId) return;
    const nextValidation = validateInvoice(nextData);
    setRecords((prev) =>
      prev.map((record) =>
        record.id === activeRecordId
          ? {
              ...record,
              data: nextData,
              confidence: updatedConfidence
                ? { ...record.confidence, ...updatedConfidence }
                : record.confidence,
              validation: nextValidation,
              editedByUser: true,
            }
          : record
      )
    );
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target?.source.previewUrl) {
        URL.revokeObjectURL(target.source.previewUrl);
      }
      const remaining = prev.filter((r) => r.id !== id);
      if (activeRecordId === id) {
        setActiveRecordId(remaining[0]?.id ?? null);
        if (remaining.length === 0) setShowUploadBox(true);
      }
      return remaining;
    });
  };

  const handleClearHistory = () => {
    records.forEach((r) => {
      if (r.source.previewUrl) URL.revokeObjectURL(r.source.previewUrl);
    });
    createdBlobUrlsRef.current = [];
    setRecords([]);
    setActiveRecordId(null);
    setShowUploadBox(true);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  };

  const handleStatClick = (filter: HistoryFilter) => {
    if (records.length === 0) return;
    setHistoryFilter(filter);
    setActiveView('history');
  };

  const handleNewInvoice = () => {
    handleClearInput();
    setShowUploadBox(true);
    setActiveView('workspace');
  };

  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: typeof FileCheck2;
    count?: number;
  }> = [
    { id: 'workspace', label: 'Extract & Review', icon: FileCheck2 },
    { id: 'samples', label: 'Sample Invoices', icon: FolderOpen, count: SAMPLE_INVOICES.length },
    { id: 'history', label: 'Session History', icon: Clock, count: records.length },
  ];

  const pageTitle =
    activeView === 'workspace'
      ? 'Extract & Review'
      : activeView === 'samples'
        ? 'Sample Invoices'
        : 'Session History';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <FileSpreadsheet className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-sm tracking-tight text-slate-900 truncate">
            Invoice Extractor
          </span>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isActive ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 leading-relaxed">
          <p className="font-medium text-slate-700">Invoice &amp; Receipt Data Extractor</p>
          <p className="mt-1">Zod schema &amp; deterministic rule validation.</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white border-r border-slate-200 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                <FileSpreadsheet className="w-5 h-5 text-blue-700" aria-hidden="true" />
                Invoice Extractor
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium ${
                      isActive
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {item.label}
                    </span>
                    {item.count !== undefined && (
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeView === 'workspace' && activeRecord && !showUploadBox && (
              <button
                type="button"
                onClick={handleNewInvoice}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                New invoice
              </button>
            )}
            {records.length > 0 && activeView !== 'history' && (
              <button
                type="button"
                onClick={() => exportAllInvoicesCsv(records)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export all ({records.length})
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          <DashboardStats records={records} onSelectFilter={handleStatClick} />

          {activeView === 'workspace' && (
            <div className="space-y-6">
              {(showUploadBox || !activeRecord) && (
                <InvoiceUploadPanel
                  inputMode={inputMode}
                  onInputModeChange={(mode) => {
                    setInputMode(mode);
                    setErrorMessage(null);
                  }}
                  selectedFile={selectedFile}
                  onSelectFile={handleSelectFile}
                  pastedText={pastedText}
                  onPastedTextChange={handlePastedTextChange}
                  loadedSample={loadedSample}
                  onSelectSample={handleLoadSample}
                  onClearInput={handleClearInput}
                  onExtract={handleExtractFromPanel}
                  onOpenSamplesTab={() => setActiveView('samples')}
                  isExtracting={isExtracting}
                  errorMessage={errorMessage}
                  onDismissError={() => setErrorMessage(null)}
                  onValidationError={(msg) => setErrorMessage(msg)}
                  compact={Boolean(activeRecord)}
                />
              )}

              {activeRecord && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-medium text-slate-900 truncate">
                        Reviewing: {activeRecord.data.vendorName ?? 'Missing vendor name'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{activeRecord.source.fileName}</span>
                    </div>
                    {showUploadBox && (
                      <button
                        type="button"
                        onClick={() => setShowUploadBox(false)}
                        className="text-blue-700 hover:text-blue-800 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Hide upload panel
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-5">
                      <DocumentPreview source={activeRecord.source} />
                    </div>
                    <div className="lg:col-span-7">
                      <InvoiceReviewPanel
                        record={activeRecord}
                        onUpdateData={handleUpdateActiveData}
                        onExportCsv={() => exportSingleInvoiceCsv(activeRecord)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeView === 'samples' && (
            <SampleLibrary
              onLoadSample={handleLoadSample}
              onLoadAndExtractSample={handleLoadAndExtractSample}
              extractingSampleId={extractingSampleId}
              isExtracting={isExtracting}
            />
          )}

          {activeView === 'history' && (
            <HistoryTable
              records={records}
              activeRecordId={activeRecordId}
              filter={historyFilter}
              onFilterChange={setHistoryFilter}
              onOpenRecord={(id) => {
                setActiveRecordId(id);
                setShowUploadBox(false);
                setActiveView('workspace');
              }}
              onExportRecord={(record) => exportSingleInvoiceCsv(record)}
              onExportAll={() => exportAllInvoicesCsv(records)}
              onDeleteRecord={handleDeleteRecord}
              onClearAll={handleClearHistory}
              onGoToUpload={handleNewInvoice}
              onGoToSamples={() => setActiveView('samples')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
