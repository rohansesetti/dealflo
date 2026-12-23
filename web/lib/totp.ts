import 'server-only';
// Authenticator-app codes (RFC 6238: 6 digits, 30 seconds, SHA-1), which every authenticator app supports.
import { createHmac, randomBytes, createHash, timingSafeEqual } from 'node:crypto';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(buf: Buffer): string {
  let bits = 0, val = 0, out = '';
  for (const b of buf) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
export function unbase32(s: string): Buffer {
  const clean = s.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, val = 0; const out: number[] = [];
  for (const c of clean) { val = (val << 5) | B32.indexOf(c); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}
export const newSecret = () => base32(randomBytes(20));

export function codeAt(secret: string, step: number): string {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', unbase32(secret)).update(msg).digest();
  const o = h[h.length - 1]! & 15;
  const n = ((h[o]! & 127) << 24) | (h[o + 1]! << 16) | (h[o + 2]! << 8) | h[o + 3]!;
  return String(n % 1_000_000).padStart(6, '0');
}
export const stepNow = (t = Date.now()) => Math.floor(t / 30_000);

/** The time step the code belongs to (one step either side allowed for clock drift), or null. A step at or before lastStep is refused, so a code works once. */
export function checkCode(secret: string, code: string, lastStep = -1, t = Date.now()): number | null {
  const c = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(c)) return null;
  const now = stepNow(t);
  for (const s of [now - 1, now, now + 1]) {
    if (s <= lastStep) continue;
    const want = Buffer.from(codeAt(secret, s)), got = Buffer.from(c);
    if (timingSafeEqual(want, got)) return s;
  }
  return null;
}
export const otpauth = (email: string, secret: string) => `otpauth://totp/${encodeURIComponent('Dealflo:' + email)}?secret=${secret}&issuer=Dealflo&digits=6&period=30`;

/** Ten single-use recovery codes, like 4f7k-9qm2. Returns the codes to show once, and the hashes to keep. */
export function recoveryCodes(): { codes: string[]; hashes: string[] } {
  const codes = [...Array(10)].map(() => { const s = base32(randomBytes(5)).toLowerCase(); return `${s.slice(0, 4)}-${s.slice(4, 8)}`; });
  return { codes, hashes: codes.map(hashRecovery) };
}
export const hashRecovery = (c: string) => createHash('sha256').update('dealflo-recovery:' + c.toLowerCase().replace(/[^a-z0-9]/g, '')).digest('hex');
