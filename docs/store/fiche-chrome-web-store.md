# Fiche Chrome Web Store — L'Infirmerie // basket US

Textes prêts à coller dans le tableau de bord développeur du Chrome Web Store (langue : **français**).

## Fiche

**Nom** (vient du manifest) : L'Infirmerie — basket US

**Résumé** (vient du manifest, 132 caractères max) :
> Les joueurs absents de chaque match, sans spoiler, pour choisir ton replay.

**Catégorie** : Divertissement (ou Sports si la catégorie est proposée).

**Description détaillée** :

> Tu regardes les matchs de basket US en replay le matin ? L'Infirmerie te montre, pour chaque match de la nuit, les joueurs qui étaient absents, sans jamais te dévoiler le score.
>
> • Les absents de chaque match, groupés par équipe : ★ les cadres (plus de 27 minutes par match), puis la rotation (15 à 27 minutes). Les autres sont repliés dans « voir tous les absents ».
> • La raison de l'absence : blessure (avec le détail), maladie, raison personnelle, suspension, G League, choix de l'entraîneur.
> • Zéro spoiler : ni score, ni quart-temps, ni chrono, ni statistiques du match. Seulement les équipes, l'heure et les absents.
> • Cartes repliées par défaut : « 2 cadres et 1 rotation manquants » en un coup d'œil.
> • Panneau latéral qui reste ouvert pendant que tu navigues, se rafraîchit tout seul toutes les heures, et suit la date de la page nba.com/games.
> • Calendrier pour remonter les jours, heures affichées dans ton fuseau.
> • Lien direct vers la page du match sur nba.com (astuce : active « Hide scores » sur nba.com/games avant).
>
> Gratuit, open source, sans compte, sans publicité, sans collecte de données.
>
> Projet personnel, non commercial, sans lien avec la NBA. Les données proviennent des pages publiques de nba.com et peuvent changer sans préavis.
>
> Code source et signalement de problèmes : https://github.com/belhab8/linfirmerie_web_extension

**Site web** : https://github.com/belhab8/linfirmerie_web_extension
**Assistance** : https://github.com/belhab8/linfirmerie_web_extension/issues

## Images

| Élément | Taille | Fichier |
|---|---|---|
| Icône | 128×128 | `icons/icon128.png` |
| Capture d'écran (1 à 5) | 1280×800 | `docs/store/capture-1280x800.png` |
| Petite image promotionnelle | 440×280 | `docs/store/promo-440x280.png` |

Les images se régénèrent depuis le mode démo : voir `dev/store/` (pages `capture.html` et `promo.html`, à ouvrir dans Chrome en 1280×800 et 440×280).

## Onglet « Pratiques de confidentialité »

**Objectif unique** :
> Afficher les joueurs absents des matchs de basket US de la veille ou du jour, sans spoiler, pour aider à choisir quel match regarder en replay.

**Justification des autorisations** :

- `storage` : cache local des données publiques NBA (calendrier, feuilles de match, minutes jouées) pour limiter les requêtes. Aucune donnée personnelle.
- `sidePanel` : l'interface de l'extension est un panneau latéral.
- `declarativeNetRequestWithHostAccess` : les sources de données NBA refusent les requêtes qui ne viennent pas de nba.com. L'extension pose une règle qui ajoute les en-têtes Referer/Origin de nba.com à ses propres requêtes uniquement (condition `initiatorDomains` = identifiant de l'extension). Les requêtes des sites web ne sont pas modifiées.
- Autorisations d'hôte `cdn.nba.com` et `stats.nba.com` : télécharger le calendrier, les feuilles de match et les minutes jouées.
- Autorisation d'hôte `www.nba.com` : lire l'adresse de l'onglet nba.com/games pour aligner le panneau sur la même date (et inversement), et ouvrir la page d'un match dans l'onglet courant. Le contenu des pages n'est pas lu.

**Code distant** : Non. Tout le code est dans le paquet ; seules des données JSON sont téléchargées.

**Utilisation des données** : ne cocher aucune catégorie de données collectées, puis certifier les trois engagements (pas de vente, pas d'usage sans rapport avec l'objectif unique, pas d'évaluation de solvabilité).

**Politique de confidentialité (URL)** :
https://github.com/belhab8/linfirmerie_web_extension/blob/main/docs/store/confidentialite.md

## Publication

1. `npm test`, puis `npm run paquet` → `dist/linfirmerie-1.0.0.zip`.
2. Tableau de bord développeur → Nouvel élément → envoyer le zip.
3. Remplir la fiche, les images et les pratiques de confidentialité ci-dessus.
4. Visibilité : publique (ou « non répertoriée » pour une bêta avec la communauté).
5. Envoyer pour examen (quelques jours). Pour chaque mise à jour : augmenter `version` dans `manifest.json` et `package.json`, puis refaire le paquet.

## Avertissement légal

L'Infirmerie est un projet personnel, gratuit et non commercial, **sans lien avec la NBA**, ses équipes ou ses partenaires, et n'est ni approuvé ni soutenu par eux. « NBA » et les noms d'équipes sont des marques de leurs propriétaires respectifs, cités uniquement pour décrire les matchs. Aucun logo NBA ou d'équipe n'est utilisé. Les données sont lues sur des pages publiques de nba.com, non documentées : elles peuvent changer ou devenir indisponibles sans préavis.
