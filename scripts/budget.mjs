// Vérifie le poids du JavaScript livré (perf mobile) : échoue au-delà du budget.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET_JS = 60 * 1024;
const BUDGET_TOTAL = 900 * 1024;
const dir = 'dist/assets';
let js = 0;
let total = 0;
for (const f of readdirSync(dir)) {
  const size = gzipSync(readFileSync(`${dir}/${f}`)).length;
  total += size;
  if (f.endsWith('.js')) js += size;
}
console.log(`JS : ${(js / 1024).toFixed(1)} Ko gzip (budget ${BUDGET_JS / 1024})`);
console.log(`Total : ${(total / 1024).toFixed(1)} Ko gzip (budget ${BUDGET_TOTAL / 1024})`);
if (js > BUDGET_JS || total > BUDGET_TOTAL) {
  console.error('Budget de poids dépassé');
  process.exit(1);
}
