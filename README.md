# Puzzle photo

Jeu de puzzle dans le navigateur, en un seul fichier (`index.html`), sans dépendance ni serveur pour le solo. Le multijoueur passe par un petit serveur Cloudflare (voir plus bas).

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
| Tourner une pièce ou un groupe | Clic ou toucher bref | R (ou T) sur la sélection |
| Déplacer une pièce ou un groupe | Maintenir et glisser | Tab / Maj+Tab pour sélectionner, flèches pour déplacer (Maj : plus vite), Entrée pour poser |
| Zoomer / dézoomer | Molette, pincer à deux doigts | + / − |
| Tout voir / cadrer le plateau | Bouton « Tout voir » | 0 / B |
| Déplacer la vue | Glisser dans le vide, deux doigts, clic droit, clic milieu, ou espace + glisser | Flèches (sans sélection), ZQSD / WASD |
| Grille / filigrane / aperçu | Boutons | G / I / P |
| Étaler (redisperser) les pièces isolées | Bouton « Disperser » | E |
| Couper / remettre le son | Bouton « Son » | M |
| Paramètres (sensibilité de la souris, sur ordinateur) | Bouton « Paramètres » | O |
| Liste des commandes | Bouton « Commandes » | H |

## Paramètres

Sur ordinateur, le bouton « Paramètres » (touche O) règle la **sensibilité de la souris** : un multiplicateur appliqué au déplacement des pièces, au déplacement de la vue et au zoom à la molette. Minimum 0,01, par défaut 1 ; le curseur va de 0,01 à 5 (échelle logarithmique) et le champ accepte jusqu'à 100. Le tactile et le clavier ne sont pas concernés. Le réglage est gardé dans le navigateur. Le bouton n'apparaît pas sur les appareils sans souris ni pavé tactile.

## Mobile

Le jeu se joue au doigt : toucher pour tourner, glisser pour déplacer, deux doigts pour zoomer et déplacer la vue. La barre d'outils défile horizontalement sur les petits écrans. Sur téléphone, préférez 500 pièces ou moins : 10 000 pièces demandent beaucoup de mémoire.

## Multijoueur

Jusqu'à 8 joueurs peuvent faire le même puzzle ensemble. Le bloc « Jouer à plusieurs » n'apparaît que si la page est servie par le Worker Cloudflare du jeu. En fichier local ou sur GitHub Pages, le jeu reste en solo, comme avant.

1. Un joueur clique sur « Créer un salon » et devient l'hôte. Il envoie aux autres le lien d'invitation, ou le code à 6 lettres.
2. L'hôte choisit l'image, le nombre de pièces et la découpe, puis lance la partie. Tous les joueurs du salon la reçoivent, et ceux qui arrivent plus tard rejoignent la partie en cours.
3. Chacun voit les curseurs des autres. Une pièce tenue ou tournée par quelqu'un est entourée de sa couleur et ne peut pas être prise par un autre. Les rotations sont partagées comme les déplacements.

4. L'hôte peut expulser un joueur : bouton « Expulser » à côté de son nom, dans la liste du salon avant la partie, ou dans l'onglet « Scores » du bouton « Salon » en partie. Un second clic dans les 3 secondes confirme. Le salon vérifie que la demande vient bien de l'hôte, ferme la connexion du joueur et prévient les autres (« … a été expulsé par l'hôte »). Le joueur expulsé revient à l'accueil avec un message. Il peut toutefois revenir avec le lien d'invitation, sauf si le salon est verrouillé : il n'y a pas de comptes, donc rien ne permet de le reconnaître.

   L'hôte peut aussi **verrouiller le salon** (bouton « Verrouiller le salon » dans le salon, ou « Verrouiller » dans le panneau « Salon » en partie) : plus personne ne peut le rejoindre, et les autres joueurs voient l'étiquette « Salon verrouillé ». Le même bouton le déverrouille. Le salon vérifie que la demande vient de l'hôte et refuse lui-même les nouvelles connexions. Le verrou reste en place si l'hôte change, et il est levé quand le dernier joueur quitte le salon (sauf si des joueurs coupés peuvent encore revenir, voir « Coupures et reconnexion »). Un joueur déjà présent dont la connexion coupe peut revenir même si le salon est verrouillé.

5. Le pseudo se change à tout moment : dans le salon, ou en partie depuis le bouton « Salon » (touche C).

Chat et scores (bouton « Salon » en partie) :

