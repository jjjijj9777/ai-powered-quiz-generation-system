import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { ToastMessage } from "../types/quiz";

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export default function ToastContainer({
  toasts,
  onDismiss,
}: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styleMap = {
          success: {
            wrap: "border-emerald-200 bg-white text-slate-900",
            icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
          },
          error: {
            wrap: "border-rose-200 bg-white text-slate-900",
            icon: <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />,
          },
          warning: {
            wrap: "border-amber-200 bg-white text-slate-900",
            icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />,
          },
          info: {
            wrap: "border-sky-200 bg-white text-slate-900",
            icon: <Info className="h-5 w-5 shrink-0 text-sky-600" />,
          },
        }[toast.type];

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg ${styleMap.wrap}`}
          >
            {styleMap.icon}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900">
                {toast.title}
              </div>
              {toast.description && (
                <div className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                  {toast.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
