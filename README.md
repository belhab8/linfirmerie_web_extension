# Absents du soir — basket US

Extension Chrome pour la communauté NBA francophone : elle liste les matchs de la nuit et, pour chacun, les **joueurs absents qui comptent**, **sans jamais révéler de score**. Le but : choisir son replay le matin, sans se spoiler.

> **État :** en développement (étapes 1 à 6 sur 7 du plan). Calendrier, pondération, extraction des absents, modèle de carte, accès aux données et cache sont faits et testés. La popup affiche pour l'instant « En construction ». On peut voir le résultat dans le terminal avec `npm run apercu`.

## Fonctionnement

- **Matchs du jour** : calendrier de la saison NBA (`cdn.nba.com`). Par défaut, c'est la dernière journée commencée ; des flèches ◀ ▶ permettent de changer de jour.
- **Absents** : boxscore de chaque match (`cdn.nba.com`).
  - Match terminé : les joueurs qui n'ont pas joué.
  - Match en cours ou à venir : les joueurs déclarés inactifs.
- **Pondération** : minutes par match (`stats.nba.com`).
  - ⭐ **cadre** : plus de 25 min.
  - **rotation** : de 10 à 25 min, ou aucune minute sur deux saisons.
  - **masqué** : moins de 10 min, affiché seulement en dépliant « voir tous les absents ».
- **Zéro spoiler** : seuls les équipes, l'heure, l'état (« En cours », « À venir », « Reporté ») et les absents sont affichés. Jamais de score, de quart-temps, de leaders ni de bilan.

Tout tourne dans l'extension : pas de serveur, pas de compte. Les sources NBA ne sont pas officielles et peuvent changer sans préavis.

## Installer la version de développement

1. Ouvrir `chrome://extensions` et activer le **Mode développeur** (en haut à droite).
2. Cliquer sur **Charger l'extension non empaquetée** et choisir ce dossier (celui qui contient `manifest.json`).
3. Épingler l'extension (icône puzzle → épingle), puis cliquer sur son icône pour ouvrir la popup.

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

Affiche la **carte** de chaque match (équipes, heure dans ton fuseau, état, absents ⭐ cadres puis rotation triés par minutes, puis « voir tous les absents »). C'est exactement ce que la popup aura le droit d'afficher, en version texte.

### Test manuel dans Chrome

> **Jusqu'à l'étape 7**, la popup est une page provisoire (« En construction ») qui ne fait **aucun appel réseau**. C'est normal. Pour observer les appels NBA d'ici là, utiliser la page de capture (section suivante) : clic droit → Inspecter → onglet Réseau, puis « Capturer ».

1. Après chaque modification du code, cliquer sur l'icône ⟳ de l'extension dans `chrome://extensions`. Fermer et rouvrir la popup ne suffit pas pour le manifest ni les règles.
2. Ouvrir la popup, puis clic droit dans la popup → **Inspecter**. On obtient ainsi la console et l'onglet **Réseau** de la popup, utiles pour voir les appels à `cdn.nba.com` et `stats.nba.com` et leurs codes HTTP.
3. Points à vérifier à chaque version :
   - aucun score ni chiffre de match visible nulle part ;
   - les heures sont dans ton fuseau ;
   - la journée par défaut est bien la nuit passée.

### Vérifier l'accès aux sources NBA (page de capture)

Tant que le dossier `spike/` existe (il sera supprimé à l'étape 7) :

1. Copier l'**ID** de l'extension dans `chrome://extensions`.
2. Ouvrir `chrome-extension://<ID>/spike/capture.html` et cliquer sur **Capturer**.
3. Résultat attendu : **200** pour `schedule.json`, `boxscore_final.json`, `minutes_current.json` et `minutes_previous.json`. Un 403 sur `boxscore_other` est normal (match pas encore joué).

### Vérifier les sources et le cache (page de vérification)

Tant que `spike/` existe : ouvrir `chrome-extension://<ID>/spike/sources.html` et cliquer sur **Lancer**. La page appelle le vrai code de l'extension deux fois de suite et affiche :
- pour le calendrier, chaque boxscore de la journée par défaut et les minutes : la durée du 1er et du 2e passage. Le 2e doit être quasi instantané, sauf pour les matchs pas encore terminés, qui ne sont jamais mis en cache ;
- le contenu de `chrome.storage.local` (clés et tailles). Le bouton **Vider le cache** permet de repartir de zéro.

Les sources NBA refusent les requêtes faites **hors navigateur** (`curl` reçoit 403, `stats.nba.com` ne répond pas). C'est pourquoi les fixtures se capturent depuis l'extension.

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
rules/nba_headers.json   en-têtes Referer/Origin pour les sources NBA
popup/                   interface (en construction)
src/logic/               logique pure, sans chrome.*, testée sous Node
  schedule.js            calendrier, jour par défaut, libellés
  weighting.js           saisons, minutes par match, paliers
  absents.js             qui est absent (terminé / en cours), résumé sans score
  reasons.js             raisons d'absence en français
  card.js                modèle de carte affichable (liste blanche anti-spoiler)
src/data/                accès réseau et cache (chrome.storage.local injecté)
  cache.js               cache avec durée de vie, valeur périmée resservie si échec
  sources.js             URLs NBA, fetchJson (timeout 10 s), getSchedule / getBoxInfo / getMinutesIndex
scripts/apercu.js        aperçu des cartes dans le terminal
spike/                   pages de capture et de vérification jetables (supprimées à l'étape 7)
tests/                   tests node:test + fixtures
docs/superpowers/        design (specs/) et plan d'implémentation (plans/)
```

## Documentation

- Design : `docs/superpowers/specs/2026-12-27-absents-nba-popup-design.md`
- Plan : `docs/superpowers/plans/2026-12-27-absents-nba-popup.md`
- Historique : `CHANGELOG.md`
- Règles pour les agents IA et les contributeurs : `AGENTS.md`