- Une petite chatbox en bas à gauche du plateau affiche les 4 derniers messages, horodatés. Sur mobile, elle en montre 3, sans champ de saisie, et s'efface 10 secondes après le dernier message. L'historique complet et l'envoi de messages sont dans l'onglet « Messages » du bouton « Salon », où l'on peut aussi masquer la chatbox. Une pastille rouge sur « Salon » signale les messages arrivés pendant qu'ils n'étaient pas affichés.
- Le chat n'affiche que du texte brut : les messages sont insérés comme du texte, jamais comme du HTML, donc aucune balise ni aucun script ne peut être exécuté. Les caractères de contrôle et d'inversion du sens d'écriture sont retirés.
- Points, calculés par l'hôte pour chaque pose :
  - pièce ou bloc posé à sa place : +1 ;
  - pièce posée à sa place sans aucune voisine : +2 au lieu de +1. Elle ne doit avoir été rattachée à aucune pièce pendant le geste, et aucune de ses voisines ne doit déjà être posée sur le plateau ;
  - pièces rattachées entre elles hors du cadre : +1 par rattachement.

  Puis des bonus, qui s'ajoutent aux points de la pose :
  - première pièce posée de la partie : +3, avec le message « (joueur) a débuté les hostilités ! » ;
  - pièce qui termine le cadre : +3.

  Exemples : une première pièce posée seule rapporte 2 + 3 = 5 points ; une pièce de bord posée à côté de pièces déjà en place, qui termine le cadre, rapporte 1 + 3 = 4 points.
- Les 3 premiers s'affichent en petit en haut à droite du plateau, et l'onglet « Scores » donne la liste complète. Les scores repartent de zéro à chaque nouveau puzzle.

Fonctionnement :

- Un salon est un Durable Object Cloudflare qui ne fait que relayer les messages, en WebSocket. Le navigateur de l'hôte fait foi : il décide des pièces qui s'attachent ou se posent, puis il diffuse le résultat.
- L'image passe par le salon sans y être stockée. L'hôte n'envoie jamais le fichier d'origine : il envoie les pixels ré-encodés en JPEG par son navigateur, ce qui élimine les données cachées et les métadonnées (EXIF, GPS). Chez les autres joueurs, l'image est vérifiée (taille, en-tête JPEG), puis décodée en mémoire. Elle n'est jamais enregistrée sur leur appareil.
- La découpe n'est pas envoyée : chaque navigateur la rejoue à partir de la même graine.
- Si l'hôte quitte la partie, le joueur arrivé le plus tôt prend sa place. Il a déjà tout l'état de la partie, donc le jeu continue.
Coupures et reconnexion :

- **Signal de maintien** : chaque joueur envoie un `ping` toutes les 25 secondes environ, et le salon répond `pong`. Cloudflare ferme une connexion WebSocket muette au bout d'environ 100 secondes : sans ce signal, une pause où personne ne bougeait suffisait à couper tout le monde. Sur Cloudflare, la réponse est faite par le système lui-même (`setWebSocketAutoResponse`), sans réveiller le salon.
- **Connexion morte** : si plus rien n'arrive pendant 75 secondes (150 secondes quand l'onglet est en arrière-plan), la page considère la connexion comme morte, la ferme et se reconnecte.
- **Reconnexion automatique** : après une coupure, la partie reste à l'écran (« Reconnexion… » dans la barre du haut) et la page réessaie pendant environ 4 min 30, de plus en plus espacé (1 s, 2 s, 3 s, 5 s… puis toutes les 30 s), et tout de suite au retour du réseau ou de l'onglet. Les autres voient « … a quitté la partie », puis « … est de retour ».
- **Même place** : à l'arrivée, chaque joueur reçoit un jeton secret, gardé dans l'onglet (sessionStorage). Avec lui, le joueur retrouve son identité (pseudo, couleur, score), même si le salon a été verrouillé ou si son ancienne connexion traînait encore. La place est gardée 5 minutes après la coupure. Elle ne l'est pas après un départ volontaire (« Quitter le salon ») ni après une expulsion. Recharger la page pendant ces 5 minutes ramène aussi à sa place.
- **Reprise de l'état** : un invité qui revient redemande l'état de la partie à l'hôte. S'il a encore l'image, l'hôte ne la renvoie pas : seul l'état (positions, pièces posées, scores) repasse, et le cadrage de l'écran est conservé. Ce qui a été fait pendant la coupure est remplacé par l'état de l'hôte.
- **Coupure de l'hôte** : le joueur arrivé le plus tôt devient l'hôte tout de suite, et l'ancien hôte revient comme invité. Si tout le monde est coupé en même temps (redémarrage du salon par Cloudflare), le premier qui revient devient l'hôte et les autres reprennent son état.
- **Journaux** : chaque fermeture de connexion est notée dans les journaux du Worker (tableau de bord Cloudflare, Workers > puzzle-multi > Observability), avec son code et sa raison.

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
