# L'Infirmerie

**Les joueurs absents de chaque match NBA, sans spoiler, pour choisir ton replay du matin.**

Extension Chrome pour la communauté NBA francophone. Elle liste les matchs de la nuit et, pour chacun, les absents qui comptent, sans jamais afficher de score.

![Le panneau de L'Infirmerie à côté d'une page web](docs/store/capture-1280x800.png)

> Bientôt sur le Chrome Web Store. En attendant, voir [Installer](#installer).

## Ce que fait l'extension

- **Un panneau latéral** s'ouvre au clic sur l'icône et reste ouvert pendant que tu navigues.
- **Les matchs de la nuit passée** s'affichent par défaut. Les flèches ◀ ▶ et le calendrier 📅 permettent de changer de jour, jusqu'aux matchs du soir.
- **Une carte par match**, repliée, résume l'absence : « 2 cadres et 1 rotation manquants ». Un clic la déplie : les absents de chaque équipe, avec la raison (blessure et détail, maladie, raison personnelle, suspension, G League, repos, choix de l'entraîneur).
- **📺 Regarder le match** ouvre la page du match sur nba.com, dans l'onglet courant.
- **Synchro avec nba.com/games** : le panneau suit la date de l'onglet nba.com/games, et l'onglet suit le panneau.
- **Mise à jour toute seule** toutes les heures : ouvert le soir, le panneau affiche le matin les matchs de la nuit.

### Zéro spoiler

Seuls les équipes, l'heure, l'état (« En cours », « À venir », « Reporté ») et les absents sont affichés. Jamais de score, de quart-temps, de chrono, de leaders ni de bilan, ni à l'écran ni dans le cache.

⚠️ La page d'un match sur nba.com, elle, peut afficher le score : active **« Hide scores »** sur nba.com/games avant d'en ouvrir une.

### Qui est « absent qui compte » ?

La moyenne de minutes par match (MPG) classe chaque absent :

| Palier | Règle | Affichage |
|---|---|---|
| ★ **Cadre** | plus de 27 min | dans la carte |
| **Rotation** | de 15 à 27 min | dans la carte |
| **Masqué** | moins de 15 min, ou moins de 10 matchs joués (pas de moyenne fiable) | dans « voir tous les absents » |

La moyenne vient de la saison en cours si le joueur y a joué au moins 10 matchs, sinon de la saison précédente (au moins 10 matchs aussi). Si les minutes sont introuvables, tous les absents sont affichés.

Un absent, c'est :
- pour un match terminé, un joueur qui n'a pas joué ;
- pour un match en cours ou à venir, un joueur déclaré inactif.

### D'où viennent les données

Tout tourne dans l'extension : pas de serveur, pas de compte, aucune donnée collectée ([politique de confidentialité](docs/store/confidentialite.md)). Les données sont lues sur des pages publiques non documentées de nba.com :
- calendrier : `cdn.nba.com` ;
- feuilles de match : `cdn.nba.com` ;
- minutes jouées : `stats.nba.com`.

Elles sont gardées dans un cache local pour limiter les requêtes. Ces sources peuvent changer sans préavis.

## Installer

En attendant la publication sur le Chrome Web Store (Chrome 116 ou plus) :

1. Télécharger le dépôt (bouton **Code → Download ZIP**) et le décompresser.
2. Ouvrir `chrome://extensions` et activer le **Mode développeur** (en haut à droite).
3. Cliquer sur **Charger l'extension non empaquetée** et choisir le dossier qui contient `manifest.json`.
4. Épingler l'extension (icône puzzle → épingle), puis cliquer sur son icône `I//`.

## Développer

Prérequis : **Node.js 22 ou plus**. Aucune dépendance, aucun `npm install`, aucun bundler : JavaScript natif en modules ES, Manifest V3.

```bash
npm test                                         # tests (hors ligne, sur de vraies données NBA enregistrées)
npm run apercu                                   # cartes des matchs de test, en texte dans le terminal
npm run apercu -- chemin/vers/boxscore_XXXX.json # carte de n'importe quel boxscore enregistré
npm run paquet                                   # paquet du Chrome Web Store → dist/linfirmerie-<version>.zip
```

Après une modification, recharger l'extension avec ⟳ dans `chrome://extensions`. Pour déboguer : clic droit dans le panneau → **Inspecter** (console, onglet Réseau).

Les règles du projet (zéro spoiler, rendu DOM sûr, modules purs, interface en français…) sont dans [AGENTS.md](AGENTS.md). Les idées à venir sont dans [BACKLOG.md](BACKLOG.md).

### Mode démo (sans réseau)

