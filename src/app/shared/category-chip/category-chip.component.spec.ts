import { CategoryChipComponent } from './category-chip.component';

describe('CategoryChipComponent', () => {
  it('mappa nage-waza su etichetta e pastello menta', () => {
    const c = new CategoryChipComponent();
    c.categoria = 'nage-waza';
    expect(c.label).toBe('Nage-waza');
    expect(c.color).toBe('var(--judo-mint-fg)');
    expect(c.bg).toBe('var(--judo-mint)');
  });
  it('mappa katame-waza su pastello pesca', () => {
    const c = new CategoryChipComponent();
    c.categoria = 'katame-waza';
    expect(c.label).toBe('Katame-waza');
    expect(c.color).toBe('var(--judo-peach-fg)');
    expect(c.bg).toBe('var(--judo-peach)');
  });
});
