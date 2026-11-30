// Génère docs/VOIX-A-ENREGISTRER.md (lancé par `npm run voix:liste`).
import { writeFileSync } from 'node:fs';
import { voiceDoc } from '../src/audio/voiceScript';

writeFileSync('docs/VOIX-A-ENREGISTRER.md', voiceDoc());
process.stdout.write('docs/VOIX-A-ENREGISTRER.md mis à jour\n');
