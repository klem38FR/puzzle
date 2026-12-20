# Puzzle photo

Jeu de puzzle dans le navigateur, en un seul fichier (`index.html`), sans dépendance ni serveur.

## Jouer

Ouvrez `index.html` dans un navigateur récent (ou publiez le dépôt avec GitHub Pages).

1. Choisissez une image (glisser-déposer, sélection ou Ctrl+V), ou l'image de démonstration.
2. Choisissez le nombre de pièces : 10, 100, 500, 1 000 ou 10 000.
3. Choisissez la découpe : Classique (tenons et encoches), Ondulé, Géométrique, ou Surprise. Les formes sont tirées au hasard à chaque partie.

L'image ne quitte pas le navigateur.

## Règles

- Une pièce posée à sa place se fige.
- Deux pièces qui vont ensemble s'attachent quand on les accole, sauf si d'autres pièces libres se trouvent au même endroit.
- Un « poc » signale chaque pièce placée ou rattachée, une fanfare de trompettes salue le cadre terminé, et la victoire se fête avec une fanfare plus longue et une pluie de cotillons (désactivée si le système demande de réduire les animations). Les sons sont synthétisés (Web Audio), sans fichier audio.
- L'avancement s'affiche en pièces et en pourcentage.

## Sauvegarde

La partie est sauvegardée automatiquement dans le navigateur (IndexedDB) : l'image, la découpe (rejouée à partir d'une graine aléatoire), la position des pièces et le temps de jeu. Sur l'accueil, « Reprendre » relance la partie en cours. Commencer une nouvelle partie la remplace, et elle est effacée une fois le puzzle terminé.

La sauvegarde reste propre à ce navigateur et à cet appareil : elle disparaît si l'on vide les données du site, et la navigation privée ne la garde pas.

## Commandes

| Action | Souris | Clavier |
|---|---|---|
| Déplacer une pièce ou un groupe | Glisser | Tab / Maj+Tab pour sélectionner, flèches pour déplacer (Maj : plus vite), Entrée pour poser |
| Zoomer / dézoomer | Molette, pincement | + / − |
| Tout voir / cadrer le plateau | Bouton « Tout voir » | 0 / B |
| Déplacer la vue | Clic droit, clic milieu, espace + glisser, ou glisser dans le vide | Flèches (sans sélection), ZQSD / WASD |
| Grille / filigrane / aperçu | Boutons | G / I / P |
| Redisperser les pièces isolées | Bouton « Disperser » | R |
| Couper / remettre le son | Bouton « Son » | M |
| Liste des commandes | Bouton « Commandes » | H |

## Limites

- Formats d'image : ceux que le navigateur sait décoder. Le HEIC et le TIFF ne s'ouvrent en général que dans Safari.
- À 10 000 pièces, la préparation prend quelques secondes et demande beaucoup de mémoire.
