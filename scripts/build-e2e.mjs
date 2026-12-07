// Build pour les parcours Playwright : clé de déblocage d'essai et page de
// paiement factice, pour tester l'achat de bout en bout sans la vraie clé privée.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { publique } = JSON.parse(readFileSync('e2e/fixtures/cle-essai.json', 'utf8'));
const r = spawnSync('npm', ['run', 'build'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, VITE_CLE_PUBLIQUE_ESSAI: JSON.stringify(publique), VITE_ACHAT_URL: 'https://exemple.test/acheter-plume' },
});
process.exit(r.status ?? 1);
