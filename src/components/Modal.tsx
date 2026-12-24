'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Hộp thoại dùng <dialog> gốc: tự khóa tiêu điểm và đóng bằng phím Esc. */
export default function Modal({
  label, onClose, children, className = '', locked = false,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        // Sự kiện cancel của ô chọn file cũng nổi lên đây, chỉ xử lý của chính dialog
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (!locked) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
      className={`m-auto overscroll-contain ${className}`}
    >
      {children}
    </dialog>
  );
}

export function CloseButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label="Đóng"
      onClick={onClick}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
        <path d="M5 5l14 14M19 5L5 19" />
      </svg>
    </button>
  );
}
