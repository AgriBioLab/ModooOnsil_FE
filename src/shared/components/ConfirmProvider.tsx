import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ConfirmContext, type ConfirmOptions } from './confirm';

interface Pending extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>(resolve => {
        setPending(current => {
          if (current) {
            resolve(false);
            return current;
          }
          return { ...options, resolve };
        });
      }),
    [],
  );

  useEffect(() => {
    if (pending && !dialog.current?.open) dialog.current?.showModal();
  }, [pending]);

  function close(confirmed: boolean) {
    dialog.current?.close();
    pending?.resolve(confirmed);
    setPending(null);
  }

  const danger = pending?.danger ?? true;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog
        ref={dialog}
        className="action-confirm-sheet"
        aria-labelledby="action-confirm-title"
        aria-describedby="action-confirm-message action-confirm-hint"
        onCancel={event => {
          event.preventDefault();
          close(false);
        }}
      >
        {pending && (
          <>
            <div className="action-confirm-header">
              <h2 id="action-confirm-title">{pending.title}</h2>
              {pending.action !== '삭제' && (
                <button type="button" className="btn" onClick={() => close(false)}>
                  닫기
                </button>
              )}
            </div>
            <p id="action-confirm-message">{pending.message}</p>
            {pending.hint && (
              <p id="action-confirm-hint" className="muted">
                {pending.hint}
              </p>
            )}
            <div className="action-confirm-buttons">
              <button type="button" className="btn" autoFocus onClick={() => close(false)}>
                취소
              </button>
              <button type="button" className={`btn ${danger ? 'danger' : 'main'}`} onClick={() => close(true)}>
                {pending.action}
              </button>
            </div>
          </>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}
