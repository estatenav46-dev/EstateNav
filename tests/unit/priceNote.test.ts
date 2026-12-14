import { describe, expect, it } from 'vitest';
import { shortPriceNote } from '@/lib/property';

describe('shortPriceNote', () => {
  it.each([
    ['', ''],
    ['Price = plot sale value at ₹10,500 per sq.ft. All-inclusive = sale value + additional expenses, maintenance, corpus, club membership, legal and 18% GST on other', '+ GST & other charges'],
    ['+ GST, registration and other charges', '+ GST & other charges'],
    ['All-inclusive', 'All-inclusive price'],
    ['Inclusive of car park and clubhouse', 'All-inclusive price'],
    ['Onwards', 'Onwards'],
    ['Launch price for the first 50 bookings only', 'Launch price for the…'],
  ])('%s → %s', (note, short) => {
    expect(shortPriceNote(note)).toBe(short);
  });

  it('never runs past five words', () => {
    for (const note of ['A very long note about the base price of this tower and its views', 'Base price, floor rise extra']) {
      expect(shortPriceNote(note).replace('…', '').split(' ').length).toBeLessThanOrEqual(5);
    }
  });
});
