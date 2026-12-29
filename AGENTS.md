# AGENTS.md — règles pour les agents IA et les contributeurs

Extension Chrome « L'Infirmerie » (monogramme `I//`). Voir `README.md` pour le fonctionnement et les tests.
Les documents de conception (`docs/superpowers/`, `docs/references/`) sont locaux et non versionnés (`.gitignore`). Quand ils sont présents, le design (`docs/superpowers/specs/`) fait autorité.

## Règles non négociables

1. **Zéro spoiler.** Seul le modèle `Card` (liste blanche de champs) atteint l'affichage. Ne jamais afficher, ni stocker dans le cache, un score, un quart-temps, un chrono, une prolongation, des leaders ou un bilan victoires-défaites. Tout nouveau champ affiché doit passer par la liste blanche et son test.
2. **Rendu DOM sûr** : `textContent` / `createElement` uniquement, jamais `innerHTML` avec des données.
3. **Modules purs** : `src/logic/` n'utilise jamais `chrome.*`, pour rester testable sous Node. Les accès `chrome.*` et réseau sont dans `src/data/`, `panel/` et `background.js`. La règle d'en-têtes NBA est construite dans `src/logic/rules.js` (limitée aux requêtes de l'extension par `initiatorDomains`) et posée dynamiquement par `background.js` : ne pas revenir à une règle statique qui toucherait les requêtes des autres sites. Les URLs nba.com (liens, synchro) sont construites dans `src/logic/links.js`.
4. **Aucune dépendance** : pas de npm, pas de bundler. JS natif en modules ES, Manifest V3.
5. **Interface en français.** Identifiants de code en anglais.
6. **Fuseau du navigateur**, jamais Paris en dur (la communauté inclut le Québec).
7. **Pas de logo NBA.** Le nom est « L'Infirmerie » tout court ; « NBA » n'apparaît que dans les descriptions.
8. **Direction artistique « L'Ardoise »** (dark mode monochrome Zinc, Poppins embarquée localement, bordures 1px, pas d'ombres, ambre `#F59E0B` uniquement pour l'étoile ★ des cadres). Variables CSS dans `panel/panel.css`, pas de Tailwind.
9. **Sobriété réseau** : au plus 3 requêtes simultanées (`mapSettled`), aucune feuille de match demandée avant le début du match (`needsBoxscore`), échecs mémorisés 10 min. Akamai bloque les rafales.
10. **Ne jamais faire de `curl` ni de requêtes scriptées vers `cdn.nba.com` / `stats.nba.com` depuis le poste** : Akamai bloque l'IP (vécu le 27/12/2026). Tester avec le mode démo (`panel/panel.html?demo`) ou les pages `dev/` dans Chrome.

## Règles métier

- Paliers (fixés par l'utilisateur) : cadre si MPG > 27, rotation si 15 ≤ MPG ≤ 27, masqué si MPG < 15 ou sans MPG (relevés le 27/12/2026 : trop de monde par match avec 10/25). Constantes dans `src/logic/weighting.js`.
- Saison de référence : la courante si le joueur y a ≥ 10 matchs joués, sinon la précédente si ≥ 10 matchs ; sinon pas de MPG → **masqué**, quoi qu'il en soit (fixé par l'utilisateur le 27/12/2026). Exception : index de minutes vide (pondération indisponible) → rotation, pour tout afficher.
- Absents :
  - match terminé : `played === "0"` ;
  - match en cours ou à venir : `status === "INACTIVE"` ou `notPlayingReason` renseignée (un remplaçant pas encore entré a aussi `played === "0"`).
- Sans `notPlayingReason`, la raison est déduite de `notPlayingDescription` (maladie, raison personnelle, suspension, G League, repos, choix de l'entraîneur ; **blessure par défaut**, ex. « Left Wrist Contusion »). Sans code ni description, un joueur `ACTIVE` qui n'a pas joué un match terminé est « Choix de l'entraîneur ».
- Les matchs terminés sont en cache à vie : quand l'extraction des absents change, monter `BOX_VERSION` dans `src/data/sources.js`.

## Tests

- `npm test` lance `node --test "tests/**/*.test.js"` (Node ≥ 22). `node --test tests/` ne fonctionne pas.
- TDD : écrire le test, le voir échouer, puis coder.
- Les fixtures `tests/fixtures/` sont de vraies réponses NBA capturées **depuis l'extension**. Depuis un terminal, les sources renvoient 403 ou ne répondent pas, donc inutile d'essayer `curl`. Les tests dépendent de valeurs précises de ces fichiers.

## Façon de travailler avec l'utilisateur

- Le plan s'exécute **étape par étape**. Après chaque étape : un commit, puis une **rétro en français** (ce qui a été fait, les décisions prises, les résultats des tests, et une partie **« Ce que tu peux tester »** avec les commandes ou manipulations concrètes), et on **attend la validation** avant l'étape suivante.
- Les décisions prises en cours de route sont notées dans le journal `.superpowers/sdd/<plan>/progress.md` (ignoré par git) sous la forme `Ruling:`.
- Interface : un **panneau latéral** Chrome (`side_panel`, ouvert au clic sur l'icône par `background.js`), pas de popup. La largeur est libre : CSS fluide, 260 px minimum.
- Branche de travail : `feat/absents-popup`. Messages de commit en français, préfixés `feat:` / `test:` / `chore:` / `docs:`.
- Tenir `CHANGELOG.md` à jour à chaque étape.
- Les idées hors périmètre vont dans `BACKLOG.md` (valeur, effort, risques). Un élément du backlog passe par une discussion de design avant d'être développé.
- Publication : `npm run paquet`, puis `docs/store/fiche-chrome-web-store.md`. À chaque version, monter `version` dans `manifest.json` **et** `package.json` (un test vérifie qu'elles sont égales).
