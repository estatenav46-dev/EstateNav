import { describe, expect, it } from 'vitest';
import { ledgerRows } from '@/components/property/VerificationLedger';
import { seedProperties } from '@/lib/data/adapters/mock/seed';

const base = seedProperties[0];
const reraTick = (rera: typeof base.rera) => ledgerRows({ ...base, rera })[0].ok;

describe('RERA & approvals ticks', () => {
  it('ticks RERA whenever a number is on record, checked box or not', () => {
    expect(reraTick({ number: 'PRM/KA/RERA/1251/310/PR/210907/004299', verifyUrl: null, registered: false })).toBe(true);
    expect(reraTick({ number: 'PRM/KA/RERA/1251/310/PR/210907/004299', verifyUrl: null, registered: true })).toBe(true);
  });

  it('leaves RERA unticked without a number', () => {
    expect(reraTick({ number: null, verifyUrl: null, registered: true })).toBe(false);
    expect(reraTick({ number: '  ', verifyUrl: null, registered: false })).toBe(false);
  });
});
