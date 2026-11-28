import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  busy = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md bg-white border border-[#D9D5CF] rounded-[2px] shadow-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 id="confirm-dialog-title" className="font-serif-display text-xl text-[#161514]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
            className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 inline-flex items-center justify-center text-[#5D5A56] hover:text-[#161514] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="mt-3 text-base text-[#5D5A56] leading-relaxed">{message}</p>
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[48px] px-5 border border-[#D9D5CF] bg-white text-[#161514] hover:bg-[#EFEEEC] rounded-[2px] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`min-h-[48px] px-5 rounded-[2px] text-xs font-bold uppercase tracking-[0.14em] transition-colors disabled:opacity-60 ${
              destructive
                ? 'bg-[#9E2A2B] hover:bg-[#7D1E1F] text-white'
                : 'bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B]'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
