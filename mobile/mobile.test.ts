/**
 * Appli Android et fiche Google Play de Plume : ce que Google vérifie (fiche, confidentialité,
 * programme Familles) et ce qui casserait une mise à jour (identifiant, version, achat).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { verifierFiche } from './play-fiche.mjs';

const lire = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const config = JSON.parse(lire('capacitor.config.json')) as { appId: string; appName: string; webDir: string };
const pkg = JSON.parse(lire('package.json')) as { version: string };
const FICHE = new URL('../fastlane/metadata/android', import.meta.url).pathname;

describe('identité de l’appli', () => {
  it('garde le même identifiant partout (changer = nouvelle appli sur Google Play)', () => {
    expect(config.appId).toBe('dev.kevin.kevlire');
    expect(lire('android/app/build.gradle')).toContain('applicationId "dev.kevin.kevlire"');
    expect(lire('android/app/src/main/res/values/strings.xml')).toContain('<string name="app_name">Plume</string>');
    expect(config.webDir).toBe('dist');
  });

  it('tire versionName et versionCode de package.json (1.2.3 → 10203)', () => {
    const gradle = lire('android/app/build.gradle');
    expect(gradle).toContain("rootProject.file('../package.json')");
    expect(gradle).toContain('semver[0] * 10000 + semver[1] * 100 + semver[2]');
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe('programme Familles (appli pour enfants)', () => {
  const manifeste = lire('android/app/src/main/AndroidManifest.xml');
  it('retire l’identifiant publicitaire, même ajouté par une bibliothèque', () => {
    expect(manifeste).toMatch(/com\.google\.android\.gms\.permission\.AD_ID" tools:node="remove"/);
  });
  it('ne demande que la connexion (Google Play) comme permission', () => {
    const permissions = [...manifeste.matchAll(/<uses-permission android:name="([^"]+)"(?! tools:node="remove")/g)].map((m) => m[1]);
    expect(permissions).toEqual(['android.permission.INTERNET']);
  });
  it('n’embarque aucune bibliothèque de publicité ni de mesure d’audience', () => {
    const deps = lire('android/app/build.gradle') + lire('package.json');
    expect(deps).not.toMatch(/admob|play-services-ads|firebase|analytics|appsflyer|adjust|facebook/i);
  });
});

describe('achat de la version complète', () => {
  const plugin = lire('android/app/src/main/java/dev/kevin/kevlire/PlumeAchatsPlugin.java');
  it('expose le pont PlumeAchats et ses trois méthodes', () => {
    expect(plugin).toContain('@CapacitorPlugin(name = "PlumeAchats")');
    for (const m of ['prix', 'acheter', 'restaurer']) expect(plugin).toMatch(new RegExp(`@PluginMethod\\s+public void ${m}\\(PluginCall call\\)`));
    expect(lire('android/app/src/main/java/dev/kevin/kevlire/MainActivity.java')).toContain('registerPlugin(PlumeAchatsPlugin.class)');
  });
  it('vend un seul produit, « version_complete », et reconnaît chaque achat', () => {
    expect(plugin).toContain('PRODUIT = "version_complete"');
    expect(plugin).toContain('acknowledgePurchase');
    expect(lire('android/app/build.gradle')).toMatch(/com\.android\.billingclient:billing:8\.\d+\.\d+/);
  });
});

describe('fiche Google Play', () => {
  it('respecte les règles de la Play Console (longueurs, images, notes de version)', () => {
    const [a, b, c] = pkg.version.split('.').map(Number) as [number, number, number];
    const { erreurs } = verifierFiche(FICHE, a * 10000 + b * 100 + c);
    expect(erreurs).toEqual([]);
  });
  it('a de 2 à 8 captures téléphone, une icône et une bannière', () => {
    const images = `${FICHE}/fr-FR/images`;
    expect(readdirSync(`${images}/phoneScreenshots`).length).toBeGreaterThanOrEqual(2);
    expect(existsSync(`${images}/icon.png`) && existsSync(`${images}/featureGraphic.jpg`)).toBe(true);
  });
  it('annonce honnêtement le contenu gratuit et l’achat unique', () => {
    const texte = readFileSync(`${FICHE}/fr-FR/full_description.txt`, 'utf8');
    expect(texte).toContain('Aucune publicité');
    expect(texte).toMatch(/achat unique/);
    expect(texte).toMatch(/sans abonnement/);
  });
});

describe('politique de confidentialité', () => {
  const page = lire('public/confidentialite.html');
  it('nomme l’appli, l’éditeur et un contact', () => {
    expect(page).toContain('Plume');
    expect(page).toContain('Kevin Creations');
    expect(page).toContain('mailto:kevin-creations-contact@googlegroups.com');
    expect(page).not.toMatch(/kevlegende|kevblast/i);
  });
  it('couvre les enfants, l’achat par Google Play et l’absence de publicité', () => {
    expect(page).toMatch(/programme Familles/);
    expect(page).toMatch(/géré par Google Play/);
    expect(page).toMatch(/aucune publicité/i);
  });
  it('est en français, lisible sur mobile, sans script ni ressource externe', () => {
    expect(page).toMatch(/<html lang="fr">/);
    expect(page).toContain('name="viewport"');
    expect(page).not.toMatch(/<script/i);
    expect(page).not.toMatch(/\b(?:src|href)="https?:/i);
  });
});

describe('icônes Android', () => {
  it('existent pour toutes les densités, en WebP, avec l’écran de démarrage', () => {
    for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
      for (const f of ['ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground']) {
        expect(existsSync(new URL(`../android/app/src/main/res/mipmap-${d}/${f}.webp`, import.meta.url)), `${d}/${f}`).toBe(true);
      }
      expect(existsSync(new URL(`../android/app/src/main/res/drawable-${d}/splash_icon.webp`, import.meta.url))).toBe(true);
    }
  });
});
