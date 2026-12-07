import { useEffect, useRef } from 'react'

export function Loading({ label = 'Učitavanje…' }) {
  return (
    <div className="state" role="status">
      <div className="spinner" />
      {label}
    </div>
  )
}

export function Empty({ title = 'Nema podataka', children }) {
  return (
    <div className="state">
      <strong>{title}</strong>
      {children}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state" role="alert">
      <strong>Došlo je do greške</strong>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-outline btn-sm" onClick={onRetry}>
          Pokušaj ponovo
        </button>
      )}
    </div>
  )
}

export function Notice({ kind = 'info', children }) {
  const cls = { error: 'notice-error', ok: 'notice-ok', warn: 'notice-warn', info: '' }[kind]
  return (
    <div className={`notice ${cls}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

export function Field({ label, error, hint, children, id }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && (
        <span className="error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </div>
  )
}

export function Modal({ title, onClose, children, labelledBy = 'modal-title' }) {
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    const previous = document.activeElement
    const node = ref.current
    const focusable = () => node.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    focusable()[0]?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') onCloseRef.current()
      if (event.key === 'Tab') {
        const items = [...focusable()].filter((el) => !el.disabled)
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        <h2 id={labelledBy}>{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({ title, message, confirmLabel = 'Potvrdi', danger, onConfirm, onCancel, busy }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p>{message}</p>
      <div className="modal-actions">
        <button className="btn btn-outline" onClick={onCancel}>
          Otkaži
        </button>
        <button className={`btn ${danger ? 'btn-danger' : ''}`} onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export const Badge = ({ kind = '', children }) => <span className={`badge ${kind ? `badge-${kind}` : ''}`}>{children}</span>

export function Icon({ name, size = 22 }) {
  const paths = {
    pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Zm0-9a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z',
    calendar: 'M7 2v3M17 2v3M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
    flag: 'M5 22V3m0 1h13l-2.5 4.5L18 13H5',
    clock: 'M12 7v5l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z'
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · BeoStride` : 'BeoStride Beogradski maraton'
  }, [title])
}
