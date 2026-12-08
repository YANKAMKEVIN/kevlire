# Réponses aux questionnaires Google Play (Plume)

Play Console › Plume › *Contenu de l'appli*. Réponses établies d'après le code : l'appli ne fait
**aucune connexion réseau** à elle seule (aucun `fetch` hors de ses propres fichiers, aucune régie
publicitaire, aucune mesure d'audience), la progression reste sur l'appareil (`localStorage`),
la voix est celle du moteur du téléphone, et la seule connexion est celle de Google Play Billing
pour l'achat de la version complète. À revoir si cela change.

## Règles de confidentialité
URL : `https://yankamkevin.github.io/kevlire/confidentialite.html`
(source : `public/confidentialite.html`, publiée par GitHub Pages à chaque fusion sur `main`).
Contact public : `kevin-creations-contact@googlegroups.com` (le même pour toutes les applis Kevin Creations).

## Accès à l'appli (« Sign in details »)
**Oui, une partie est réservée** : la version complète est un achat intégré, et les testeurs de
Google ne peuvent pas payer. On leur donne un **code testeur** (voir `docs/VENTE.md`) :
- Nom : `Tester code - full version`
- Identifiant et mot de passe : vides (pas de compte).
- Autres informations (en anglais, à compléter avec le code, que Kevin colle lui-même) :

  > No account or sign-in. Lessons 1-8, their stories and the first diploma are free. To unlock
  > the full version without paying: on the home screen tap "Espace parents", answer the
  > multiplication shown (parental gate), open the "Version complète" tab, tap "Accès testeur"
  > at the bottom, paste this code and tap "Activer": PLUME-…

- Cocher « les informations donnent accès à tout le contenu » : vrai une fois le code collé.

## Annonces
**Non, mon appli ne contient pas d'annonces.**

## Public cible et contenu (programme Familles)
- Tranches d'âge : **5 ans et moins** et **6-8 ans** (Plume vise les 4-7 ans).
- L'appli est alors dans le **programme Familles** ; cocher les engagements (Kevin les lit et les coche).
  Ce que le code garantit déjà :
  - aucune publicité, aucun SDK publicitaire ni d'analyse (vérifié par `mobile/mobile.test.ts`) ;
  - pas d'identifiant publicitaire : permission `AD_ID` retirée du manifeste, contrôlée dans la CI
    (`aapt2 dump permissions`, l'APK est refusé s'il la contient) ;
  - aucune donnée collectée, aucune localisation, aucun compte ;
  - l'achat n'apparaît que dans l'espace parents, derrière une question pour adultes ;
  - aucun lien sortant accessible à l'enfant.
- « Appli approuvée par des enseignants » : facultatif, ne pas demander pour l'instant.

## Classification du contenu
- Adresse e-mail : `kevin-creations-contact@googlegroups.com`.
- Catégorie : **Référence, actualités ou enseignement** (Education).
- Violence, peur, sexualité, langage grossier, drogues, jeux d'argent : **non** partout.
- Interaction entre utilisateurs, partage de la position : **non**.
- Achats numériques : **oui** (achat unique de la version complète).
- Résultat attendu : PEGI 3 / Tout public.

## Sécurité des données
- *Votre appli collecte-t-elle ou partage-t-elle des données ?* **Non**.
  Les prénoms et la progression restent sur l'appareil et ne sont jamais transmis : ce n'est pas
  une « collecte » au sens de Google. Les données de paiement sont traitées par Google Play
  Billing lui-même, que Google ne demande pas de déclarer.
- Suppression des données : rien n'est collecté ; désinstaller l'appli efface tout.

## Applis gouvernementales, fonctionnalités financières, santé, actualités
Non, non, non, non.

## Fiche du Store
Textes et images dans `fastlane/metadata/android/fr-FR/`, envoyés par la CI.
*Paramètres du Store* : catégorie **Applications › Enseignement**, adresse e-mail de contact
ci-dessus, tags « Éducation », « Enfants ». Langue par défaut : **français (fr-FR)**.
