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

### F1 — Lien « Ouvrir le match » · S
Sur chaque carte, un lien vers la page du match / du replay sur nba.com, ouvert dans l'onglet courant, à côté du panneau.
- URL à confirmer : plutôt `https://www.nba.com/game/<away>-vs-<home>-<gameId>` (ex. `nba.com/game/sas-vs-nyk-0022600010`) que `/games/<id>`.
- ⚠️ **Spoiler** : la page d'un match sur nba.com affiche le score. Viser directement l'onglet vidéo / replay si une URL sans score existe. Sinon, prévenir avant d'ouvrir (« la page nba.com affiche le score »).
- Permission : aucune pour un simple lien. `tabs` seulement pour réutiliser l'onglet courant.

### F2 — Synchroniser nba.com avec le panneau · M
Quand on change de jour avec ◀ ▶, l'onglet `nba.com/games` ouvert passe à la même date (`nba.com/games?date=AAAA-MM-JJ`).
- Permission `tabs`, ou un script injecté dans nba.com.
- Question : toujours synchroniser, ou seulement si un onglet nba.com/games est déjà ouvert ?
- La page nba.com/games affiche-t-elle les scores des matchs terminés ? Si oui, même alerte spoiler que F1.

### F3 — Rafraîchissement automatique du panneau · S
Le panneau peut rester ouvert des heures sans se mettre à jour (il faut le fermer et le rouvrir). Proposition : recharger quand on revient sur le panneau après plus de 15 min, ou ajouter un bouton ↻.

### F4 — Autres indicateurs sans spoiler · L
Repris de `daily_dashboard.py` (projet précédent) :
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
- Justifier les permissions : `host_permissions` NBA, `declarativeNetRequestWithHostAccess` (réécriture Referer/Origin), `sidePanel`, `storage`.
- Vérifier la marque : pas de logo NBA, nom sans « NBA » en tête.

## Petites améliorations

- **Q1** — Slashes « // » de l'en-tête du panneau : gris aujourd'hui, à passer en blanc comme le logo ? · S
- **Q2** — Rafraîchir les fixtures de test en début de saison 2027-28 : les tests dépendent de valeurs précises des fichiers actuels. · S
