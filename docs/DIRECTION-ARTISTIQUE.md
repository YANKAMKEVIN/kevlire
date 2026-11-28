# Direction artistique — « Lire avec Plume »

Appli d'apprentissage de la lecture pour les 4-7 ans. L'univers : **papier découpé**.
Chaque illustration ressemble à des formes de papier coloré superposées, posées sur
une feuille crème, avec une ombre portée douce. Chaleureux, lisible, jamais criard.

## Règles graphiques (impératives)

- SVG écrit à la main, `viewBox="0 0 200 200"` pour les objets/animaux
  (`0 0 400 250` pour les décors). Pas de `width`/`height` fixes.
- **Aucun contour noir.** Les formes se distinguent par la couleur et la superposition.
- Formes **rondes et simples**, lisibles en 64 px : un enfant de 4 ans doit reconnaître
  l'objet au premier coup d'œil. Silhouette avant les détails.
- Ombre « papier » : sous le sujet principal, un duplicata de la silhouette (ou une
  ellipse) en `#2B2A4C` à `opacity="0.12"`, décalé de +4 px en x et +6 px en y.
- Un petit reflet clair (`#FFFFFF` à `opacity` 0.25–0.35) sur les grandes surfaces
  donne le relief du papier.
- Yeux des personnages : ovale `#2B2A4C` + petit point blanc. Joues rosées
  `#FF8FA3` opacity 0.6. Expressions toujours gentilles.
- Pas de texte dans les images. Pas de dégradés complexes (au plus un `linearGradient`
  doux par décor). Pas de filtres SVG (perf mobile). Poids visé < 4 Ko par objet.
- Le sujet occupe environ 70 % du cadre, centré, avec de l'air autour.
  **Pas de fond** (transparent) pour les objets : ils sont posés sur des cartes crème.

## Palette (n'utiliser que ces couleurs, plus le blanc)

| Rôle | Couleur |
|---|---|
| Encre (traits, yeux, ombres) | `#2B2A4C` |
| Crème (papier) | `#FFF6E9` |
| Sable | `#F3DFC1` |
| Corail | `#FF6B57` |
| Corail clair | `#FF9E8A` |
| Tournesol | `#FFC145` |
| Miel | `#F29E38` |
| Menthe | `#3DBE9A` |
| Sapin | `#23866B` |
| Ciel | `#4BA3F5` |
| Ciel clair | `#A8D4FB` |
| Prune | `#8E6CEF` |
| Lavande | `#C9B8FF` |
| Rose | `#FF8FA3` |
| Brun noisette | `#A86B46` |
| Brun chocolat | `#6E4430` |
| Gris doux | `#B8B5C9` |

## Exemple de référence

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <ellipse cx="104" cy="176" rx="62" ry="10" fill="#2B2A4C" opacity="0.12"/>
  <circle cx="100" cy="104" r="62" fill="#FF6B57"/>
  <path d="M100 42 q-4 -18 10 -26" stroke="#6E4430" stroke-width="8" stroke-linecap="round" fill="none"/>
  <path d="M106 40 q22 -22 44 -10 q-20 18 -44 10z" fill="#3DBE9A"/>
  <ellipse cx="78" cy="84" rx="16" ry="24" fill="#FFFFFF" opacity="0.3" transform="rotate(-25 78 84)"/>
</svg>
```

## La mascotte : Plume

Une petite chouette ronde comme un galet, plumage **prune** (`#8E6CEF`), ventre
**lavande** (`#C9B8FF`) à petites plumes en écailles, grands yeux ronds (disque
crème + pupille encre + reflet blanc), bec **tournesol**, pattes **miel**, deux petites
aigrettes sur la tête. Elle porte une **écharpe corail**. Elle est curieuse et
encourageante.
