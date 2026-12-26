# Le Guerrier — Jeu 3D

Un petit jeu 3D dans le navigateur : un guerrier low-poly articulé avec une épée, des animations de combat enchaînables, dans un monde naturel procédural (terrain vallonné, arbres, rochers, herbe, nuages). Pas d'ennemis pour l'instant.

## Lancer

Aucun build, aucune dépendance à installer. Three.js est inclus localement dans `vendor/`.

```bash
# depuis la racine du projet
python3 -m http.server 8000
# ou
npx serve .
```

Ouvrir http://localhost:8000 dans un navigateur (Chrome, Firefox, Edge). Un serveur local est nécessaire à cause des modules ES.

## Contrôles

| Action | Contrôles |
| --- | --- |
| Déplacer | `Z` `Q` `S` `D` ou `W` `A` `S` `D` |
| Caméra | Souris (cliqueter pour capturer le curseur) |
| Course | `Maj` (consomme de l'énergie) |
| Saut | `Espace` |
| Attaque (combo en 3 temps) | Clic gauche ou `J` / `K` / `L` |
| Bloquer | Clic droit ou `I` (maintenu) |

Combo : estoc → taille → coup. Les attaques s'enchaînent si on appuie à nouveau pendant l'animation.

## Structure

```
index.html          Interface, HUD, écran de titre
js/main.js          Boucle de jeu, caméra 3e personne, contrôles, Physique simple
js/world.js         Monde procédural : terrain, arbres, rochers, herbe, nuages
js/character.js     Guerrier articulé et machine d'animation (idle, marche, course, saut, blocage, 3 attaques)
vendor/three.module.js  Three.js r160 (licence MIT, voir vendor/THREE-LICENSE)
```
