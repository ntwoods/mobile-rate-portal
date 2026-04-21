import { Chip } from '../components';
import styles from './ConditionSheet.module.css';

interface OptionItem {
  value: string;
  label: string;
}

interface ConditionSheetProps {
  title: string;
  options: OptionItem[];
  selected: string;
  onSelect: (value: string) => void;
}

export function ConditionSheet({ title, options, selected, onSelect }: ConditionSheetProps) {
  return (
    <section className={styles.root}>
      <h4 className={styles.title}>{title}</h4>
      <div className={styles.options}>
        {options.map((option) => (
          <Chip
            key={option.value}
            selected={selected === option.value}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </Chip>
        ))}
      </div>
    </section>
  );
}
