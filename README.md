# Lire avec Plume

J'apprends à lire avec Plume, la petite chouette : **les sons, les syllabes, les mots et de petites histoires**,
pour les enfants de 4 à 7 ans. Appli web installable (PWA), hors connexion, sans compte, sans publicité.

## Ce qu'il y a dedans

- **30 leçons, 33 graphèmes** dans l'ordre d'une méthode syllabique (a, i, o, u, e, é, l, m, r, s, f, ch, n, v, j,
  p, t, ou, d, b, c, on, an, g, oi, in, è/ê/ai, eu, au/eau, z), réparties en 5 mondes sur une carte.
- **7 types d'exercices** : découverte du son, « où entends-tu le son ? », trouve la lettre, fusion syllabique
  animée (l + a = la), lis le mot, construis le mot, écoute et trouve le mot.
- **Progression adaptative** (boîtes de Leitner) par son, syllabe et mot : nombre de choix qui augmente avec la
  maîtrise, lettres qui se ressemblent (b/d, p/q) opposées au bon moment, exercices ratés reproposés en fin de
  séance, **révision avec Plume** qui reprend ce qui est fragile à intervalles espacés.
- **17 histoires illustrées entièrement déchiffrables** : chaque mot n'utilise que des sons déjà appris (vérifié
  par les tests), mots-outils soulignés, lettres muettes grisées, lecture karaoké « Lis-moi la page ».
- **Voix française** (synthèse vocale du navigateur, la plus naturelle est choisie) avec sous-titres si l'appareil
  n'en a pas ; bruitages synthétisés (Web Audio, aucun fichier).
- **Album d'autocollants**, étoiles, objectif quotidien, série de jours.
- **Espace parents** protégé : progrès par son, minutes de la semaine, conseils, réglages (voix, vitesse,
  capitales, lettres muettes, objectif), plusieurs enfants, export / import de la sauvegarde.
- **Direction artistique « papier découpé »** : 94 illustrations, la mascotte en 6 poses, 10 décors, tout en SVG
  écrit à la main (voir `docs/DIRECTION-ARTISTIQUE.md`).

## La première minute, et ce qu’on a envie de montrer

- **Première syllabe dès l’ouverture** : avant tout formulaire, l’enfant touche « m » puis « a », Plume les
  assemble, et il lit « ma » lui-même. Le prénom vient après.
- **Bilan de la semaine** (espace parents, premier onglet) : minutes et tendance, jours à l’objectif, leçons
  travaillées, sons maîtrisés et à revoir, un conseil concret, et « Envoyer le bilan » (feuille de partage du
  téléphone, ou copie).
- **Diplômes** : un par monde terminé, dessiné à la volée (PNG 1080 × 1350 au prénom de l’enfant, sons appris,
  mention), à partager en un geste ou à enregistrer. Accessibles depuis l’album et la fin de séance.
- **Voix enregistrée** : déposer des fichiers audio dans `public/voix/` (noms donnés par
  `docs/VOIX-A-ENREGISTRER.md`) remplace la synthèse phrase par phrase ; le reste garde la synthèse.
  `npm run voix:liste` régénère la liste, le manifeste est produit à chaque build.

## Version gratuite et version complète

Les 8 premières leçons sont offertes ; la suite se débloque une fois pour toutes (14,99 €) depuis
l'espace parents, par un code vérifié hors ligne sur le web ou par un achat intégré sur Google Play.
Tout est expliqué dans [docs/VENTE.md](docs/VENTE.md).

## Technique

- Preact + TypeScript strict, Vite, PWA (Workbox) ; aucune dépendance d'exécution hormis Preact et les polices.
- `src/content` : graphèmes, lexique découpé à la main (notation `ch.a.(t)`), leçons, histoires, mots-outils.
- `src/domain` : moteur pur et testé (exercices, séances, maîtrise, progression, déchiffrabilité).
- `src/save` : sauvegarde versionnée (migrations), enveloppe avec somme de contrôle, copie de secours,
  validation réparatrice, gestion du stockage plein.
- `src/ui` : écrans, exercices, espace parents ; `src/styles` : jetons et feuilles par zone.
- Perf mobile : 37 Ko de JS gzip, illustrations SVG légères (< 3 Ko), budget vérifié par la CI.

```bash
npm install
npm run dev        # développement
npm run check      # types + lint + tests unitaires + build
npm run build:e2e && npm run e2e   # parcours Playwright (build avec la clé de déblocage d'essai)
npm run e2e        # parcours complet dans Chromium (tablette + mobile)
```

La CI bloque sur les types, le lint, les tests unitaires, le budget de poids et le parcours Playwright, puis
déploie sur GitHub Pages.
