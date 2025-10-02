'use client';

import * as React from "react";
import { cn } from "../lib/cn";

export type ToastVariant = "default" | "success" | "warning" | "danger";

export interface ToastPayload {
  id?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
  variant?: ToastVariant;
}

interface Toast extends ToastPayload {
  id: string;
  createdAt: number;
}

interface ToastContextValue {
  toasts: Toast[];
  dismiss: (id: string) => void;
  publish: (toast: ToastPayload) => string;
  remove: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const defaultDuration = 5000;

const variantStyles: Record<ToastVariant, string> = {
  default: "border border-border bg-surface/95 text-foreground",
  success: "border border-success/40 bg-success/10 text-success",
  warning: "border border-warning/40 bg-warning/10 text-warning",
  danger: "border border-danger/40 bg-danger/10 text-danger",
};

const iconMap: Record<ToastVariant, string> = {
  default: "ℹ️",
  success: "✅",
  warning: "⚠️",
  danger: "⛔",
};

const generateId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 10);
};

const createToast = (payload: ToastPayload): Toast => ({
  id: payload.id ?? generateId(),
  createdAt: Date.now(),
  ...payload,
});

export interface ToastProviderProps {
  children: React.ReactNode;
}

export const ToastProvider = ({ children }: ToastProviderProps) => {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const publish = React.useCallback((payload: ToastPayload) => {
    const toast = createToast(payload);
    setToasts((prev) => [...prev, toast]);
    return toast.id;
  }, []);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const remove = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const value = React.useMemo(() => ({ toasts, publish, dismiss, remove }), [toasts, publish, dismiss, remove]);

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
};

export const useToast = () => {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

export const Toaster = () => {
  const { toasts, dismiss, remove } = useToast();

  React.useEffect(() => {
    if (!toasts.length) return;
    const timers = toasts.map((toast) => {
      const timeout = toast.duration ?? defaultDuration;
      if (!timeout) return undefined;
      return setTimeout(() => remove(toast.id), timeout);
    });
    return () => {
      timers.forEach((timer) => timer && clearTimeout(timer));
    };
  }, [toasts, remove]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[200] flex flex-col items-center gap-3 px-4">
      {toasts.map((toast) => {
        const { id, title, description, onAction, actionLabel, variant = "default" } = toast;
        return (
          <div
            key={id}
            role="status"
            aria-live="polite"
            className={cn(
              "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl px-4 py-3 shadow-card backdrop-blur",
              variantStyles[variant],
              "animate-toast-in",
            )}
          >
            <span className="mt-1 text-base" aria-hidden>
              {iconMap[variant]}
            </span>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-semibold text-foreground">{title}</p>
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
              {actionLabel && (
                <button
                  type="button"
                  onClick={() => {
                    onAction?.();
                    remove(id);
                  }}
                  className="rounded-md bg-transparent text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  {actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(id)}
              className="rounded-full bg-transparent text-muted-foreground transition hover:text-foreground"
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
};
