import { describe, expect, it } from 'vitest';
import { pixelRatio } from '../src/lib/exportImage';

describe('pixelRatio', () => {
  it('keeps the wanted size when it fits', () => {
    expect(pixelRatio(800, 600, 2)).toEqual({ ratio: 2, capped: false });
  });
  it('caps the long side at 8192 pixels', () => {
    expect(pixelRatio(10000, 100, 2)).toEqual({ ratio: 0.8192, capped: true });
  });
  it('caps the total at 16777216 pixels', () => {
    expect(pixelRatio(4096, 4096, 3)).toEqual({ ratio: 1, capped: true });
  });
});
