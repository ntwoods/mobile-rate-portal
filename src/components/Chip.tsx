import type { PropsWithChildren } from 'react';
import styles from './Chip.module.css';

interface ChipProps extends PropsWithChildren {
  selected?: boolean;
  onClick?: () => void;
}

export function Chip({ selected, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      className={`${styles.root} ${selected ? styles.selected : ''}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
