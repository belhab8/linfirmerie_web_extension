# Changelog

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versions selon [SemVer](https://semver.org/lang/fr/).

## [Non publié]

## [1.0.0] — 2026-12-27

Première version publique.

### Ajouté
- **Préparation du lancement** : paquet du Chrome Web Store (`npm run paquet`, zip sans dépendance), fiche du Store en français, politique de confidentialité, images 1280×800 et 440×280 générées depuis le mode démo (`dev/store/`), licence MIT, avertissement légal, lien « Signaler un problème » (issues GitHub) en pied de panneau, `homepage_url`.
- **Message dédié au blocage 403** de nba.com, avec réessai automatique espacé (15 min ; 2 min pour les autres erreurs).
- **Rafraîchissement horaire** du panneau (et au retour après plus d'une heure) : le panneau resté sur le jour par défaut passe au nouveau jour le matin, un jour choisi est conservé, les cartes dépliées restent ouvertes, sans « Chargement… » (`navBounds`, `dayAfterRefresh`). `rafraichir()` en mode démo.
- **Cartes repliables** (`<details>`), pliées par défaut : résumé « X cadres et X rotations manquants » (ou « Aucun absent majeur » / « Absents indisponibles »), le lien vers le match reste accessible plié.
- **Calendrier** : bouton 📅 à gauche des flèches, sélecteur de date natif borné aux jours disponibles ; une date sans match mène au prochain jour avec des matchs (`dayIndexFor`).
- **Alignement sur nba.com** : ouvert depuis `nba.com/games?date=…`, le panneau affiche cette date ; il suit aussi les changements de date faits sur nba.com dans l'onglet actif (`dateFromGamesUrl`).
- Icône TV devant le lien, renommé « Regarder le match ».
- **Ouvrir le match** (backlog F1) : lien vers le replay nba.com sur chaque carte, avec un avertissement score en info-bulle et une astuce « Hide scores » en pied de panneau. Fonctions pures dans `src/logic/links.js`.
- **Synchro nba.com** (backlog F2) : ◀ ▶ fait changer de date l'onglet `nba.com/games` ouvert. Nouvelle permission d'hôte `https://www.nba.com/*`.
- **Étape 7 — Popup** (`popup/`) : popup 360 px selon la direction artistique « L'Ardoise // » (dark mode monochrome Zinc, Poppins embarquée, bordures 1px, étoile ambre pour les cadres). Navigation ◀ ▶ par journée (jusqu'aux matchs de ce soir), badges « En cours » / « À venir » / « Reporté », absents repliables, notes « Pondération indisponible », message d'erreur avec bouton « Réessayer ». Rendu sans `innerHTML`. Icônes `A//`. **Mode démo** `popup.html?demo` sur les fixtures.
- **Étape 6 — Données et cache** (`src/data/`) : `fetchJson` avec délai de 10 s, calendrier en cache 6 h, boxscores des matchs terminés en cache pour toujours (jamais ceux en cours), minutes en cache 7 jours (saison précédente pour toujours). Si une source échoue, la valeur périmée en cache est resservie. Si les minutes sont introuvables, la pondération est désactivée proprement. Le cache ne contient aucun score. Page de vérification `spike/sources.html`.
- **Étape 5 — Carte** (`src/logic/card.js`) : modèle de carte en liste blanche stricte (équipes, heure, état, absents par palier triés par minutes). L'état vient du boxscore s'il existe, sinon du calendrier. Gère les matchs reportés et les boxscores en erreur (« Absents indisponibles »). `npm run apercu` affiche désormais la carte complète.
- **Étape 4 — Absents** (`src/logic/absents.js`, `src/logic/reasons.js`) : extraction des absents (match terminé : n'a pas joué ; en cours ou à venir : déclaré inactif), joueurs non utilisés affichés « Choix de l'entraîneur », résumé de boxscore sans aucun score, raisons traduites (Blessure, Maladie, Raison personnelle, Suspension, En G League, Choix de l'entraîneur). Outil `npm run apercu`.
- **Étape 3 — Pondération** (`src/logic/weighting.js`) : calcul de la saison NBA, lecture des minutes `stats.nba.com`, minutes par match avec repli sur la saison précédente, paliers cadre (> 25 min), rotation (10–25 min, ou aucune minute sur 2 saisons) et masqué (< 10 min).
- **Étape 2 — Calendrier** (`src/logic/schedule.js`) : lecture du calendrier NBA (sans les scores), détection des matchs reportés, journée par défaut (dernière journée commencée), libellé « Matchs du sam. 26 déc. », heures dans le fuseau du navigateur.
- **Étape 1 — Squelette** : manifest MV3 « Absents du soir — basket US », règle `declarativeNetRequest` pour les en-têtes Referer/Origin vers `cdn.nba.com` et `stats.nba.com`, page de capture `spike/` (temporaire), fixtures NBA réelles et fixture « match en cours » construite à la main.
- `BACKLOG.md` : backlog structuré (vérifications bloquées, robustesse Akamai, lien « Ouvrir le match », synchro nba.com, rafraîchissement, autres indicateurs, injury report d'avant-match, publication).
- Documentation : design, plan d'implémentation, `README.md`, `AGENTS.md`, ce changelog.

### Modifié
- Nom : « L'Infirmerie » tout court (au lieu de « L'Infirmerie — basket US »), « NBA » seulement dans les descriptions (manifest, fiche du Store, images).
- La règle d'en-têtes Referer/Origin est posée dynamiquement par `background.js` et limitée aux requêtes de l'extension (`initiatorDomains`) : les autres sites qui appellent cdn/stats.nba.com ne sont plus touchés. `rules/nba_headers.json` supprimé, service worker en module.
- Pied de panneau : « Projet personnel, à but non commercial et sans lien avec la NBA ». Direction artistique et `daily_dashboard.py` (projet précédent, référence) rangés dans `docs/references/`.
- Relecture globale : le panneau suit à nouveau une date de nba.com déjà visitée et n'est plus déréglé par des clics rapides sur ◀ ▶ (`takeEcho`) ; minutes de stats.nba.com servies depuis le cache même périmées, rafraîchies en arrière-plan (`cachedSwr`) : plus de 10 s d'attente quand stats.nba.com est lent ; saison précédente rechargée tous les 30 jours au lieu d'être figée à vie.
- **Minimum de 10 matchs** pour qu'une moyenne de minutes compte, sur la saison courante comme sur la précédente. En dessous sur les deux saisons, ou sans aucune minute : **masqué** (avant : rotation). Si la pondération est indisponible, tout reste en rotation.
- « // » de l'en-tête en blanc, comme le logo (backlog Q1).
- **Panneau latéral** à la place de la popup : un clic sur l'icône ouvre le panneau (`side_panel` + `background.js`, Chrome 116 ou plus). Il reste ouvert pendant la navigation, et sa mise en page s'adapte à la largeur choisie. Dossier `popup/` renommé `panel/`, mode démo sur `panel/panel.html?demo`.
- Absents **groupés par équipe** dans chaque carte (extérieur d'abord), avec les cadres puis la rotation. « Voir tous les absents » est trié par équipe. Le mode démo réattribue les équipes du faux match en cours.
- Logo : **I à empattements** (barres haute et basse) dessiné géométriquement, et `//` en blanc à la même hauteur.
- Projet renommé **L'Infirmerie** (monogramme `I//`, marque « L'Infirmerie // » dans la popup).
- Paliers relevés : cadre au-dessus de 27 min, rotation de 15 à 27 min, masqué sous 15 min (il y avait trop d'absents affichés par match).
- Les pages `spike/` deviennent `dev/` : elles sont conservées pour la capture de fixtures et la vérification du cache, et exclues du paquet publié.
- L'étoile des cadres devient ★ ambre (direction artistique) au lieu de l'emoji ⭐.

### Vérifié
- Les sources NBA répondent depuis l'extension (200 en 0,3 à 1,1 s). L'approche « tout dans l'extension » est confirmée.
- Akamai peut bloquer temporairement l'IP du développeur (403 y compris dans un onglet normal). C'est indépendant du code : mode démo en attendant.
