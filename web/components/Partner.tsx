import { existsSync } from 'node:fs';
import { join } from 'node:path';

// SeedLegals' own logo files go in public/partners, exactly as they supply them:
//   seedlegals.svg (or .png) for white backgrounds, seedlegals-white.svg (or .png) for navy.
// Until a file is there, their name shows as text. Don't redraw or recolour the logo.
const find = (name: string) => ['svg', 'png'].map((x) => `partners/${name}.${x}`).find((f) => existsSync(join(process.cwd(), 'public', f)));

export function Partner({ onNavy }: { onNavy?: boolean }) {
  const file = find(onNavy ? 'seedlegals-white' : 'seedlegals');
  // eslint-disable-next-line @next/next/no-img-element
  return file ? <img className="H-plogo" src={`/${file}`} alt="SeedLegals" /> : <b>SeedLegals</b>;
}
