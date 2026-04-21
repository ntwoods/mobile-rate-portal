import styles from './SegmentedControl.module.css';

interface SegmentItem<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  items: SegmentItem<T>[];
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ value, items, onChange }: SegmentedControlProps<T>) {
  return (
    <div className={styles.root}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          className={`${styles.item} ${value === item.value ? styles.active : ''}`}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
