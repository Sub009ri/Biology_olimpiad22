import { describe, expect, it } from 'vitest';
import { rungs, strandPath, strandX } from '../src/lib/helix';

const o = { width: 80, height: 400, phase: 0 };

describe('strandX', () => {
  it('stays inside the padded width', () => {
    for (let y = 0; y <= 400; y += 5) {
      const x = strandX(y, o, 0);
      expect(x).toBeGreaterThanOrEqual(6 - 1e-9);
      expect(x).toBeLessThanOrEqual(74 + 1e-9);
    }
  });
  it('mirrors the second strand around the center', () => {
    for (const y of [0, 33, 120, 399]) {
      expect(strandX(y, o, 0) + strandX(y, o, Math.PI)).toBeCloseTo(80, 6);
    }
  });
  it('shifts with phase', () => {
    expect(strandX(10, { ...o, phase: 1 }, 0)).not.toBeCloseTo(strandX(10, o, 0), 3);
  });
});

describe('strandPath', () => {
  it('starts with M at y=0 and ends at y=height', () => {
    const d = strandPath(o, 0);
    expect(d.startsWith('M40.0 0.0')).toBe(true);
    expect(d.trim().endsWith(' 400.0')).toBe(true);
  });
});

describe('rungs', () => {
  it('places rungs every spacing px between the strands', () => {
    const r = rungs(o);
    expect(r[0].y).toBe(14);
    expect(r[1].y - r[0].y).toBe(28);
    expect(r.every((x) => x.depth >= 0 && x.depth <= 1)).toBe(true);
    expect(r[0].x1).toBeCloseTo(strandX(14, o, 0), 6);
    expect(r[0].x2).toBeCloseTo(strandX(14, o, Math.PI), 6);
  });
});
