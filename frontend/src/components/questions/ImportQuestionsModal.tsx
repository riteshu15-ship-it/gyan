import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import api from '@/config/api';

interface ImportRow {
  row: number;
  status: 'ok' | 'error' | 'duplicate';
  errors: string[];
  text: string;
}

export interface ImportReport {
  dryRun: boolean;
  imported: number;
  total: number;
  valid: number;
  invalid: number;
  duplicates: number;
  rows: ImportRow[];
}

const MAX_ROWS = 500;

function errorMessage(err: unknown, fallback: string): string {
  const message = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
  return message ?? fallback;
}

/** Summary line used by the dialog and its tests. */
export function summarise(report: ImportReport): string {
  const parts = [`${report.valid} ready to import`];
  if (report.invalid > 0) parts.push(`${report.invalid} with problems`);
  if (report.duplicates > 0) parts.push(`${report.duplicates} already in the bank`);
  return parts.join(', ');
}

/** Rows worth showing: problems first. Rows that are fine are summarised, not listed. */
export function problemRows(report: ImportReport): ImportRow[] {
  return report.rows.filter((r) => r.status !== 'ok');
}

export function ImportQuestionsModal({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setFile(null);
    setReport(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const close = () => {
    if (checking || importing) return;
    reset();
    onClose();
  };

  const send = async (dryRun: boolean): Promise<ImportReport> => {
    if (!file) throw new Error('No file');
    const form = new FormData();
    form.append('file', file);
    const res = await api.post(`/questions/import?dryRun=${dryRun}`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data.data as ImportReport;
  };

  const check = async () => {
    setChecking(true);
    setError(null);
    try {
      setReport(await send(true));
    } catch (err) {
      setReport(null);
      setError(errorMessage(err, 'Could not check this file.'));
    } finally {
      setChecking(false);
    }
  };

  const runImport = async () => {
    setImporting(true);
    setError(null);
    try {
      const result = await send(false);
      toast.success(`${result.imported} question${result.imported === 1 ? '' : 's'} added to the bank.`);
      reset();
      onImported();
    } catch (err) {
      setError(errorMessage(err, 'Import failed. Nothing was added.'));
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      const res = await api.get('/questions/import/template', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gyan-question-template.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not download the template.'));
    }
  };

  const problems = report ? problemRows(report) : [];

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title="Import questions"
      description={`Add up to ${MAX_ROWS} questions at once from a CSV file.`}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={close} disabled={checking || importing}>
            Close
          </Button>
          {report && report.valid > 0 ? (
            <Button onClick={runImport} loading={importing}>
              Import {report.valid} question{report.valid === 1 ? '' : 's'}
            </Button>
          ) : (
            <Button onClick={check} loading={checking} disabled={!file}>
              Check file
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        <ol className="space-y-2 text-sm text-ink-body">
          <li>
            <strong className="text-ink">1.</strong> Download the template and fill in one question per row. In Excel, save it with{' '}
            <em>File &gt; Save As &gt; CSV UTF-8</em> so Hindi and Marathi text is kept.
          </li>
          <li>
            <strong className="text-ink">2.</strong> Choose the file and press <em>Check file</em>. Nothing is saved yet.
          </li>
          <li>
            <strong className="text-ink">3.</strong> Fix any problems and check again, or import the rows that are ready. Questions already in the bank are skipped,
            so uploading the same file twice adds nothing.
          </li>
        </ol>

        <Button variant="secondary" onClick={downloadTemplate} leftIcon={<Download className="h-4 w-4" aria-hidden />}>
          Download template
        </Button>

        <div>
          <label htmlFor="import-file" className="text-sm font-semibold text-ink">
            CSV file
          </label>
          <div className="mt-1.5 flex items-center gap-3 rounded-card border border-dashed border-line-strong bg-surface-muted p-4">
            <FileSpreadsheet className="h-6 w-6 shrink-0 text-primary" aria-hidden />
            <input
              ref={inputRef}
              id="import-file"
              type="file"
              accept=".csv,text/csv"
              className="min-h-[44px] w-full min-w-0 text-sm text-ink-body file:mr-3 file:min-h-[44px] file:rounded-input file:border-0 file:bg-primary file:px-4 file:text-sm file:font-semibold file:text-primary-on"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setReport(null);
                setError(null);
              }}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-card bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
            {error}
          </p>
        )}

        {report && (
          <section aria-live="polite" aria-label="Check result" className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <UploadCloud className="h-5 w-5 text-primary" aria-hidden />
              <p className="text-sm font-semibold text-ink">{summarise(report)}</p>
              {report.valid > 0 && <Badge variant="success" size="sm">{report.valid} ok</Badge>}
              {report.invalid > 0 && <Badge variant="error" size="sm">{report.invalid} to fix</Badge>}
              {report.duplicates > 0 && <Badge variant="warning" size="sm">{report.duplicates} skipped</Badge>}
            </div>
            {problems.length > 0 && (
              <ul className="max-h-64 space-y-2 overflow-y-auto rounded-card border border-line p-2" aria-label="Rows with problems">
                {problems.map((r) => (
                  <li key={r.row} className="rounded-input bg-surface-muted px-3 py-2 text-sm">
                    <p className="font-semibold text-ink">
                      Row {r.row}
                      {r.text && <span className="ml-2 line-clamp-1 font-normal text-ink-muted">{r.text}</span>}
                    </p>
                    <p className={r.status === 'error' ? 'text-danger-text' : 'text-accent-text'}>{r.errors.join(' ')}</p>
                  </li>
                ))}
              </ul>
            )}
            {report.valid === 0 && <p className="text-sm text-ink-muted">Nothing can be imported yet. Fix the rows above and check the file again.</p>}
          </section>
        )}
      </div>
    </Modal>
  );
}
