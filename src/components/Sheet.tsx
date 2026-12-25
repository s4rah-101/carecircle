import { useEffect, useRef, type ReactNode } from 'react'
import { useT } from '../lib/language'

/** What opens when something on Home is opened. Escape, Close or a tap outside puts it away. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    if (!element.open) element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="sheet text-left m-auto max-h-[88dvh] w-[min(44rem,100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-3xl border border-line bg-solid p-0 text-ink max-sm:mb-3"
    >
      <div className="p-4 sm:p-6">
        <div className="mb-3 flex justify-end">
          <button onClick={onClose} className="min-h-11 rounded-full border border-line bg-panel-strong px-5 font-semibold transition hover:brightness-125 active:scale-95">{t('close')}</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
