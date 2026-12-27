# L'Infirmerie // — basket US

Extension Chrome pour la communauté NBA francophone : elle liste les matchs de la nuit et, pour chacun, les **joueurs absents qui comptent**, **sans jamais révéler de score**. Le but : choisir son replay le matin, sans se spoiler.

> **État :** version 0.1.0 fonctionnelle, en développement (les 7 étapes du plan sont faites). Pas encore publiée sur le Chrome Web Store.

## Fonctionnement

- **Matchs du jour** : calendrier de la saison NBA (`cdn.nba.com`). Par défaut, c'est la dernière journée commencée ; si le panneau s'ouvre sur un onglet `nba.com/games?date=…`, il prend cette date. Le calendrier 📅 et les flèches ◀ ▶ permettent de changer de jour (une date sans match mène au prochain jour avec des matchs).
- **Absents** : boxscore de chaque match (`cdn.nba.com`).
  - Match terminé : les joueurs qui n'ont pas joué.
  - Match en cours ou à venir : les joueurs déclarés inactifs.
- **Pondération** : minutes par match (`stats.nba.com`).
  - ★ **cadre** : plus de 27 min.
  - **rotation** : de 15 à 27 min.
  - **masqué** aussi : moins de 10 matchs joués sur chacune des deux saisons (pas de moyenne fiable, rookies compris).
  - Moyenne prise sur la saison en cours si le joueur y a joué au moins 10 matchs, sinon sur la précédente (au moins 10 matchs aussi).
  - Si les minutes sont introuvables (pondération indisponible), tous les absents passent en rotation pour rester visibles.
  - **masqué** : moins de 15 min, affiché seulement en dépliant « voir tous les absents ».
- **Cartes repliables**, pliées par défaut : l'affiche, « X cadres et X rotations manquants » et le lien vers le match. Un clic déplie la carte.
- **Affichage par équipe** : dans chaque carte dépliée, un bloc par équipe (l'équipe à l'extérieur d'abord), avec les cadres puis la rotation, triés par minutes. Une équipe sans absent notable affiche « Aucun absent majeur ». « Voir tous les absents » liste les masqués, triés par équipe.
- **Regarder le match** (icône TV) : chaque carte (sauf match reporté) a un lien vers le replay sur nba.com (`/game/{ext}-vs-{dom}-{gameId}?watchFullGame`), ouvert dans l'onglet courant, à côté du panneau. ⚠️ La page nba.com peut afficher le score : active **« Hide scores »** sur nba.com/games.
- **Synchro nba.com**, dans les deux sens :
  - quand on change de jour avec ◀ ▶ ou le calendrier, l'onglet `nba.com/games` ouvert dans la fenêtre (l'actif en priorité) passe à la même date. Aucun onglet n'est ouvert si aucun n'existe ;
  - à l'ouverture du panneau, et quand on change de date sur nba.com/games dans l'onglet actif, le panneau suit cette date.
- **Rafraîchissement** toutes les heures, et quand on revient sur le panneau après plus d'une heure : un panneau resté ouvert la nuit affiche le matin les matchs de la nuit. Si tu avais choisi un autre jour, il est conservé ; les cartes dépliées le restent.
- **Zéro spoiler** : seuls les équipes, l'heure, l'état (« En cours », « À venir », « Reporté ») et les absents sont affichés. Jamais de score, de quart-temps, de leaders ni de bilan.

Tout tourne dans l'extension : pas de serveur, pas de compte. Les sources NBA ne sont pas officielles et peuvent changer sans préavis.

## Installer la version de développement

1. Ouvrir `chrome://extensions` et activer le **Mode développeur** (en haut à droite).
2. Cliquer sur **Charger l'extension non empaquetée** et choisir ce dossier (celui qui contient `manifest.json`).
3. Épingler l'extension (icône puzzle → épingle), puis cliquer sur son icône `I//` : le **panneau latéral** s'ouvre à droite du navigateur et reste ouvert pendant la navigation. Sa largeur se règle en tirant son bord gauche.

## Tester

### Tests automatiques (logique métier)

Prérequis : **Node.js 22 ou plus**. Aucune dépendance à installer, aucun `npm install` nécessaire.

```bash
npm test                              # toute la suite
node --test tests/schedule.test.js    # un seul fichier
```

Les tests tournent hors ligne sur des **données NBA réelles enregistrées** dans `tests/fixtures/` (voir plus bas).

### Aperçu dans le terminal

```bash
npm run apercu                                   # match terminé + match en cours des fixtures
npm run apercu -- chemin/vers/boxscore_XXXX.json # n'importe quel boxscore capturé
```

