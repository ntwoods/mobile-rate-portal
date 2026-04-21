import { SearchInput } from './SearchInput';
import { EmptyState } from './EmptyState';
import styles from './PartyPickerSheet.module.css';

interface PartyPickerSheetProps {
  selectedParty: string;
  parties: string[];
  recentParties: string[];
  search: string;
  onSearchChange: (value: string) => void;
  onSelectParty: (partyName: string) => void;
  onClearRecent: () => void;
}

export function PartyPickerSheet(props: PartyPickerSheetProps) {
  const searchText = props.search.trim().toLowerCase();
  const filtered = props.parties.filter((party) => {
    if (!searchText) {
      return true;
    }
    return party.toLowerCase().includes(searchText);
  });

  return (
    <section className={styles.root}>
      <SearchInput
        value={props.search}
        onChange={props.onSearchChange}
        placeholder="Search party by name"
      />

      {props.recentParties.length > 0 ? (
        <div className={styles.recentBlock}>
          <div className={styles.recentHead}>
            <h4>Recent Parties</h4>
            <button type="button" onClick={props.onClearRecent}>Clear</button>
          </div>
          <div className={styles.recentList}>
            {props.recentParties.map((party) => (
              <button
                key={party}
                type="button"
                className={`${styles.partyBtn} ${props.selectedParty === party ? styles.active : ''}`}
                onClick={() => props.onSelectParty(party)}
              >
                {party}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState title="No Party Match" message="Try a different keyword or check active party master." />
      ) : (
        <div className={styles.partyList}>
          {filtered.map((party) => (
            <button
              key={party}
              type="button"
              className={`${styles.partyBtn} ${props.selectedParty === party ? styles.active : ''}`}
              onClick={() => props.onSelectParty(party)}
            >
              {party}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
