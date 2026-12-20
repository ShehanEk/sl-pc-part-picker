'use client'

import { useEffect, useRef } from 'react'

/**
 * One filter as a dropdown chip, for the builder: "Brand ▾" opens a checklist.
 *
 * A row of chips stays one line however many values a filter has (a GPU step
 * can list 20+ chipsets), where the category pages' button walls would push
 * the parts off screen. On a phone the checklist opens as a bottom sheet.
 */
export function FilterMenu({
  label,
  values,
  counts,
  picked,
  open,
  note,
  onOpen,
  onClose,
  onToggle,
}: {
  label: string
  values: string[]
  counts: Record<string, number>
  picked: Set<string>
  open: boolean
  note?: string
  onOpen: () => void
  onClose: () => void
  onToggle: (value: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const active = picked.size > 0

  return (
    <div ref={ref} className="relative flex-none">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={open ? onClose : onOpen}
        className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] transition sm:rounded-[12px] ${
          active
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-strong)]'
            : 'border-[rgb(30_50_100/12%)] bg-white font-medium text-ink-2 hover:border-[var(--accent-soft-border)]'
        }`}
      >
        {label}
        {active && <span>· {picked.size}</span>}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <>
          {/* Phone only: dims the page behind the bottom sheet. */}
          <div className="fixed inset-0 z-40 bg-[rgb(20_30_60/35%)] sm:hidden" onClick={onClose} aria-hidden />
          <div
            role="dialog"
            aria-label={label}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[70vh] flex-col rounded-t-[20px] bg-white p-4 pb-6 shadow-[0_-12px_40px_-12px_rgb(35_55_110/35%)] sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-1.5 sm:max-h-none sm:w-64 sm:rounded-[14px] sm:border sm:border-[rgb(30_50_100/12%)] sm:p-2 sm:shadow-[0_16px_40px_-12px_rgb(35_55_110/35%)]"
          >
            <p className="eyebrow mb-2 px-1 text-[11px] sm:hidden">{label}</p>
            <div className="flex min-h-0 flex-col gap-0.5 overflow-y-auto sm:max-h-[280px]">
              {values.map((value) => {
                const on = picked.has(value)
                return (
                  <label
                    key={value}
                    className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[8px] px-3 text-[14px] sm:min-h-10 ${
                      on ? 'bg-[var(--accent-soft)]' : 'hover:bg-[rgb(30_50_100/4%)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => onToggle(value)}
                      className="h-[18px] w-[18px] flex-none accent-[var(--accent)]"
                    />
                    <span className="flex-1">{value}</span>
                    <span className="mono text-[12px] text-ink-3">{counts[value] ?? 0}</span>
                  </label>
                )
              })}
            </div>
            {note && <p className="mt-2 px-1 text-[12px] text-ink-3">{note}</p>}
            <button
              type="button"
              onClick={onClose}
              className="mt-3 min-h-11 rounded-[var(--radius-sm)] bg-[var(--accent)] text-[14px] font-semibold text-white sm:hidden"
            >
              Done
            </button>
          </div>
        </>
      )}
    </div>
  )
}
