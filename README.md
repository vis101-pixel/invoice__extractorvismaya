# Invoice & Receipt Data Extractor

A full-stack web application for extracting structured data from invoices and receipts (PDF, JPG, JPEG, PNG, or pasted text) using the Google Gemini API, validating results with Zod and independent JavaScript arithmetic rules, reviewing edits side-by-side against the original document, and exporting to CSV.

## Features

- **Flexible Invoice Input**: Upload PDF, JPG, JPEG, or PNG files (up to 10 MB) via drag-and-drop or file browser, or paste raw invoice text directly.
- **Server-Side Gemini AI Extraction**: Express backend (`POST /api/extract`) calls Google Gemini (`gemini-4-hydrogen`) via `@google/genai` with a fixed JSON response schema so missing values are returned as `null` or `[]` instead of fabricated. API credentials stay strictly on the server.
- **Zod JSON Schema Validation**: Verifies top-level fields, nullable types, finite numeric values, line-item object structure, and real calendar dates in `YYYY-MM-DD` format (e.g., rejects impossible dates like `2026-02-30`).
- **Independent Rule-Based Validation**: Deterministic JavaScript checks verify:
  - `quantity × unitPrice ≈ lineTotal` (rounding tolerance: `0.02`)
  - Sum of line items `≈ subtotal` (rounding tolerance: `0.02`)
  - `subtotal + tax ≈ grandTotal` (rounding tolerance: `0.02`)
  - Presence of vendor name, invoice number, invoice date, subtotal, and grand total
  - Chronological consistency when both invoice date and due date are provided
- **Mismatch Detection & Human Review Flags**: Displays green verified status when checks pass, red mismatch banners with exact expected vs. extracted vs. difference comparisons when totals disagree, and flags any schema error, mismatch, or missing field for human review.
- **Field-Level Confidence Indicators**: Shows qualitative confidence for vendor, invoice number, date, line items, tax, and total, marking missing or undetermined fields as `Unavailable` (and user-modified fields as `Manual edit`).
- **Side-by-Side Review & Live Editing**: Inspect the original document on the left (image with zoom, embedded PDF viewer, formatted sample layout, or raw text) while editing any field or line item on the right. Every edit immediately recalculates Zod and rule-based validation.
- **CSV Export**: Export an individual invoice or the entire session history as an Excel-compatible UTF-8 CSV file containing invoice-level details, line items, expected amounts, and validation notes (with spreadsheet formula-injection escaping).
- **15 Built-In Sample Invoices**: 10 valid invoices spanning USD, EUR, GBP, and CAD across five layouts (`modern`, `classic`, `receipt`, `minimal`, `ledger`), plus 5 invoices containing intentional errors for live end-to-end testing through Gemini.
- **Dashboard Summary & Session History**: Live counters for total processed, validations passed, totals mismatches, and invoices requiring human review, backed by filterable, searchable `sessionStorage` history.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons
- **Backend**: Node.js, Express, Multer (in-memory upload parsing with extension, MIME, size, and magic-byte checks)
- **AI Extraction**: `@google/genai` (`gemini-4-hydrogen`) with structured JSON schema output
- **Validation**: Zod + custom deterministic JavaScript math checks (`src/lib/validation.ts`)

## Project Structure

```text
├── server.ts                        # Express server, /api/extract route, Vite middleware
├── server/
│   └── gemini.ts                    # Server-side @google/genai client and fixed schema
├── src/
│   ├── App.tsx                      # Main dashboard shell and session state
│   ├── components/
│   │   ├── DashboardStats.tsx       # 4 KPI summary cards
│   │   ├── InvoiceUploadPanel.tsx   # File dropzone, paste text, quick sample picker
│   │   ├── DocumentPreview.tsx      # Side-by-side image, PDF, text, and sample viewer
│   │   ├── InvoiceReviewPanel.tsx   # Editable fields, line items, mismatch table, JSON tab
│   │   ├── SampleLibrary.tsx        # Filterable catalog of 15 sample invoices
│   │   └── HistoryTable.tsx         # Filterable session processing history
│   ├── data/
│   │   └── sampleInvoices.ts        # 10 valid + 5 intentionally faulty demo invoices
│   ├── lib/
│   │   ├── validation.ts            # Shared Zod schema + rule-based validation logic
│   │   └── csv.ts                   # RFC-4180 CSV exporter with formula neutralization
│   └── types/
│       └── invoice.ts               # Shared TypeScript interfaces
├── .env.example                     # Required environment variables template
└── package.json
```

## Setup & Running Locally

### 1. Prerequisites

- Node.js 20+ (Node.js 22 recommended)
- A Google Gemini API key

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and supply your server-side Gemini API key:

```env
GEMINI_API_KEY="your_gemini_api_key_here"
```

### 4. Start the development server

```bash
npm run dev
```

The application will run on `http://localhost:3000`.

### 5. Build and run for production

```bash
npm run build
NODE_ENV=production npm start
```

### 6. Type-check

```bash
npm run lint
```

## Sample Invoices Included for Testing

- **Valid invoices (1–10)**: Northwind Cloud Services (`USD`), Harborview Office Supply Co. (`USD`), Bluebell Coffee Roasters (`USD`), Kestrel Design Studio (`USD`), Summit Freight Logistics (`USD`), EuroTech Precision GmbH (`EUR`), Brighton Legal Partners LLP (`GBP`), Cedar Grove Catering (`USD`), Maple Leaf Hardware Ltd. (`CAD`), Apex Cybersecurity Corp. (`USD`).
- **Intentionally faulty invoices (11–15)**:
  1. **Redline Auto Fleet Repair** (`RLA-2026-614`) — Line item 2 prints `3 × $145.00 = $485.00` instead of `$435.00`.
  2. **Metro Print & Packaging** (`MPP-34082`) — Grand total prints `$1,429.20` instead of `$1,339.20` (`$1,240.00 + $99.20`).
  3. **Horizon Medical Labs** — Missing invoice number.
  4. **Pinecrest IT Consulting** (`PIT-2026-208`) — Invalid invoice date (`2026-02-30`).
  5. **Unnamed Receipt** (`QME-77105`) — Missing vendor name and subtotal mismatch (`$173.00` printed vs. `$153.00` line-item sum).

Every sample invoice is transmitted to `POST /api/extract` for genuine Gemini extraction—extracted outputs are never hardcoded.

## API Reference

### `POST /api/extract`

- **Multipart file upload** (`Content-Type: multipart/form-data`): send a single `file` field (`.pdf`, `.jpg`, `.jpeg`, or `.png`, max 10 MB).
- **Plain text** (`Content-Type: application/json`): send `{ "text": "<invoice text>", "fileName": "optional.txt" }`.
- **Response (`200 OK`)**: Returns `{ data, confidence, validation, modelUsed, rawSchemaValid }`.
- **Errors (`400` / `403` / `429` / `500` / `502`)**: Returns `{ "error": "<plain-language message>" }`.

### `GET /api/health`

Returns `{ "ok": true }`.
