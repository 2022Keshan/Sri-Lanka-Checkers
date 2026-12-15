import type { Result } from './history';
export function statistics(rows: Result[]) {
  let wins = 0,
    losses = 0,
    draws = 0,
    ivory = 0,
    ebony = 0,
    current = 0,
    longest = 0,
    total = 0;
  for (const r of [...rows].reverse()) {
    total += r.duration;
    if (!r.winner) draws++;
    else if (r.winner === 'ivory') ivory++;
    else ebony++;
    if (r.computer && r.winner) {
      if (r.winner !== r.computer) {
        wins++;
        longest = Math.max(longest, ++current);
        continue;
      }
      losses++;
    }
    current = 0;
  }
  const played = rows.length;
  return {
    played,
    wins,
    losses,
    draws,
    ivory,
    ebony,
    current,
    longest,
    total,
    average: played ? total / played : 0,
    rate: played ? (100 * wins) / played : 0,
  };
}
