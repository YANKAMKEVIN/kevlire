import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: process.env.CHROME ?? undefined });
const p = await b.newPage({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
p.on('console', m => m.type()==='error' && console.log('ERR', m.text()));
p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.goto('http://localhost:4173/?e2e=1');
await p.waitForTimeout(800);
await p.screenshot({ path: '/tmp/claude-0/shots/a1.png' });
await p.fill('[data-testid=prenom]', 'Léa');
await p.click('[data-testid=avatar-chat]');
await p.screenshot({ path: '/tmp/claude-0/shots/a2.png' });
await p.click('[data-testid=creer]');
await p.waitForTimeout(800);
await p.screenshot({ path: '/tmp/claude-0/shots/a3.png' });
await p.click('[data-testid=etape-1]');
await p.waitForTimeout(800);
await p.screenshot({ path: '/tmp/claude-0/shots/a4.png' });
for (let i=0;i<20;i++){
  const s = p.locator('[data-testid=seance]');
  if (!(await s.count())) break;
  const type = await s.getAttribute('data-type'); const rep = await s.getAttribute('data-reponse');
  if (i<6) await p.screenshot({ path: `/tmp/claude-0/shots/b${i}.png` });
  if (type==='decouverte') await p.click('[data-testid=continuer]');
  else await p.click(`[data-testid=choix][data-choix="${rep}"]`);
  await p.waitForTimeout(1600);
}
await p.screenshot({ path: '/tmp/claude-0/shots/c1.png' });
await b.close();
