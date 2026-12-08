# Publier Plume sur Google Play

Chaîne automatique, la même que pour les jeux de Kevin (Kevlegende, KevBlast) : chaque fusion
dans `main` construit l'AAB signé, le joue sur émulateur puis l'envoie en **piste interne**
Google Play avec la fiche du Store versionnée ici. Si ce `versionCode` est déjà sur Google Play,
rien n'est renvoyé : pour publier, monter la version dans `package.json`.

| Pièce | Rôle |
|---|---|
| `android/` | projet Capacitor : `MainActivity` (bouton retour, pause), `PlumeAchatsPlugin` (achat Google Play) |
| `src/native/` | côté web du pont natif : voix du téléphone, bouton retour, pause |
| `fastlane/metadata/android/fr-FR/` | fiche du Store : titre, descriptions, notes de version, icône, bannière, 6 captures |
| `fastlane/metadata/android/fr-FR/changelogs/<versionCode>.txt` | « Nouveautés » d'une version (500 car.) ; `default.txt` sinon. versionCode = 1.2.3 → 10203 |
| `fastlane/Fastfile` | `interne` : AAB → piste interne (fiche complète au premier envoi) ; `fiche` : fiche seule |
| `mobile/icones.mjs` | icônes Android et écran de démarrage, depuis les dessins de l'appli (`npm run mobile:icones`) |
| `mobile/play-images.mjs` | icône 512 et bannière 1024 × 500 de la fiche (`npm run play:images`) |
| `mobile/play-captures.mjs` | captures téléphone prises dans la vraie appli, avec légende (`npm run build && npm run play:captures`) |
| `mobile/play-fiche.mjs` | contrôle la fiche selon les règles de Google (la CI bloque si elle serait refusée) |
| `mobile/mobile.test.ts` | identité, version, programme Familles (pas d'AD_ID ni de pub), pont d'achat, fiche, confidentialité |
| `e2e/android.mjs` | parcours complet sur émulateur : première syllabe au doigt, leçon 1, retour, arrière-plan, paysage |
| `.github/workflows/android.yml` | APK, AAB, contrôle des permissions, émulateur, Releases, envoi Google Play |
| `.github/workflows/play-fiche.yml` | renvoie la fiche quand `fastlane/metadata` change, ou à la demande |

Signature : clé commune de Kevin (`~/.kevin-android/kevin-apps.keystore`, `mobile/creer-cle.sh`),
qui sert de **clé d'importation** ; Google garde la clé de signature finale.

## Ce que Kevin fait une fois pour Plume (~30 min, l'API ne sait pas le faire)

1. Secrets du dépôt (sur le Mac, depuis le dossier `kevlire`) :
   `cd ~/kevlire && bash mobile/creer-cle.sh && bash mobile/play-secret.sh`
2. Play Console › *Créer une application* : nom **Plume : j'apprends à lire**, langue **français (France)**,
   **Appli** (pas jeu), **Gratuite** (l'achat intégré n'empêche pas « gratuite »).
3. *Utilisateurs et autorisations* › compte de service `publication-play` › *Ajouter une appli* › Plume,
   droit « Modifier et supprimer les applis en brouillon ». Puis *Actions › Android › Run workflow*
   sur `main` : le premier AAB part en brouillon avec la fiche complète.
4. **Produit intégré** (*Monétiser › Produits › Produits intégrés*, après le premier AAB, et une fois
   le profil de paiement du compte créé) : ID **`version_complete`** (identique au code, définitif),
   nom « Version complète », description « Toutes les leçons, histoires et diplômes de Plume »,
   prix **14,99 €**, puis *Activer*.
5. *Contenu de l'appli* : réponses prêtes dans `docs/google-play-questionnaires.md` (programme Familles).
6. Test fermé avec le Google Group des testeurs, puis envoi en examen.

## Tester l'achat sans payer

Play Console › *Paramètres › Test des licences* : ajouter l'adresse Gmail du téléphone de test.
Installée depuis la piste de test, l'appli propose alors des cartes de test (« Carte de test,
toujours approuvée ») : rien n'est débité. Pour racheter, rembourser l'achat de test dans
*Commandes* de la Play Console.

## Vers la production (compte personnel récent)

Test fermé avec **au moins 12 testeurs inscrits pendant 14 jours d'affilée**, puis demande
d'accès à la production. La promotion en production reste un geste manuel.
