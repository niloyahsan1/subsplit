import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const tone = toast.tone ?? 'success';
  const Icon =
    tone === 'error' ? AlertCircle : tone === 'info' ? Info : CheckCircle2;
  const colorClass =
    tone === 'error'
      ? 'border-rose-500/30 text-rose-600 dark:text-rose-400'
      : tone === 'info'
        ? 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200'
        : 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 px-4 w-full max-w-md pointer-events-none"
    >
      <div
        className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-3.5 py-2.5 shadow-lg shadow-black/10 dark:shadow-black/40 ${colorClass}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="text-sm font-medium text-zinc-800 dark:text-zinc-100 flex-1">
          {toast.text}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
