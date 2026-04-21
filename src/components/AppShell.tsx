import type { PropsWithChildren, ReactNode } from 'react';
import styles from './AppShell.module.css';

interface AppShellProps extends PropsWithChildren {
  topBar: ReactNode;
  bottomNav: ReactNode;
  stickyFooter?: ReactNode;
}

export function AppShell({ topBar, bottomNav, stickyFooter, children }: AppShellProps) {
  return (
    <div className={styles.root}>
      <header className={styles.top}>{topBar}</header>
      <main className={styles.main}>{children}</main>
      {stickyFooter ? <div className={styles.sticky}>{stickyFooter}</div> : null}
      <footer className={styles.bottom}>{bottomNav}</footer>
    </div>
  );
}
