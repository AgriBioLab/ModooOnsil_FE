import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ToastContext } from './toast';

const VISIBLE_MS = 3400;

interface ToastState {
  message: string;
  /** 열린 dialog가 있으면 그 안에 그려야 dialog(최상위 레이어) 위에 보인다. */
  container: Element;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const notify = useCallback((message: string) => {
    const openDialog = [...document.querySelectorAll('dialog[open]')].at(-1);
    setToast({ message, container: openDialog ?? document.body });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), VISIBLE_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      {toast &&
        createPortal(
          <div className="notice-toast" role="status" aria-live="polite">
            {toast.message}
          </div>,
          toast.container,
        )}
    </ToastContext.Provider>
  );
}
