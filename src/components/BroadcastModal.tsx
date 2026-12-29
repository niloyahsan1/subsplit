import { useEffect, useState } from 'react';
import { Copy, ExternalLink, MessageSquare, X } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/reminders';

interface BroadcastModalProps {
  open: boolean;
  subName: string;
  initialMessage: string;
  onCopy: (text: string) => void;
  onClose: () => void;
}

export function BroadcastModal({
  open,
  subName,
  initialMessage,
  onCopy,
  onClose,
}: BroadcastModalProps) {
  const [message, setMessage] = useState(initialMessage);

  useEffect(() => {
    setMessage(initialMessage);
  }, [initialMessage, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Group Summary — {subName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
            Edit if needed, then copy straight into your WhatsApp or Messenger group.
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={10}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-900 dark:text-zinc-100 font-mono-num focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            <a
              href={buildWhatsAppUrl(undefined, message)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in WhatsApp
            </a>
            <button
              type="button"
              onClick={() => onCopy(message)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-medium text-white transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Message
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
