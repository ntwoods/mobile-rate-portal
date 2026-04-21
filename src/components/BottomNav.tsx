import type { AppTab } from '../store/portalStore';
import styles from './BottomNav.module.css';

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
}

const TABS: Array<{ key: AppTab; label: string }> = [
  { key: 'home', label: 'Rates' },
  { key: 'editor', label: 'Editor' },
  { key: 'review', label: 'Review' },
  { key: 'snapshots', label: 'Saved' },
  { key: 'history', label: 'History' },
  { key: 'profile', label: 'Profile' }
];

export function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <nav className={styles.root}>
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          className={`${styles.item} ${active === tab.key ? styles.active : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
