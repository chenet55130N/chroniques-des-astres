# Astralys V13.0 — socle isolé
**Ne pas fusionner dans main ni publier sans validation explicite.**

## Organisation
```text
v13-source/
  build.py              Constructeur direct, sans anciens correctifs
  architecture.json     Ordre de chargement et responsabilités des modules
  game/                 Source exécutable de la V13 TEST
    index.html          Interface et séquence de chargement
    sw.js               Cache dédié V13
    v13/
      core.js           Noyau historique : état et orchestration
      domain/
        combat/         Règles de combat extraites
        ai/             Profil adaptatif
        campaign/       Filtrage de progression
        economy/        Pochettes et récompenses
      infrastructure/
        storage/        Rotation, restauration et intégration
      presentation/
        cinema/         Rendu et temporisation
        storage/        Interface de restauration
  reference-r4/         Deux variantes exactes de la version R4 et empreintes
  reports/              Résultats de validation, inventaires et mesures
```

Le classement est hiérarchique, mais le noyau contient encore des fonctions
historiques et les modules métier utilisent toujours l'état global du script
classique. La séparation complète des interfaces entre modules n'est pas
revendiquée. Pour chaque évolution ultérieure, placer les nouvelles règles dans
le domaine concerné et limiter les dépendances avec les autres domaines.

## Construire sans correctifs historiques ni archive Actions
Depuis la racine du dépôt, sur la branche isolée uniquement :
```sh
python3 v13-source/build.py --verify-reference --output /tmp/astralys-v13-test
python3 -m http.server 8765 --bind 127.0.0.1 --directory /tmp/astralys-v13-test
```
Le dossier de sortie doit être neuf. Python 3.10+ et Node sont nécessaires.
Le serveur est local; aucune publication GitHub Pages n'est effectuée.
La clé de sauvegarde et le cache restent dédiés à la V13 TEST.
Les archives R4 sont uniquement des références : ne pas les servir sous la
même origine que la version officielle.

## Validation
Le workflow de matérialisation enregistre le socle sur la branche dédiée
uniquement après les contrôles d'intégrité et de non-régression.
Les reports de l'étape 5 sont des résultats antérieurs au déplacement des
modules ; le contrôle différentiel et le test Chromium sont rejoués ensuite.
Aucun test de migration des sauvegardes réelles de production, aucun changement
des règles, aucun équilibrage et aucune mise en production ne sont autorisés
par ce travail. La phase 2 reste fermée.
