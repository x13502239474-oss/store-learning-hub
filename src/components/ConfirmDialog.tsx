import { useEffect } from 'react'
import { Icon, type IconName } from './Icon'

export function ConfirmDialog({
  open,
  title,
  message,
  confirmText = '确认删除',
  cancelText = '取消',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onCancel])

  if (!open) return null

  return (
    <div
      className="modal-mask"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => {
        if (!loading) onCancel()
      }}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className={`modal-icon ${danger ? 'modal-icon--danger' : ''}`}>
          <Icon name={danger ? 'trash' : 'alert'} size={22} />
        </div>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={loading}>
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? '处理中…' : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

export function EmptyState({
  icon = 'book',
  title,
  description,
  action,
}: {
  icon?: IconName
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export function FeedSkeleton() {
  return (
    <div className="post-grid" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div className="post-card post-card--grid skeleton-card" key={i}>
          <div className="skeleton skeleton-cover" />
          <div className="post-card-body">
            <div className="skeleton skeleton-line" style={{ width: '82%' }} />
            <div className="skeleton skeleton-line" style={{ width: '96%' }} />
            <div className="skeleton skeleton-line" style={{ width: '60%' }} />
          </div>
        </div>
      ))}
    </div>
  )
}
