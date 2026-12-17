import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);
  const confirmBtnRef = useRef(null);

  const openDialog = useCallback((options) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        title: options.title || '',
        text: options.text || '',
        icon: options.icon || 'info',
        showCancel: Boolean(options.showCancel),
        confirmText: options.confirmText || 'Aceptar',
        cancelText: options.cancelText || 'Cancelar',
        danger: Boolean(options.danger),
      });
    });
  }, []);

  const showAlert = useCallback(
    (options) => openDialog({ ...options, showCancel: false }),
    [openDialog]
  );

  const confirm = useCallback(
    (options) => openDialog({ ...options, showCancel: true }),
    [openDialog]
  );

  const handleClose = useCallback((confirmed) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(confirmed);
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = setTimeout(() => {
      confirmBtnRef.current?.focus();
    }, 10);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [dialog, handleClose]);

  const iconConfig = {
    success: { icon: 'fa-circle-check', bg: 'rgba(15, 157, 88, 0.14)', color: '#0f9d58' },
    error: { icon: 'fa-circle-xmark', bg: 'rgba(220, 38, 38, 0.14)', color: '#dc2626' },
    warning: { icon: 'fa-triangle-exclamation', bg: 'rgba(245, 158, 11, 0.16)', color: '#d97706' },
    info: { icon: 'fa-circle-info', bg: 'rgba(0, 102, 255, 0.14)', color: '#0066ff' },
  };

  const activeIcon = dialog ? iconConfig[dialog.icon] || iconConfig.info : iconConfig.info;

  return (
    <ConfirmContext.Provider value={{ showAlert, confirm }}>
      {children}
      {dialog &&
        createPortal(
          <div
            className="fixed inset-0 z-[3500] flex items-center justify-center p-4"
            style={{ backgroundColor: 'var(--overlay-bg)', backdropFilter: 'blur(6px)' }}
            onClick={() => handleClose(false)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="sc-confirm-title"
              aria-describedby={dialog.text ? 'sc-confirm-desc' : undefined}
              className="w-full max-w-[400px] rounded-[22px] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.34)] border animate-modalIn text-center"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-glass)',
                color: 'var(--text-main)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl"
                style={{ background: activeIcon.bg, color: activeIcon.color }}
                aria-hidden="true"
              >
                <i className={`fa-solid ${activeIcon.icon}`} />
              </div>
              {dialog.title && (
                <h3
                  id="sc-confirm-title"
                  className="text-lg font-extrabold mb-2"
                  style={{ color: 'var(--text-main)' }}
                >
                  {dialog.title}
                </h3>
              )}
              {dialog.text && (
                <p
                  id="sc-confirm-desc"
                  className="text-sm mb-6 leading-relaxed"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {dialog.text}
                </p>
              )}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
                {dialog.showCancel && (
                  <button
                    type="button"
                    onClick={() => handleClose(false)}
                    className="sc-btn-secondary px-5 py-2.5 min-h-[42px] text-sm"
                  >
                    {dialog.cancelText}
                  </button>
                )}
                <button
                  ref={confirmBtnRef}
                  type="button"
                  onClick={() => handleClose(true)}
                  className="px-6 py-2.5 min-h-[42px] rounded-xl font-bold text-sm text-white cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    background: dialog.danger ? '#dc2626' : '#0066ff',
                  }}
                >
                  {dialog.confirmText}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </ConfirmContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider');
  return ctx;
}
