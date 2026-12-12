import type { ProcessedInvoiceRecord } from '../types/invoice.ts';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);

  // Neutralize potential spreadsheet formula injection for string values
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const CSV_HEADERS = [
  'Source File',
  'Processed At',
  'Vendor Name',
  'Invoice Number',
  'Invoice Date',
  'Due Date',
  'Currency',
  'Line #',
  'Item Description',
  'Quantity',
  'Unit Price',
  'Line Total',
  'Expected Line Total',
  'Line Match',
  'Subtotal',
  'Expected Subtotal',
  'Tax',
  'Grand Total',
  'Expected Grand Total',
  'Validation Status',
  'Schema Valid',
  'Human Review Required',
  'Validation Notes',
];

export function buildInvoicesCsv(records: ProcessedInvoiceRecord[]): string {
  const rows: string[] = [CSV_HEADERS.map(escapeCsvCell).join(',')];

  for (const record of records) {
    const { data, validation, source, processedAt } = record;
    const notes = validation.allIssues.map((issue) => issue.message).join(' | ');
    const statusLabel =
      validation.status === 'valid'
        ? 'Valid'
        : validation.status === 'mismatch'
          ? 'Mismatch'
          : 'Needs Review';

    const items = data.lineItems.length > 0 ? data.lineItems : [null];

    items.forEach((item, index) => {
      const check = validation.lineChecks[index];
      const lineMatchLabel =
        item === null || !check || check.matches === null
          ? ''
          : check.matches
            ? 'Match'
            : 'Mismatch';

      const row = [
        source.fileName,
        processedAt,
        data.vendorName ?? '',
        data.invoiceNumber ?? '',
        data.invoiceDate ?? '',
        data.dueDate ?? '',
        data.currency ?? '',
        item ? index + 1 : '',
        item?.description ?? '',
        item?.quantity ?? '',
        item?.unitPrice ?? '',
        item?.lineTotal ?? '',
        check?.expectedLineTotal ?? '',
        lineMatchLabel,
        data.subtotal ?? '',
        validation.totalsComparison.lineItemsSum ?? '',
        data.tax ?? '',
        data.grandTotal ?? '',
        validation.totalsComparison.expectedGrandTotal ?? '',
        statusLabel,
        validation.schemaValid ? 'Yes' : 'No',
        validation.requiresHumanReview ? 'Yes' : 'No',
        notes,
      ];

      rows.push(row.map(escapeCsvCell).join(','));
    });
  }

  // UTF-8 BOM ensures Excel parses currency characters cleanly
  return `\uFEFF${rows.join('\r\n')}`;
}

export function downloadCsv(content: string, fileName: string): void {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const finalName = safeName.toLowerCase().endsWith('.csv') ? safeName : `${safeName}.csv`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSingleInvoiceCsv(record: ProcessedInvoiceRecord): void {
  const base =
    record.data.invoiceNumber?.trim() ||
    record.source.fileName.replace(/\.[^/.]+$/, '') ||
    'invoice';
  downloadCsv(buildInvoicesCsv([record]), `${base}_extracted.csv`);
}

export function exportAllInvoicesCsv(records: ProcessedInvoiceRecord[]): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadCsv(buildInvoicesCsv(records), `invoices_export_${dateStamp}.csv`);
}
