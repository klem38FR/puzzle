# Puzzle photo

Jeu de puzzle dans le navigateur, en un seul fichier (`index.html`), sans dépendance ni serveur pour le solo. Le multijoueur passe par un petit serveur Cloudflare (voir plus bas).

## Jouer

Ouvrez `index.html` dans un navigateur récent (ou publiez le dépôt avec GitHub Pages).

1. Choisissez une image (glisser-déposer, sélection ou Ctrl+V), ou l'image de démonstration.
2. Choisissez le nombre de pièces : 10, 100, 500, 1 000 ou 10 000.
3. Choisissez la découpe : Classique (tenons et encoches), Ondulé, Géométrique, ou Surprise. Les formes sont tirées au hasard à chaque partie.

L'image ne quitte pas le navigateur.

## Règles

- Une pièce posée à sa place se fige.
- Deux pièces qui vont ensemble s'attachent quand on les accole, sauf si d'autres pièces libres se trouvent au même endroit.
- Un « poc » signale chaque pièce placée ou rattachée, et une fanfare de trompettes salue le cadre terminé. Les sons sont synthétisés (Web Audio), sans fichier audio.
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

## Multijoueur

Jusqu'à 8 joueurs peuvent faire le même puzzle ensemble. Le bloc « Jouer à plusieurs » n'apparaît que si la page est servie par le Worker Cloudflare du jeu. En fichier local ou sur GitHub Pages, le jeu reste en solo, comme avant.

1. Un joueur clique sur « Créer un salon » et devient l'hôte. Il envoie aux autres le lien d'invitation, ou le code à 6 lettres.
2. L'hôte choisit l'image, le nombre de pièces et la découpe, puis lance la partie. Tous les joueurs du salon la reçoivent, et ceux qui arrivent plus tard rejoignent la partie en cours.
3. Chacun voit les curseurs des autres. Une pièce tenue par quelqu'un est entourée de sa couleur et ne peut pas être prise par un autre.

Fonctionnement :

- Un salon est un Durable Object Cloudflare qui ne fait que relayer les messages, en WebSocket. Le navigateur de l'hôte fait foi : il décide des pièces qui s'attachent ou se posent, puis il diffuse le résultat.
- L'image passe par le salon sans y être stockée. L'hôte n'envoie jamais le fichier d'origine : il envoie les pixels ré-encodés en JPEG par son navigateur, ce qui élimine les données cachées et les métadonnées (EXIF, GPS). Chez les autres joueurs, l'image est vérifiée (taille, en-tête JPEG), puis décodée en mémoire. Elle n'est jamais enregistrée sur leur appareil.
- La découpe n'est pas envoyée : chaque navigateur la rejoue à partir de la même graine.
- Si l'hôte quitte la partie, le joueur arrivé le plus tôt prend sa place. Il a déjà tout l'état de la partie, donc le jeu continue.
- En multijoueur, rien n'est sauvegardé dans le navigateur, et la partie solo sauvegardée n'est pas modifiée.
- Ce qui reste possible : un joueur qui voit l'image peut toujours en faire une capture d'écran.

## Déployer (Cloudflare, plan gratuit)

Le dépôt contient un Worker (`worker/`) et sa configuration (`wrangler.jsonc`). Le Worker sert `index.html` en fichier statique et gère `/api/*` et `/ws/*`.

```bash
npm install
npx wrangler login
npx wrangler deploy
```

Le jeu est ensuite en ligne sur `https://puzzle-multi.<votre-sous-domaine>.workers.dev`. On peut aussi relier le dépôt à Cloudflare (Workers Builds) pour qu'un nouveau déploiement parte à chaque push.

Pour tester sans Cloudflare : `npm install`, puis `npm run dev:local` (serveur Node local qui reprend la même logique de salon) et ouvrez `http://localhost:8787` dans plusieurs onglets. `npm test` lance les tests du salon.

## Limites

- Formats d'image : ceux que le navigateur sait décoder. Le HEIC et le TIFF ne s'ouvrent en général que dans Safari.
- À 10 000 pièces, la préparation prend quelques secondes et demande beaucoup de mémoire.
