# Vendre la version complète

Les 8 premières leçons sont offertes (toutes les voyelles, puis « l » et « m » : l'enfant lit ses
premières syllabes et gagne son premier diplôme). Les 22 leçons suivantes, 15 histoires et 4 diplômes
demandent la version complète : **14,99 €, une seule fois**, pour tous les lecteurs de l'appareil.

L'achat n'est proposé que dans l'espace parents, derrière la barrière (une multiplication).
Une leçon déjà terminée reste toujours rejouable.

## Deux canaux

| | Web (site, PWA) | Google Play |
|---|---|---|
| Paiement | page de paiement externe, qui remet un code | achat intégré Google Play |
| Déblocage | code `PLUME-…` collé dans l'appli, ou lien `…/#code=PLUME-…` | immédiat, restaurable |
| Code source | `webShop` dans `src/shop/shop.ts` | `playShop` dans `src/shop/shop.ts` |

Sur Google Play, ni lien de paiement externe ni saisie de code ne sont affichés (règle de Google).
Seule exception : un lien discret « Accès testeur », en bas de l'écran de la version complète,
pour l'équipe de validation de Google qui ne peut pas payer. Il n'accepte que les **codes testeurs**
(numéros à partir de 4 000 000 000, jamais vendus) : un code acheté sur le web ne débloque pas
l'appli du Play Store.

### Code testeur pour la validation Google Play

Sur ton Mac, avec la clé privée (elle ne quitte jamais ton ordinateur) :
```bash
npm run licence:testeur -- /chemin/prive/plume-cle-privee.json
```
Colle toi-même le code obtenu dans la Play Console (voir `docs/google-play-questionnaires.md`,
« Accès à l'appli »). Il reste valable à chaque mise à jour.

### Web : ouvrir la vente

1. Créer un produit à 14,99 € sur une plateforme qui distribue **un code unique par vente** à partir
   d'une liste fournie (Payhip, Gumroad, Lemon Squeezy : pas d'abonnement, commission par vente).
2. Fabriquer des codes avec la clé privée et les téléverser dans le produit :
   ```bash
   npm run licence:codes -- /chemin/prive/plume-cle-privee.json 1 500 > codes.csv
   ```
   Chaque ligne donne le numéro, le code et un lien qui débloque l'appli à l'ouverture.
3. Donner l'adresse de la page de paiement au build : variable de dépôt GitHub `VITE_ACHAT_URL`
   (Settings → Secrets and variables → Actions → Variables). Tant qu'elle est absente, l'appli
   affiche « La vente ouvre bientôt » et n'accepte que les codes.

### Google Play : ce que l'appli Android doit fournir

Un plugin Capacitor nommé `PlumeAchats`, visible en `window.Capacitor.Plugins.PlumeAchats` :

```ts
prix(): Promise<{ prix: string }>;        // prix localisé du produit
acheter(): Promise<{ achete: boolean }>;  // false si le parent annule
restaurer(): Promise<{ achete: boolean }>;
```

Produit : achat unique non consommable (identifiant proposé : `version_complete`).

## Les clés

- La clé **publique** est dans `src/licence/publicKey.ts`. Elle permet seulement de vérifier un code.
- La clé **privée** fabrique les codes. Elle n'est pas dans le dépôt et ne doit jamais y entrer :
  qui la possède peut créer des codes gratuits. La perdre empêche d'en créer de nouveaux
  (les codes déjà vendus restent valables).
- `e2e/fixtures/cle-essai.json` est une clé de test : elle ne marche que sur le build de test
  (`npm run build:e2e`), jamais sur l'appli publiée.
- `node scripts/licence-cles.mjs <dossier>` crée une nouvelle paire ; à ne faire que si la clé
  privée est perdue ou a fuité, car les anciens codes cessent alors d'être reconnus.

Un code est vérifié hors ligne et n'est pas lié à un appareil : un acheteur peut le réutiliser sur
sa tablette et son téléphone. C'est voulu (une famille, plusieurs écrans, pas de compte).
