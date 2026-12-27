# Backlog — L'Infirmerie //

Idées et travaux hors de la v1. Chaque entrée : **valeur** pour l'utilisateur, **effort** estimé, **risques / questions ouvertes**.
Un élément passe en développement après une discussion de design (brainstorming), puis il est retiré d'ici et noté dans `CHANGELOG.md`.

Légende effort : **S** < ½ journée · **M** ½ à 2 jours · **L** > 2 jours.

## À trancher en premier (dette et risques)

### B1 — Vérification réelle dans Chrome · S · *bloqué*
Tester le vrai panneau sur le réseau NBA, la page `dev/sources.html` (cache) et, un soir, un **vrai match en cours** (vérifier qu'un remplaçant pas encore entré n'apparaît pas).
- **Bloqué** : `cdn.nba.com` renvoie 403 sur l'IP du développeur (Akamai), même avec un VPN.
- Pistes : navigation privée (cookies Akamai `_abck` / `bm_sz`), téléphone en 4G, attendre.

### B2 — Robustesse face au blocage Akamai · M
Si des utilisateurs normaux se font bloquer comme le développeur, l'approche « tout dans l'extension » est fragile.
- Mesurer : qui est bloqué, combien de temps, avec ou sans cookies.
- Options : limiter encore les appels (cache plus long, pas de rechargement en rafale), réessai espacé, message d'aide dédié au 403. En dernier recours, revenir aux approches B ou C du design (serveur qui précalcule, JSON statique).

## Fonctionnalités

### F3 — Rafraîchissement automatique du panneau · S
Le panneau peut rester ouvert des heures sans se mettre à jour (il faut le fermer et le rouvrir). Proposition : recharger quand on revient sur le panneau après plus de 15 min, ou ajouter un bouton ↻.

### F4 — Autres indicateurs sans spoiler · L
Repris de `docs/references/daily_dashboard.py` (projet précédent) :
- **Match serré** : écart < 11 pts à la fin du 3e QT ou < 6 pts en fin de match ;
- **Choc au sommet** : deux équipes du top 10 au net rating (`stats.nba.com`, LeagueDashTeamStats Advanced) ;
- **Grosse perf** : 40 pts ou triple-double.
- ⚠️ **Spoiler** : un drapeau « match serré » ou « grosse perf » en dit déjà beaucoup. À concevoir : indicateurs sans chiffres, masqués par défaut (révélation volontaire), ou une note globale « vaut le replay » qui ne dit pas pourquoi.
- Le « choc au sommet » ne révèle rien (calculé avant le match) : c'est le candidat le plus simple.

### F5 — Injury report d'avant-match (pour le direct) · L
Pour ceux qui regardent en direct : statuts Out / Doubtful / Questionable / Probable avant le match.
- Sources possibles : rapport officiel NBA (PDF publié plusieurs fois par jour, à analyser), ou API non officielle ESPN (JSON par équipe).
- Les statuts « Questionable » demandent un affichage nuancé, et la fraîcheur des données compte (décisions 30 à 90 min avant le match).

## Publication

### P1 — Publication sur le Chrome Web Store · M
- Script de paquet : n'inclure que `manifest.json`, `background.js`, `rules/`, `panel/`, `src/`, `fonts/`, `icons/` (sans `dev/`, `tests/`, `docs/`, `scripts/`, Markdown).
- Fiche Store en français, captures d'écran (le mode démo est idéal), politique de confidentialité (aucune donnée collectée, seulement du cache local).
- Justifier les permissions : `host_permissions` NBA (`cdn`, `stats`, et `www.nba.com` pour la synchro de l'onglet /games), `declarativeNetRequestWithHostAccess` (réécriture Referer/Origin), `sidePanel`, `storage`.
- Vérifier la marque : pas de logo NBA, nom sans « NBA » en tête.

## Petites améliorations

- **Q2** — Rafraîchir les fixtures de test en début de saison 2027-28 : les tests dépendent de valeurs précises des fichiers actuels. · S

## Relecture globale du 27/12/2026 : points mineurs reportés

- **R1** — La règle d'en-têtes (DNR) s'applique aussi aux requêtes d'autres sites vers cdn/stats.nba.com (Origin réécrit → CORS cassé chez eux). À restreindre à l'extension avant la publication (règle de session `tabIds: [TAB_ID_NONE]` ou `initiatorDomains`), à vérifier dans Chrome.
- **R2** — `tabs.onUpdated` ne vérifie pas la fenêtre : avec deux fenêtres, une date changée dans l'autre fait bouger le panneau.
- **R3** — Accessibilité : le lien « Regarder le match » et des éléments bloc sont dans `<summary>` (HTML invalide, lien parfois inaccessible aux lecteurs d'écran). Sortir le lien du résumé.
- **R4** — Carte dépliable sans contenu (à venir sans données, absents indisponibles) ; match à venir avec seulement des masqués : pas de décompte ni de chevron.
- **R5** — Le cache des boxscores grandit sans limite (~2 Mo par saison, quota 10 Mo) : purger les `box:*` des saisons anciennes ou isoler les échecs d'écriture.
- **R6** — Panneau laissé ouvert la nuit : la journée par défaut et le calendrier ne se rafraîchissent pas (relancer `init` au retour si > 1 h).
- **R7** — `aria-live` sur toute la liste : annonce de toutes les cartes à chaque changement de jour ; préférer une petite zone de statut.
- **R8** — Report tardif d'un match : jusqu'à 6 h de retard (TTL du calendrier).
- **R9** — Aucun test sur `panel/panel.js` (ordre d'`init`, alignement, bornage, échos) ; pas de test « seule la saison précédente échoue » (aujourd'hui tout ou rien).

## Fait

- **Q1** — « // » de l'en-tête en blanc (27/12/2026).
- **F1** — Lien « Ouvrir le match » (27/12/2026). Reste à vérifier dans Chrome : `?watchFullGame` lance-t-il bien le replay ? Que montre la page avant la vidéo ?
- **F2** — Synchro de l'onglet nba.com/games avec ◀ ▶ (27/12/2026). Reste à vérifier : la date `?date=` de nba.com est-elle bien la date US ?
- Synchro inverse (le panneau suit la date de nba.com/games), calendrier, icône TV, minimum de 10 matchs (27/12/2026). Reste à vérifier dans Chrome : `tabs.onUpdated` voit-il les changements de date faits dans la page nba.com (navigation sans rechargement) ?
