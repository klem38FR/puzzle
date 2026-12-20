# Puzzle photo

Jeu de puzzle dans le navigateur, en un seul fichier (`index.html`), sans dépendance ni serveur.

## Jouer

Ouvrez `index.html` dans un navigateur récent (ou publiez le dépôt avec GitHub Pages).

1. Choisissez une image (glisser-déposer, sélection ou Ctrl+V), ou l'image de démonstration.
2. Choisissez le nombre de pièces : 10, 100, 500, 1 000 ou 10 000.
3. Choisissez la découpe : Classique (tenons et encoches), Ondulé, Géométrique, ou Surprise. Les formes sont tirées au hasard à chaque partie.

L'image ne quitte pas le navigateur.

## Règles

- Les pièces arrivent tournées au hasard (par quarts de tour). Un clic ou un toucher bref sur une pièce la tourne d'un quart de tour dans le sens horaire, avec tout son groupe. Maintenir et glisser la déplace sans la tourner.
- Une pièce posée à sa place se fige, seulement si elle est à l'endroit.
- Deux pièces qui vont ensemble s'attachent quand on les accole, si elles sont tournées dans le même sens et qu'aucune autre pièce libre ne se trouve au même endroit.
- Un « poc » signale chaque pièce placée ou rattachée, une fanfare de trompettes salue le cadre terminé, et la victoire se fête avec une fanfare plus longue et une pluie de cotillons (désactivée si le système demande de réduire les animations). Les sons sont synthétisés (Web Audio), sans fichier audio.
- L'avancement s'affiche en pièces et en pourcentage.

## Sauvegarde

La partie est sauvegardée automatiquement dans le navigateur (IndexedDB) : l'image, la découpe (rejouée à partir d'une graine aléatoire), la position des pièces et le temps de jeu. Sur l'accueil, « Reprendre » relance la partie en cours. Commencer une nouvelle partie la remplace, et elle est effacée une fois le puzzle terminé.

La sauvegarde reste propre à ce navigateur et à cet appareil : elle disparaît si l'on vide les données du site, et la navigation privée ne la garde pas.

## Commandes

| Action | Souris | Clavier |
|---|---|---|
| Tourner une pièce ou un groupe | Clic ou toucher bref | T (sélection) |
| Déplacer une pièce ou un groupe | Maintenir et glisser | Tab / Maj+Tab pour sélectionner, flèches pour déplacer (Maj : plus vite), Entrée pour poser |
| Zoomer / dézoomer | Molette, pincer à deux doigts | + / − |
| Tout voir / cadrer le plateau | Bouton « Tout voir » | 0 / B |
| Déplacer la vue | Glisser dans le vide, deux doigts, clic droit, clic milieu, ou espace + glisser | Flèches (sans sélection), ZQSD / WASD |
| Grille / filigrane / aperçu | Boutons | G / I / P |
| Redisperser les pièces isolées | Bouton « Disperser » | R |
| Couper / remettre le son | Bouton « Son » | M |
| Liste des commandes | Bouton « Commandes » | H |

## Mobile

Le jeu se joue au doigt : toucher pour tourner, glisser pour déplacer, deux doigts pour zoomer et déplacer la vue. La barre d'outils défile horizontalement sur les petits écrans. Sur téléphone, préférez 500 pièces ou moins : 10 000 pièces demandent beaucoup de mémoire.

## Limites

- Formats d'image : ceux que le navigateur sait décoder. Le HEIC et le TIFF ne s'ouvrent en général que dans Safari.
- À 10 000 pièces, la préparation prend quelques secondes et demande beaucoup de mémoire.
