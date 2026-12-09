# Astralys · Duel amical

Deux joueurs peuvent créer et rejoindre une table par code, chacun sur son téléphone. La préparation part du jeu publié et ajoute une entrée dans **Duel libre → Duel en ligne**. Le salon, l’arbitre et les commandes du duel disposent de leurs propres fichiers. Le résultat amical reste indépendant de la sauvegarde solo.

## Essayer sur deux téléphones

Avec le paquet Windows x64, extraire le ZIP sur le PC puis double-cliquer sur **Lancer-duel.cmd**. Laisser cette fenêtre ouverte pendant la partie. Les deux téléphones doivent pouvoir joindre le PC sur le réseau local. Utiliser sur chacun l’adresse Wi-Fi affichée dans la fenêtre. Si Windows demande de permettre la connexion, sélectionner le réseau privé utilisé pour cet essai.

Sur le premier téléphone, choisir **Créer un duel**. Sur le deuxième, saisir les sept caractères affichés puis toucher **Rejoindre**. Le deck de prêt est disponible immédiatement. En entrant depuis **Duel libre** dans cette version du jeu, il est aussi possible de sélectionner le deck actif si ses 50 cartes entrent dans le format amical.

Une carte ou une combinaison se joue en touchant les cartes en main dans l’ordre voulu, puis une case. La confirmation permet de choisir la posture et l’étoile d’un monstre. Après la pose, toucher un de ses monstres pour attaquer puis choisir une cible ou les PV adverses. Chaque téléphone retrouve sa place en rouvrant la même adresse dans le même navigateur. Une salle expire après 48 heures sans coup validé.

## Format de cette version de test

Les deux sièges démarrent à 8 000 PV avec cinq cartes. L’arbitre tire au sort le premier joueur, mélange les deux decks et applique les coups dans l’ordre. Le duel prend fin aux PV, à l’épuisement de la pioche ou par abandon. Le moteur existant fournit les recettes, les statistiques, les étoiles, les dégâts et le déclenchement des pièges. Le duel accepte les monstres ordinaires, équipements, terrains, pièges classiques et magies de soin, dégâts et destruction. Le mode gère les poses cachées, les fusions, la défausse et les changements de posture. Le deck de prêt utilise les 50 cartes de départ du jeu.

Les pactes, fragments, couronnes, sacrifices et effets spéciaux hors de ce format constituent une étape ultérieure. Le plateau de test utilise les illustrations d’Astralys. L’intégration des cinématiques et bruitages du mode solo reste à faire. La vérification des cartes possédées d’un compte et les récompenses ne font pas partie de ce format amical.

## Héberger l’arbitre pour des duels à distance

GitHub Pages peut servir le jeu et le salon. Une instance Node.js 24 avec une adresse HTTPS et un disque persistant héberge l’arbitre. Le module SQLite est livré avec Node. Le service peut également servir le jeu et le salon sur la même adresse pour un essai à distance indépendant.

Depuis la racine du dépôt, un essai sur le PC démarre ainsi.

```sh
node multiplayer/server.cjs
```

Ouvrir `http://127.0.0.1:8787/`. Pour un essai sur le réseau local, définir `HOST=0.0.0.0` ou lancer le fichier CMD depuis le dossier multiplayer. Le service affiche les adresses disponibles.

Pour un hébergement par conteneur, construire l’image depuis la racine.

```sh
docker build -f multiplayer/Dockerfile -t astralys-duel .
docker run --rm -p 8787:8787 -v astralys-duels:/data astralys-duel
```

| Réglage | Utilisation |
| --- | --- |
| `HOST`, `PORT` | Adresse et port d’écoute. Par défaut, le lancement Node écoute sur la machine locale, au port 8787. |
| `DUEL_DB` | Chemin du fichier SQLite. Par défaut, il se trouve dans le dossier utilisateur sous `.astralys-duel/rooms.sqlite`. Monter le volume `/data` du conteneur pour conserver les salles après redémarrage. |
| `DUEL_WEB_ORIGIN` | Pour un client publié séparément, origine HTTPS exacte de GitHub Pages, sans chemin ni barre finale. |
| `astralys-duel-api` | Dans `v13-source/game/duel/index.html`, renseigner l’origine HTTPS de l’arbitre. Vide, le salon contacte sa propre origine. |
| `DUEL_GAME_DIR` | Chemin du site à servir lors d’un essai. La valeur par défaut pointe vers `v13-source/game`. |

Chaque appareil conserve sa clé de place dans le navigateur. Le code envoyé à l’adversaire sert à rejoindre la table. Les réponses lui transmettent uniquement sa main et les informations publiques. L’arbitre conserve l’ordre des pioches, vérifie le joueur actif et la révision du plateau, puis enregistre le coup avant de répondre. Un deuxième envoi du même coup ne le rejoue pas. Les deux appareils doivent utiliser la même instance de l’arbitre et la même version du jeu.

## Vérification

Depuis la racine, `node --test multiplayer/test/duel.cjs` exerce le moteur et l’API, y compris les reprises après redémarrage. Avec Playwright et Chromium disponibles, `node multiplayer/test/mobile.cjs` teste deux navigateurs mobiles indépendants. La variable facultative `CHROME_BIN` sélectionne un exécutable Chromium local.
