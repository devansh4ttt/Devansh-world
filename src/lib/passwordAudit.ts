export interface PasswordAuditReport {
  length: number;
  poolSize: number;
  keyspaceBits: number;
  shannonBits: number;
  rating: 'WEAK' | 'FAIR' | 'STRONG' | 'RESILIENT';
  crackEstimate: string;
  flags: string[];
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds > 3.15576e16) return '1B+ years';
  if (seconds < 0.001) return 'Instant (< 1ms)';
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  if (seconds < 60) return `${seconds.toFixed(1)} sec`;
  const mins = seconds / 60;
  if (mins < 60) return `${mins.toFixed(1)} min`;
  const hrs = mins / 60;
  if (hrs < 24) return `${hrs.toFixed(1)} hours`;
  const days = hrs / 24;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365.25;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1e6) return `${(years / 1000).toFixed(1)}K years`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)}M years`;
  return `${(years / 1e9).toFixed(1)}B years`;
}

export function auditPassword(secret: string): PasswordAuditReport {
  const len = secret.length;
  let pool = 0;
  if (/[a-z]/.test(secret)) pool += 26;
  if (/[A-Z]/.test(secret)) pool += 26;
  if (/[0-9]/.test(secret)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(secret)) pool += 33;
  pool = Math.max(pool, 1);

  /* Classic keyspace entropy: L * log2(N) */
  const keyspaceBits = len * Math.log2(pool);

  /* Real Shannon entropy across character frequencies */
  const freq = new Map<string, number>();
  for (let i = 0; i < len; i++) {
    const ch = secret[i];
    freq.set(ch, (freq.get(ch) || 0) + 1);
  }
  let h = 0;
  freq.forEach((count) => {
    const p = count / Math.max(1, len);
    h -= p * Math.log2(p);
  });
  const shannonBits = h * len;

  const flags: string[] = [];
  if (len < 10) flags.push('Short length (aim for 12+ chars)');
  if (pool <= 36) flags.push('Limited charset (mix upper, digits & symbols)');
  if (/(.)\1{2,}/.test(secret)) flags.push('Repeated character run detected');
  if (/(012|123|234|345|456|567|678|789|abc|qwerty|password|admin)/i.test(secret)) {
    flags.push('Predictable sequence or dictionary pattern');
  }

  /* Penalize effective entropy slightly when predictable flags are present */
  const effectiveBits = Math.max(
    0,
    Math.min(keyspaceBits, shannonBits * 1.35) - flags.length * 8
  );

  /* Offline fast-hash GPU cluster baseline: 10^10 guesses/second (average half keyspace) */
  const avgGuesses = Math.pow(2, Math.min(effectiveBits, 120)) / 2;
  const crackEstimate = formatDuration(avgGuesses / 1e10);

  let rating: PasswordAuditReport['rating'] = 'WEAK';
  if (effectiveBits >= 72 && flags.length === 0) rating = 'RESILIENT';
  else if (effectiveBits >= 54) rating = 'STRONG';
  else if (effectiveBits >= 36) rating = 'FAIR';

  return {
    length: len,
    poolSize: pool,
    keyspaceBits: Math.round(keyspaceBits * 10) / 10,
    shannonBits: Math.round(shannonBits * 10) / 10,
    rating,
    crackEstimate,
    flags,
  };
}
