# Politique de confidentialité — L'Infirmerie // basket US

*Dernière mise à jour : 27 décembre 2026*

L'Infirmerie est une extension Chrome open source ([code source](https://github.com/belhab8/linfirmerie_web_extension)) qui affiche les joueurs absents des matchs de basket américain, sans spoiler.

## Données collectées

**Aucune.** L'extension ne collecte, ne transmet et ne vend aucune donnée personnelle. Elle n'a ni compte, ni serveur, ni outil de mesure d'audience, ni publicité.

## Ce que l'extension fait sur ton ordinateur

- **Requêtes réseau** : l'extension télécharge des données publiques directement depuis `cdn.nba.com` et `stats.nba.com` (calendrier, feuilles de match, minutes jouées). Ces requêtes partent de ton navigateur, comme quand tu visites nba.com. Aucune information te concernant n'y est ajoutée.
- **Cache local** : ces données sont gardées dans le stockage local de l'extension (`chrome.storage.local`), sur ton ordinateur uniquement, pour limiter les requêtes. Le cache ne contient aucun score. Il est effacé quand tu désinstalles l'extension.
- **Onglet nba.com/games** : pour aligner le panneau sur la date affichée par nba.com/games (et inversement), l'extension lit l'adresse des onglets `www.nba.com` de la fenêtre. Elle ne lit pas le contenu des pages et n'accède à aucun autre site.

## Permissions

| Permission | Pourquoi |
|---|---|
| `storage` | Cache local des données NBA. |
| `sidePanel` | Afficher l'extension dans le panneau latéral de Chrome. |
| `declarativeNetRequestWithHostAccess` | Les sources NBA n'acceptent que des requêtes venant de nba.com : l'extension ajoute les en-têtes `Referer`/`Origin` de nba.com à **ses propres** requêtes uniquement. |
| `https://cdn.nba.com/*`, `https://stats.nba.com/*` | Télécharger le calendrier, les feuilles de match et les minutes jouées. |
| `https://www.nba.com/*` | Synchroniser la date de l'onglet nba.com/games avec le panneau, et ouvrir la page d'un match. |

## Tiers

Les requêtes vers nba.com sont soumises à la politique de confidentialité de la NBA. L'Infirmerie est un projet personnel, non commercial, **sans lien avec la NBA** ni avec ses équipes.

## Contact

Questions ou problèmes : [ouvrir une issue sur GitHub](https://github.com/belhab8/linfirmerie_web_extension/issues).
