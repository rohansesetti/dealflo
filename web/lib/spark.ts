/** Shape of the small trend line on deal cards. The curve passes through every real figure and never overshoots one; zero is the bottom edge. */
export const SPARK = { w: 84, h: 24, pad: 4 };

export function sparkPath(values: number[]): { line: string; area: string; end: [number, number] } {
  const { w, h, pad } = SPARK, max = Math.max(...values) || 1, n = values.length;
  const x = values.map((_, i) => pad + (i / (n - 1)) * (w - pad * 2));
  const y = values.map((v) => h - 1 - (Math.max(v, 0) / max) * (h - 1 - pad));
  const step = x[1]! - x[0]!;
  const slope = y.slice(1).map((v, i) => (v - y[i]!) / step);
  const tan = y.map((_, i) => {
    const a = slope[i - 1], b = slope[i];
    if (a === undefined) return b!;
    if (b === undefined) return a;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const f = (v: number) => v.toFixed(1);
  let line = `M${f(x[0]!)} ${f(y[0]!)}`;
  for (let i = 1; i < n; i++) line += `C${f(x[i - 1]! + step / 3)} ${f(y[i - 1]! + (tan[i - 1]! * step) / 3)} ${f(x[i]! - step / 3)} ${f(y[i]! - (tan[i]! * step) / 3)} ${f(x[i]!)} ${f(y[i]!)}`;
  return { line, area: `${line}V${h}H${f(x[0]!)}Z`, end: [x[n - 1]!, y[n - 1]!] };
}
