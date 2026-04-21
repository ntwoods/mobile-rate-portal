import type { PropsWithChildren } from 'react';
import styles from './BottomSheet.module.css';

interface BottomSheetProps extends PropsWithChildren {
  open: boolean;
  title: string;
  onClose: () => void;
}

export function BottomSheet({ open, title, onClose, children }: BottomSheetProps) {
  if (!open) {
    return null;
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <button className={styles.scrim} aria-label="Close" type="button" onClick={onClose} />
      <section className={styles.sheet}>
        <header className={styles.head}>
          <h3>{title}</h3>
          <button type="button" onClick={onClose}>Close</button>
        </header>
        <div className={styles.body}>{children}</div>
      </section>
    </div>
  );
}
