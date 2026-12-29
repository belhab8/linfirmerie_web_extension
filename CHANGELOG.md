# Changelog

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versions selon [SemVer](https://semver.org/lang/fr/).

## [Non publié]

## [1.0.1] — 2026-12-29

### Corrigé
- Un joueur blessé sans code d'absence NBA mais avec une description (ex. « Left Wrist Contusion ») était affiché « Choix de l'entraîneur ». La raison est maintenant déduite de la description : blessure par défaut, ou maladie, raison personnelle, suspension, G League, repos, choix de l'entraîneur.
- Les matchs terminés déjà en cache sont rechargés une fois pour profiter de la correction.

### Ajouté
- Raison « Repos ».

## [1.0.0] — 2026-12-27

Première version.

### Fonctionnalités
- **Panneau latéral Chrome** qui liste les matchs NBA d'une journée et, pour chacun, les joueurs absents. Il s'ouvre au clic sur l'icône et reste ouvert pendant la navigation.
- **Absents pondérés par les minutes par match** :
  - ★ cadres (plus de 27 min) et rotation (15 à 27 min), groupés par équipe, l'équipe à l'extérieur d'abord ;
  - les autres, et les joueurs sans moyenne fiable (moins de 10 matchs sur la saison en cours et la précédente), dans « voir tous les absents ».
- **Raisons en français** : blessure (avec le détail), maladie, raison personnelle, suspension, G League, choix de l'entraîneur.
- **Cartes repliées par défaut**, avec « X cadres et X rotations manquants », un badge « En cours » / « À venir » / « Reporté » ou l'heure dans le fuseau du navigateur.
- **Regarder le match** : lien vers la page du match sur nba.com.
- **Navigation** : jour par défaut = la nuit passée, flèches ◀ ▶ et calendrier jusqu'aux matchs du soir. Une date sans match mène au prochain jour avec des matchs.
- **Synchro avec nba.com/games**, dans les deux sens : le panneau suit la date de l'onglet, et l'onglet suit le panneau.
- **Rafraîchissement** toutes les heures et au retour sur le panneau : ouvert le soir, il affiche le matin les matchs de la nuit.
- **Zéro spoiler** : ni score, ni quart-temps, ni chrono, ni leaders, ni bilan, à l'écran comme dans le cache.

### Robustesse
- Cache local : calendrier 6 h, matchs terminés conservés, minutes 7 jours (saison précédente 30 jours), servies tout de suite même périmées puis rafraîchies en arrière-plan.
- Une source en panne n'empêche pas le reste de s'afficher : « Absents indisponibles » sur la carte concernée, « Pondération indisponible » (tous les absents affichés) si les minutes manquent.
- Blocage 403 de nba.com expliqué (y compris quand seules les feuilles de match sont bloquées), avec un nouvel essai automatique espacé (15 min).
- Moins de requêtes vers nba.com : 3 au plus en même temps, chargement d'un jour seulement quand la navigation s'arrête (synchro de l'onglet nba.com comprise), aucune requête pour un match pas encore commencé, échec mémorisé 10 min.

### Confidentialité
- Aucune donnée collectée, aucun serveur, aucun compte. Les en-têtes nba.com ne sont ajoutés qu'aux requêtes de l'extension.

### Développement
- Logique pure testée sous Node (`npm test`) sur de vraies données NBA enregistrées, sans aucune dépendance.
- Mode démo hors ligne (`panel/panel.html?demo`), aperçu des cartes dans le terminal (`npm run apercu`), paquet du Chrome Web Store (`npm run paquet`).
