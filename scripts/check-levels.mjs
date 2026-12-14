// Sanity-checks the ASCII level maps: slot counts vs content lists, spawn/exit
// presence, and prints each map so layouts can be eyeballed.
// Usage: node scripts/check-levels.mjs [--print]
import { STAGES } from '../docs/js/data/stages.js';

const print = process.argv.includes('--print');
let failed = false;
for (const st of STAGES) {
  const flat = st.map.join('\n');
  const count = (ch) => [...flat].filter((c) => c === ch).length;
  const checks = [
    ['skills (s)', count('s'), st.skills.length],
    ['terminals (T)', count('T'), st.terminals.length],
    ['npcs (N)', count('N'), st.npcs.length],
    ['signs (i)', count('i'), st.signs.length],
    ['player (P)', count('P'), 1],
    ['exit (E)', count('E'), 1],
    ['boss arena (B)', count('B'), st.boss ? 1 : 0],
  ];
  const widths = new Set(st.map.map((r) => r.length));
  const problems = checks.filter(([, a, b]) => a !== b).map(([n, a, b]) => `${n}: map has ${a}, expected ${b}`);
  if (widths.size !== 1) problems.push(`ragged rows: ${[...widths].join(', ')}`);
  console.log(`${problems.length ? '✗' : '✓'} ${st.id.padEnd(7)} ${st.map[0].length} cols · ${count('b') + count('f') + count('t')} enemies${problems.length ? '\n   ' + problems.join('\n   ') : ''}`);
  if (problems.length) failed = true;
  if (print) {
    const ruler = Array.from({ length: st.map[0].length }, (_, i) => (i % 10 === 0 ? String((i / 10) % 10) : ' ')).join('');
    console.log('    ' + ruler);
    st.map.forEach((r, i) => console.log(String(i).padStart(3) + ' ' + r));
  }
}
process.exit(failed ? 1 : 0);
