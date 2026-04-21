import type { PropsWithChildren } from 'react';
import styles from './StickyFooter.module.css';

export function StickyFooter({ children }: PropsWithChildren) {
  return <div className={styles.root}>{children}</div>;
}
