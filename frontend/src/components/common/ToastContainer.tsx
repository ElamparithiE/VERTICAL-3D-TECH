import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { cn } from '../../utils/cn';

export function ToastContainer() {
  const toasts = useConfiguratorStore((s) => s.toasts);
  const dismissToast = useConfiguratorStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-panel backdrop-blur',
            toast.type === 'success' && 'border-emerald-200 bg-emerald-50/95 text-emerald-900',
            toast.type === 'error' && 'border-red-200 bg-red-50/95 text-red-900',
            toast.type === 'info' && 'border-slate-200 bg-white/95 text-slate-800',
          )}
        >
          {toast.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
          {toast.type === 'error' && <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />}
          {toast.type === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
          <p className="flex-1 font-medium leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
