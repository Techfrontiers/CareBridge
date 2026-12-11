import { describe, expect, it } from 'vitest';
import { AAC_TILES, getNextScanIndex } from '../src/domain/aacScanner';

describe('aacScanner', () => {
  it('advances scan index cyclically when scanning and not talking', () => {
    expect(getNextScanIndex(0, AAC_TILES.length, false, true)).toBe(1);
    expect(getNextScanIndex(AAC_TILES.length - 1, AAC_TILES.length, false, true)).toBe(0);
  });

  it('freezes scan advancement while user is talking', () => {
    expect(getNextScanIndex(3, AAC_TILES.length, true, true)).toBe(3);
  });

  it('does not advance when scanning is paused', () => {
    expect(getNextScanIndex(2, AAC_TILES.length, false, false)).toBe(2);
  });
});
