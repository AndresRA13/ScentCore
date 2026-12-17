import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function AccessibleModal({
  open,
  onClose,
  titleId,
  maxWidth = 'max-w-[580px]',
  children,
  zIndex = 'z-[2000]',
  transparentCard = false,
}) {
  const containerRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      const root = containerRef.current;
      if (!root) return;
      const focusable = root.querySelector(
        'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable) {
        focusable.focus();
      } else {
        root.focus();
      }
    }, 10);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndex} flex items-end sm:items-center justify-center p-0 sm:p-5`}
      style={{ backgroundColor: 'var(--overlay-bg)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} max-h-[92dvh] flex flex-col animate-modalIn outline-none ${
          transparentCard
            ? 'bg-transparent overflow-y-auto p-3 sm:p-0'
            : 'rounded-t-[24px] sm:rounded-[22px] border shadow-[0_24px_64px_rgba(0,0,0,0.34)] overflow-hidden'
        }`}
        style={
          transparentCard
            ? undefined
            : {
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-glass)',
              }
        }
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
