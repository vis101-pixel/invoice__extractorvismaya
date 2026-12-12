import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { EXTRACTION_MODEL, extractInvoiceJsonText } from './server/gemini.ts';
import {
  normalizeConfidence,
  normalizeRawInvoiceData,
  validateInvoice,
} from './src/lib/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_TEXT_LENGTH = 100_000;

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

function hasValidMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;

  if (mimeType === 'application/pdf') {
    // Allow minor leading whitespace/BOM before %PDF-
    const head = buffer.subarray(0, 16).toString('latin1');
    return head.includes('%PDF-');
  }

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  return false;
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function mapUpstreamError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; statusCode?: number; message?: string };
  const rawMessage = typeof errObj?.message === 'string' ? errObj.message : '';
  const lower = rawMessage.toLowerCase();
  const explicitStatus = errObj?.statusCode ?? errObj?.status;

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    explicitStatus === 403 ||
    lower.includes('permission_denied')
  ) {
    return {
      status: 403,
      message:
        'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (explicitStatus === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Wait a moment and retry, or check your API key billing in Settings > Secrets.',
    };
  }

  if (
    explicitStatus === 400 &&
    (lower.includes('pdf') ||
      lower.includes('document has no pages') ||
      lower.includes('unable to process') ||
      lower.includes('invalid image') ||
      lower.includes('corrupt'))
  ) {
    return {
      status: 400,
      message:
        'The uploaded file could not be read (it may be corrupted, empty, password-protected, or unsupported).',
    };
  }

  if (explicitStatus === 400) {
    return {
      status: 400,
      message: rawMessage || 'Invalid extraction request.',
    };
  }

  if (explicitStatus === 404 || lower.includes('not_found')) {
    return {
      status: 502,
      message: `Configured Gemini model (${EXTRACTION_MODEL}) was not found or is unavailable.`,
    };
  }

  if (explicitStatus === 500 || explicitStatus === 502 || explicitStatus === 503) {
    return {
      status: explicitStatus,
      message: rawMessage || 'Gemini extraction service is temporarily unavailable. Please try again.',
    };
  }

  return {
    status: 500,
    message: rawMessage || 'Unexpected error while extracting invoice data. Please try again.',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/extract', (req: Request, res: Response) => {
    const contentType = req.headers['content-type'] ?? '';

    const handleExtraction = async () => {
      try {
        const file = req.file;
        const pastedText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

        let rawModelText: string;

        if (file) {
          const ext = path.extname(file.originalname || '').toLowerCase();
          const normalizedMime = file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;

          if (!ALLOWED_MIME_TYPES.has(file.mimetype) || (ext && !ALLOWED_EXTENSIONS.has(ext))) {
            res.status(400).json({
              error: 'Unsupported file type. Please upload a PDF, JPG, JPEG, or PNG invoice.',
            });
            return;
          }

          if (file.size === 0 || file.buffer.length === 0) {
            res.status(400).json({
              error: 'The uploaded file is empty. Please choose a valid invoice document.',
            });
            return;
          }

          if (!hasValidMagicBytes(file.buffer, normalizedMime)) {
            res.status(400).json({
              error:
                normalizedMime === 'application/pdf'
                  ? 'The uploaded PDF appears unreadable, encrypted, or corrupted.'
                  : 'The uploaded image file appears corrupted or does not match its file extension.',
            });
            return;
          }

          rawModelText = await extractInvoiceJsonText({
            fileBuffer: file.buffer,
            mimeType: normalizedMime,
          });
        } else if (pastedText.length > 0) {
          if (pastedText.length > MAX_TEXT_LENGTH) {
            res.status(400).json({
              error: 'Invoice text is too long. Please keep pasted text under 100,000 characters.',
            });
            return;
          }

          rawModelText = await extractInvoiceJsonText({ text: pastedText });
        } else {
          res.status(400).json({
            error: 'Please upload a PDF/image invoice or paste invoice text before extracting.',
          });
          return;
        }

        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(stripCodeFences(rawModelText));
        } catch {
          res.status(502).json({
            error: 'The AI model returned malformed JSON that could not be parsed. Please retry extraction.',
          });
          return;
        }

        if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
          res.status(502).json({
            error: 'The AI model returned an unexpected JSON shape (expected an object). Please retry.',
          });
          return;
        }

        const record = parsedJson as Record<string, unknown>;
        const rawCore = {
          vendorName: record.vendorName,
          invoiceNumber: record.invoiceNumber,
          invoiceDate: record.invoiceDate,
          dueDate: record.dueDate,
          currency: record.currency,
          lineItems: record.lineItems,
          subtotal: record.subtotal,
          tax: record.tax,
          grandTotal: record.grandTotal,
        };

        const normalizedData = normalizeRawInvoiceData(rawCore);
        const confidence = normalizeConfidence(record.confidence, normalizedData);
        const validation = validateInvoice(normalizedData, rawCore);

        res.json({
          data: normalizedData,
          confidence,
          validation,
          modelUsed: EXTRACTION_MODEL,
          rawSchemaValid: validation.schemaValid,
        });
      } catch (error) {
        const mapped = mapUpstreamError(error);
        console.error('[api/extract] failed:', mapped.status, error instanceof Error ? error.message : error);
        res.status(mapped.status).json({ error: mapped.message });
      }
    };

    if (contentType.includes('multipart/form-data')) {
      upload.single('file')(req, res, (uploadErr: unknown) => {
        if (uploadErr) {
          if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({
              error: 'File exceeds the 10 MB upload limit. Please compress or resize the invoice.',
            });
            return;
          }
          res.status(400).json({
            error: 'Failed to process the uploaded file. Please try again.',
          });
          return;
        }
        void handleExtraction();
      });
      return;
    }

    void handleExtraction();
  });

  // Return JSON 404 for unknown API paths
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Catch invalid JSON request bodies gracefully
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Invoice & Receipt Data Extractor listening on http://localhost:${PORT}`);
  });
}

void startServer();