Ouvrir `chrome-extension://<ID>/panel/panel.html?demo` dans un onglet (l'**ID** est affiché dans `chrome://extensions`). Le panneau s'affiche à partir des données de test, sur la journée du 25 déc. 2026 :
- le 1er match est un vrai match terminé (NYK–SAS) ;
- le 2e simule un match en cours ;
- les autres montrent l'état « Absents indisponibles ».

Dans la console du panneau, `rafraichir()` déclenche le rafraîchissement horaire sans attendre.

### Pages de développement (`dev/`)

À ouvrir via `chrome-extension://<ID>/dev/…`. Elles ne font pas partie du paquet publié.

- `capture.html` : enregistre de nouvelles réponses NBA pour les tests. Les sources NBA refusent les requêtes faites hors navigateur, c'est pourquoi la capture se fait depuis l'extension.
- `sources.html` : appelle deux fois le vrai code d'accès aux données, affiche les temps et le contenu du cache (bouton **Vider le cache**).
- `store/capture.html` et `store/promo.html` : images du Chrome Web Store, en 1280×800 et 440×280.

### Si nba.com renvoie 403 (« Access Denied »)

Akamai, le service qui protège `cdn.nba.com`, peut bloquer temporairement une adresse IP qui a envoyé des requêtes ressemblant à un robot. Le panneau l'indique (au-dessus des cartes si seules les feuilles de match sont bloquées) et réessaie tout seul au bout de 15 minutes. Pour limiter ce risque, l'extension n'envoie jamais plus de 3 requêtes à la fois, ne charge un jour qu'une fois la navigation arrêtée, ne demande pas la feuille d'un match pas encore commencé et ne redemande pas une feuille en échec avant 10 minutes. Pour le vérifier, ouvrir `https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json` dans un onglet : si la page affiche « Access Denied », c'est l'IP qui est bloquée, pas le code. Le blocage dure de quelques minutes à quelques heures. En attendant, utiliser le mode démo. **Ne jamais faire de `curl` ni de requêtes scriptées vers la NBA** : c'est ce qui déclenche le blocage.

### Données de test (`tests/fixtures/`)

| Fichier | Contenu |
|---|---|
| `schedule.json` | calendrier réduit au 25–28 déc. 2026 |
| `boxscore_final.json` | match terminé NYK–SAS du 25 déc. 2026 |
| `boxscore_live.json` | construit à la main à partir du précédent : match « en cours », un remplaçant pas encore entré, un joueur inactif |
| `minutes_current.json`, `minutes_previous.json` | minutes jouées 2026-27 et 2025-26 |

Les tests s'appuient sur des valeurs précises de ces fichiers. En enregistrer de nouveaux implique de mettre à jour les tests.

### Structure

```
manifest.json        extension Chrome (Manifest V3)
background.js        service worker : ouvre le panneau, pose la règle d'en-têtes NBA
panel/               interface : panel.html/css/js, render.js (une carte), demo.js (mode démo)
src/logic/           logique pure, sans chrome.*, testée sous Node
  schedule.js        calendrier, jour par défaut, navigation
  weighting.js       saisons, minutes par match, paliers
  absents.js         qui est absent, résumé de match sans score
  reasons.js         raisons d'absence en français
  card.js            modèle de carte affichable (liste blanche anti-spoiler)
  links.js           adresses nba.com, synchro, lien des issues
  rules.js           règle Referer/Origin limitée aux requêtes de l'extension
  errors.js          messages d'erreur et délais de nouvel essai
src/data/            accès réseau et cache local (cache.js, sources.js)
fonts/, icons/       Poppins (licence OFL, embarquée) et icônes
scripts/             aperçu en terminal, paquet du Store
dev/                 pages de capture, de vérification et d'images du Store
tests/               tests node:test et données de test
docs/store/          fiche du Chrome Web Store, politique de confidentialité, images
```

## Publier

```bash
npm test && npm run paquet
```

Le paquet ne contient que `manifest.json`, `background.js`, `panel/`, `src/`, `fonts/` et `icons/`. Le mode démo lit `tests/fixtures/` : il ne fonctionne donc pas dans la version publiée, et c'est voulu. Les textes de la fiche, la justification des permissions et les étapes sont dans [docs/store/fiche-chrome-web-store.md](docs/store/fiche-chrome-web-store.md). À chaque version, monter `version` dans `manifest.json` et `package.json` (un test vérifie qu'elles sont égales) et compléter [CHANGELOG.md](CHANGELOG.md).

## Licence et avertissement

Code sous licence [MIT](LICENSE). Police Poppins sous licence OFL (`fonts/OFL.txt`).

L'Infirmerie est un projet personnel, gratuit et non commercial, **sans lien avec la NBA**, ses équipes ou ses partenaires, ni approuvé par eux. « NBA » et les noms d'équipes sont des marques de leurs propriétaires, cités pour décrire les matchs ; aucun logo n'est utilisé.

Un problème, une idée ? [Ouvrir une issue](https://github.com/belhab8/linfirmerie_web_extension/issues).
