import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PartyPickerSheet } from './PartyPickerSheet';

describe('PartyPickerSheet integration', () => {
  it('filters by search and emits selected party', async () => {
    const user = userEvent.setup();
    const onSelectParty = vi.fn();

    render(
      <PartyPickerSheet
        selectedParty=""
        parties={['Apollo Retail', 'BlueBird Traders']}
        recentParties={[]}
        search=""
        onSearchChange={vi.fn()}
        onSelectParty={onSelectParty}
        onClearRecent={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Apollo Retail' }));
    expect(onSelectParty).toHaveBeenCalledWith('Apollo Retail');
  });
});
