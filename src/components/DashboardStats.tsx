import type { ProcessedInvoiceRecord, ValidationStatus } from '../types/invoice.ts';

interface DashboardStatsProps {
  records: ProcessedInvoiceRecord[];
  onSelectFilter: (filter: 'all' | ValidationStatus | 'needs_review') => void;
}

export function DashboardStats({ records, onSelectFilter }: DashboardStatsProps) {
  const totalProcessed = records.length;
  const validCount = records.filter((r) => r.validation.status === 'valid').length;
  const mismatchCount = records.filter((r) => r.validation.hasMismatch).length;
  const reviewCount = records.filter((r) => r.validation.requiresHumanReview).length;

  const cards: Array<{
    key: 'all' | ValidationStatus | 'needs_review';
    label: string;
    value: number;
    helper: string;
    valueClass: string;
  }> = [
    {
      key: 'all',
      label: 'Total processed',
      value: totalProcessed,
      helper: 'Current session',
      valueClass: 'text-slate-900',
    },
    {
      key: 'valid',
      label: 'Validations passed',
      value: validCount,
      helper: 'Schema and totals verified',
      valueClass: validCount > 0 ? 'text-emerald-700' : 'text-slate-900',
    },
    {
      key: 'mismatch',
      label: 'Totals mismatches',
      value: mismatchCount,
      helper: 'Arithmetic discrepancy',
      valueClass: mismatchCount > 0 ? 'text-red-700' : 'text-slate-900',
    },
    {
      key: 'needs_review',
      label: 'Needs human review',
      value: reviewCount,
      helper: 'Errors or missing fields',
      valueClass: reviewCount > 0 ? 'text-amber-700' : 'text-slate-900',
    },
  ];

  return (
    <section
      aria-label="Session validation summary"
      className="grid grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {cards.map((card) => (
        <button
          key={card.key}
          type="button"
          onClick={() => onSelectFilter(card.key)}
          className="text-left bg-white border border-slate-200 rounded-lg px-5 py-4 transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-600">{card.label}</p>
          <p className={`mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight ${card.valueClass}`}>
            {card.value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{card.helper}</p>
        </button>
      ))}
    </section>
  );
}
