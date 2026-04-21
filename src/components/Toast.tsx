import { useEffect } from 'react';
import styles from './Toast.module.css';

interface ToastProps {
  open: boolean;
  type: 'success' | 'error' | 'info';
  message: string;
  onClose: () => void;
  durationMs?: number;
}

export function Toast({ open, type, message, onClose, durationMs = 3400 }: ToastProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = window.setTimeout(() => onClose(), durationMs);
    return () => window.clearTimeout(timer);
  }, [open, onClose, durationMs]);

  return (
    <div className={`${styles.root} ${open ? styles.open : ''}`} aria-live="polite" role="status">
      <div className={`${styles.toast} ${styles[type]}`}>
        <p>{message}</p>
        <button type="button" onClick={onClose} aria-label="Close notification">Close</button>
      </div>
    </div>
  );
}
