import type { ReactNode } from 'react';
import styles from './ActionBar.module.css';

interface ActionBarProps {
  left: ReactNode;
  right: ReactNode;
}

export function ActionBar({ left, right }: ActionBarProps) {
  return (
    <div className={styles.root}>
      <div className={styles.left}>{left}</div>
      <div className={styles.right}>{right}</div>
    </div>
  );
}
