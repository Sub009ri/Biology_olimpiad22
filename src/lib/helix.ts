export interface HelixOptions {
  width: number;
  height: number;
  phase: number;
  period?: number;
  pad?: number;
}

export function strandX(y: number, o: HelixOptions, offset: number): number {
  const period = o.period ?? 140;
  const amp = o.width / 2 - (o.pad ?? 6);
  return o.width / 2 + amp * Math.sin((y / period) * 2 * Math.PI + o.phase + offset);
}

export function strandPath(o: HelixOptions, offset: number, step = 8): string {
  const parts: string[] = [];
  for (let y = 0; y < o.height; y += step) {
    parts.push(`${parts.length ? 'L' : 'M'}${strandX(y, o, offset).toFixed(1)} ${y.toFixed(1)}`);
  }
  parts.push(`L${strandX(o.height, o, offset).toFixed(1)} ${o.height.toFixed(1)}`);
  return parts.join(' ');
}

export function rungs(o: HelixOptions, spacing = 28) {
  const period = o.period ?? 140;
  const out: { y: number; x1: number; x2: number; depth: number }[] = [];
  for (let y = spacing / 2; y < o.height; y += spacing) {
    out.push({
      y,
      x1: strandX(y, o, 0),
      x2: strandX(y, o, Math.PI),
      depth: Math.abs(Math.cos((y / period) * 2 * Math.PI + o.phase)),
    });
  }
  return out;
}