Affiche la **carte** de chaque match (équipes, heure dans ton fuseau, état, absents ⭐ cadres puis rotation triés par minutes, puis « voir tous les absents »). C'est exactement ce que le panneau a le droit d'afficher, en version texte.

### Test manuel dans Chrome (panneau réel)

1. Après chaque modification du code, cliquer sur l'icône ⟳ de l'extension dans `chrome://extensions`.
2. Cliquer sur l'icône `I//` de l'extension. Le panneau latéral s'ouvre et charge la nuit passée. Fermer puis rouvrir le panneau recharge les données.
3. Clic droit dans le panneau → **Inspecter** : console et onglet **Réseau** (appels à `cdn.nba.com` / `stats.nba.com` et leurs codes HTTP).
4. Checklist :
   - aucun score ni chiffre de match visible (seules les heures et le compteur « voir tous les absents (n) ») ;
   - les heures sont dans ton fuseau ;
   - la journée par défaut est la nuit passée ; ◀ remonte les jours, ▶ va jusqu'aux matchs de ce soir ;
   - le bouton calendrier ouvre un sélecteur de date ; une date sans match affiche le prochain jour avec des matchs ;
   - ouvert depuis `nba.com/games?date=2026-12-20`, le panneau affiche directement le 20 ; changer de date sur nba.com fait suivre le panneau ;
   - les cartes sont pliées avec « X cadres et X rotations manquants », un clic les déplie ;
   - les absents sont groupés par équipe (extérieur d'abord) ; « voir tous les absents » se déplie, trié par équipe ;
   - le panneau reste lisible quand on change sa largeur ;
   - « 📺 Regarder le match » remplace l'onglet courant par la page du match sur nba.com (en mode démo : nouvel onglet) ;
   - avec un onglet `nba.com/games` ouvert, ◀ ▶ le fait changer de date ;
   - Wi-Fi coupé et cache vidé : message « Impossible de joindre les données NBA » + bouton **Réessayer** ;
   - si possible un soir : un match en cours affiche le badge « En cours » et seulement les inactifs déclarés.

### Mode démo (sans réseau)

Ouvrir dans un onglet : `chrome-extension://<ID>/panel/panel.html?demo` (l'**ID** se trouve dans `chrome://extensions`). Pour tester le rafraîchissement sans attendre une heure : F12 → Console → `rafraichir()`.

Le panneau s'affiche à partir des fixtures, sans aucun appel réseau, sur la journée du 25 déc. 2026 :
- 1er match : vrai match terminé NYK–SAS ;
- 2e match : simulation « En cours » (mêmes absents NYK/SAS, sur une autre affiche) ;
- autres matchs : « Absents indisponibles », ce qui montre l'état d'erreur par carte.

Utile pour vérifier l'affichage et l'anti-spoiler quand la NBA bloque ton IP (voir plus bas).

### Pages de développement (`dev/`)

Pages ouvertes via `chrome-extension://<ID>/dev/…`. Elles ne font pas partie de l'extension publiée.

**Vérifier l'accès aux sources NBA (page de capture)**

1. Ouvrir `chrome-extension://<ID>/dev/capture.html` et cliquer sur **Capturer**.
3. Résultat attendu : **200** pour `schedule.json`, `boxscore_final.json`, `minutes_current.json` et `minutes_previous.json`. Un 403 sur `boxscore_other` est normal (match pas encore joué).

**Vérifier les sources et le cache**

Ouvrir `chrome-extension://<ID>/dev/sources.html` et cliquer sur **Lancer**. La page appelle le vrai code de l'extension deux fois de suite et affiche :
- pour le calendrier, chaque boxscore de la journée par défaut et les minutes : la durée du 1er et du 2e passage. Le 2e doit être quasi instantané, sauf pour les matchs pas encore terminés, qui ne sont jamais mis en cache ;
- le contenu de `chrome.storage.local` (clés et tailles). Le bouton **Vider le cache** permet de repartir de zéro.

Les sources NBA refusent les requêtes faites **hors navigateur** (`curl` reçoit 403, `stats.nba.com` ne répond pas). C'est pourquoi les fixtures se capturent depuis l'extension.

### Si la NBA bloque ton IP (403 « Access Denied »)

Le panneau l'indique avec un message dédié et réessaie tout seul toutes les 15 minutes (pas plus souvent : insister prolonge le blocage).

Akamai, le service qui protège `cdn.nba.com`, peut bloquer temporairement une IP qui a envoyé des requêtes ressemblant à un robot (des `curl`, des rafales). Pour le vérifier, ouvrir `https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json` dans un onglet normal : si on voit « Access Denied », c'est l'IP qui est bloquée et le code n'y est pour rien. Attendre (de quelques dizaines de minutes à quelques heures) et utiliser le mode démo en attendant. **Ne jamais faire de `curl` vers la NBA depuis le poste de développement.**

### Fixtures de test

| Fichier | Contenu |
|---|---|
| `schedule.json` | calendrier réduit à 4 jours (25 au 28 déc. 2026) |
| `boxscore_final.json` | match terminé NYK–SAS du 25 déc. 2026 |
| `boxscore_live.json` | **construit à la main** à partir du précédent : état « en cours », J. Akins (1643022) remplaçant pas encore entré, M. Diawara (1642885) inactif blessé |
| `minutes_current.json` / `minutes_previous.json` | minutes totales 2026-27 et 2025-26 |

⚠️ Les tests s'appuient sur des valeurs précises de ces fichiers (dates, identifiants de joueurs). Recapturer des fixtures implique de mettre à jour les tests correspondants.

## Structure

```
manifest.json            extension Chrome (Manifest V3)
background.js            service worker : ouvre le panneau au clic sur l'icône, pose la règle d'en-têtes NBA
panel/                   interface : panel.html/css/js, render.js (rendu d'une carte), demo.js (mode démo)
fonts/                   Poppins (licence OFL, embarquée : aucun appel à Google Fonts)
icons/                   icônes I// 16/48/128
src/logic/               logique pure, sans chrome.*, testée sous Node
  schedule.js            calendrier, jour par défaut, libellés
  weighting.js           saisons, minutes par match, paliers
  absents.js             qui est absent (terminé / en cours), résumé sans score
  reasons.js             raisons d'absence en français
  card.js                modèle de carte affichable (liste blanche anti-spoiler)
  links.js               URLs nba.com (match, /games, synchro), URL des issues
  rules.js               règle Referer/Origin limitée aux requêtes de l'extension
  errors.js              message et délai de réessai si les données NBA sont injoignables (403 dédié)
src/data/                accès réseau et cache (chrome.storage.local injecté)
  cache.js               cache avec durée de vie, valeur périmée resservie si échec
  sources.js             URLs NBA, fetchJson (timeout 10 s), getSchedule / getBoxInfo / getMinutesIndex
scripts/apercu.js        aperçu des cartes dans le terminal
scripts/package.js       paquet du Chrome Web Store (npm run paquet)
dev/                     pages de capture, de vérification et d'images du Store (exclues du paquet publié)
tests/                   tests node:test + fixtures
docs/superpowers/        design (specs/) et plan d'implémentation (plans/)
docs/store/              fiche Chrome Web Store, politique de confidentialité, images
docs/references/         direction artistique « L'Ardoise » et code Python du projet précédent (daily_dashboard.py)
```

## Documentation

- Design : `docs/superpowers/specs/2026-12-27-absents-nba-popup-design.md`
- Plan : `docs/superpowers/plans/2026-12-27-absents-nba-popup.md`
- Historique : `CHANGELOG.md`
- Idées et travaux à venir : `BACKLOG.md`
- Règles pour les agents IA et les contributeurs : `AGENTS.md`
- Direction artistique : `docs/references/direction_artistique_ardoise.md`

## Publication

```bash
npm test
npm run paquet        # → dist/linfirmerie-<version>.zip
```

Le paquet ne contient que `manifest.json`, `background.js`, `panel/`, `src/`, `fonts/` et `icons/` (sans `dev/`, `tests/`, `docs/`, `scripts/` ni Markdown). Le mode démo lit `tests/fixtures/` : il ne fonctionne donc pas dans la version publiée, et c'est voulu.

Tout le reste (textes de la fiche, justification des permissions, images, étapes) est dans `docs/store/fiche-chrome-web-store.md`. Politique de confidentialité : `docs/store/confidentialite.md`. Images régénérables depuis `dev/store/capture.html` (1280×800) et `dev/store/promo.html` (440×280).

## Licence et avertissement

Code sous licence [MIT](LICENSE). Police Poppins sous licence OFL (`fonts/OFL.txt`).

L'Infirmerie est un projet personnel, gratuit et non commercial, **sans lien avec la NBA**, ses équipes ou ses partenaires, ni approuvé par eux. « NBA » et les noms d'équipes sont des marques de leurs propriétaires, cités pour décrire les matchs ; aucun logo n'est utilisé. Les données viennent de pages publiques non documentées de nba.com et peuvent changer ou disparaître sans préavis.

Un problème, une idée ? [Ouvrir une issue](https://github.com/belhab8/linfirmerie_web_extension/issues).
