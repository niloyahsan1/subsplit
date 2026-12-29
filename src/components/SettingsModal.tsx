import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import type { AppSettings, AppState, ReminderTone } from '../types';
import { DEFAULT_TEMPLATES } from '../utils/reminders';
import { exportStateJson, parseImportedJson } from '../utils/storage';

interface SettingsModalProps {
  open: boolean;
  state: AppState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportState: (next: AppState) => void;
  onResetSampleData: () => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
  onClose: () => void;
}

const TONE_OPTIONS: { id: ReminderTone; label: string }[] = [
  { id: 'friendly', label: 'Friendly' },
  { id: 'short', label: 'Short' },
  { id: 'formal', label: 'Formal' },
];

export function SettingsModal({
  open,
  state,
  onUpdateSettings,
  onImportState,
  onResetSampleData,
  onNotify,
  onClose,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');

  if (!open) return null;

  const { settings } = state;
  const activeTemplate =
    settings.customTemplates[settings.reminderTone] ?? DEFAULT_TEMPLATES[settings.reminderTone];

  const previewText = activeTemplate
    .replaceAll('{name}', 'Karim')
    .replaceAll('{subName}', 'YouTube Premium')
    .replaceAll('{date}', '5 Jan')
    .replaceAll('{amount}', '৳180')
    .replaceAll('{feeNote}', ' (incl. bKash charge)')
    .replaceAll('{paymentInfo}', settings.defaultPaymentInfo || 'my bKash/Nagad');

  function handleTemplateChange(value: string) {
    onUpdateSettings({
      customTemplates: {
        ...settings.customTemplates,
        [settings.reminderTone]: value,
      },
    });
  }

  function resetCurrentTemplate() {
    handleTemplateChange(DEFAULT_TEMPLATES[settings.reminderTone]);
    onNotify(`Reset ${settings.reminderTone} template to default`, 'info');
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseImportedJson(text);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      onImportState(result.state);
      onNotify(`Imported ${result.state.subscriptions.length} subscriptions`, 'success');
      onClose();
    } catch {
      setImportError('Failed to read backup file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Settings & Data Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Currency & Payment Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                1 USD in BDT
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                  ৳
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  value={settings.usdToBdtRate}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val) && val > 0) {
                      onUpdateSettings({ usdToBdtRate: val });
                    }
                  }}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 pl-6 pr-3 py-2 text-xs font-medium font-mono-num text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Default Payment Number (bKash / Nagad / Bank)
              </label>
              <input
                type="text"
                placeholder="e.g., bKash/Nagad: 01700-000000 (Personal)"
                value={settings.defaultPaymentInfo}
                onChange={(e) => onUpdateSettings({ defaultPaymentInfo: e.target.value })}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {/* Reminder Template */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                WhatsApp Reminder Template
              </span>
              <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5">
                {TONE_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ reminderTone: t.id })}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      settings.reminderTone === t.id
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={activeTemplate}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-xs leading-relaxed text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-400">
              <span>
                Variables: <code>{'{name}'}</code> <code>{'{subName}'}</code> <code>{'{date}'}</code>{' '}
                <code>{'{amount}'}</code> <code>{'{feeNote}'}</code> <code>{'{paymentInfo}'}</code>
              </span>
              <button
                type="button"
                onClick={resetCurrentTemplate}
                className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
              >
                Reset tone
              </button>
            </div>

            <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5">
              <div className="text-[10px] uppercase tracking-wide text-zinc-400 mb-1">
                Live Preview
              </div>
              <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                {previewText}
              </p>
            </div>
          </div>

          {/* JSON Backup & Restore */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4 space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Data Portability (Zero-Backend Storage)
              </h3>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Everything lives in your browser&apos;s <code>localStorage</code>. Export a JSON backup anytime to move devices or protect against cleared storage.
              </p>
            </div>

            {importError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                {importError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  exportStateJson(state);
                  onNotify('Exported SubSplit JSON backup', 'success');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-2 text-xs font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Backup
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON Backup
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={onResetSampleData}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors ml-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Sample Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
