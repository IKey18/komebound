'use client';

import { ReactNode, useEffect, useRef } from 'react';
import Icon from './Icon';

interface Props {
  title: string;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
  footer?: (close: () => void) => ReactNode;
}

/**
 * A panel that slides over the bottom of a small screen. Built on a native modal dialog, which
 * brings the focus trap, Esc and the return of focus. Render it only while it is open.
 */
export default function Sheet({ title, onClose, children, footer }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    ref.current?.showModal();
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = '';
    };
  }, []);

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="no-print fixed inset-x-0 bottom-0 top-auto m-0 mx-auto w-full max-w-lg rounded-t-lg bg-paper p-0 text-ink shadow-overlay backdrop:bg-forest/60"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line py-2 pl-5 pr-3">
          <h2 id="sheet-title" className="text-base font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="閉じる"
            className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-sunken"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-5">{children(close)}</div>
        {footer && <div className="flex items-center gap-3 border-t border-line px-5 py-3">{footer(close)}</div>}
      </div>
    </dialog>
  );
}
