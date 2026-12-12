import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const IconWarn = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 9v4M12 17h.01" />
    <path d="M10.3 3.9L2.4 17.5A2 2 0 004.1 20.5h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
  </svg>
);
const IconQuestion = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 014.9.7c0 1.7-2.4 2.3-2.4 3.8M12 17h.01" />
  </svg>
);

function Dialog({ title, message, confirmText, cancelText, danger, onDone }) {
  const [closing, setClosing] = useState(false);
  const confirmRef = useRef(null);

  const close = (result) => {
    setClosing(true);
    setTimeout(() => onDone(result), 160);
  };

  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`confirm-backdrop${closing ? ' closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
      <div className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className={`confirm-icon${danger ? ' danger' : ''}`}>{danger ? <IconWarn /> : <IconQuestion />}</div>
        <h2 id="confirm-title">{title}</h2>
        {message && <p className="confirm-message">{message}</p>}
        <div className="confirm-actions">
          <button type="button" className="btn btn-ghost" onClick={() => close(false)}>
            {cancelText}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={danger ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={() => close(true)}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

// Pengganti window.confirm dengan tampilan custom.
// Pemakaian: if (!(await confirmDialog({ title: 'Hapus?', danger: true }))) return;
export function confirmDialog({ title, message = '', confirmText = 'Ya', cancelText = 'Batal', danger = false }) {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const done = (result) => {
      document.body.style.overflow = prevOverflow;
      root.unmount();
      host.remove();
      resolve(result);
    };
    root.render(
      <Dialog title={title} message={message} confirmText={confirmText} cancelText={cancelText} danger={danger} onDone={done} />
    );
  });
}
