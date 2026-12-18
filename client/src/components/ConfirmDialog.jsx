import { useEffect } from 'react';

export default function ConfirmDialog({ title, children, confirmLabel = 'Delete', loading = false, onCancel, onConfirm }) {
  useEffect(() => {
    if (loading) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [loading, onCancel]);

  return (
    <div className="modal-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget && !loading) onCancel();
    }}>
      <section className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="modal-heading"><h2 id="confirm-title">{title}</h2></div>
        <p>{children}</p>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onCancel} disabled={loading}>Cancel</button>
          <button type="button" className="danger-button" onClick={onConfirm} disabled={loading}>{loading ? 'Deleting…' : confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
