# Zoo Wars : orchestrateur de production et de publication

Ce dépôt fait tourner la chaîne Zoo Wars : **3 vidéos par jour sur TikTok** (`zoowarsdaily`) et **une seule sur YouTube Shorts** (`Zoo Wars`), via Buffer, à l'heure de Paris :
- 12:30 (TikTok **et** YouTube) : un jeu 3D, à tour de rôle **Hot Potato 3D** (`engine/`), **Musical Chairs 3D** et **Infection 3D** (`games/`), créneau `alt3d` ;
- 16:00 et 19:00 (TikTok seulement) : une simulation 2D de l'arène (`engine2d/`), en rotation Territory War, Color War et Hot Potato 2D. Big Eats Small n'est pas utilisé.

Cela fait 21 vidéos et 28 publications par semaine. **Un jour complet = 4 publications** (3 TikTok + 1 YouTube).

### Choix du propriétaire du 24/12/2026 (remplacent tout ce qui les contredit)
- **Une seule vidéo YouTube par jour**, celle de 12:30 (`buffer.channels.youtube.skipSlots`, sans date de fin). Le plan gratuit de Buffer limite YouTube à 1 Short par 24 h : au-delà, l'envoi échoue. Ne jamais programmer un deuxième Short le même jour.
- Hot Potato 3D revient, dans la rotation de 12:30, à partir du 27/12/2026.
- **Vidéo Classement du dimanche arrêtée** (`weeklySlots` vide). Le classement reste en fin de vidéo 3D et dans les légendes.
- **Animaux au hasard** : à partir du 27/12/2026, chaque vidéo 3D tire 8 animaux au hasard parmi les 15 (`production.randomTeams`, `drawTeam` dans `src/standings.js`). Le tirage favorise légèrement ceux qui ont le moins joué dans la saison, pour que le classement reste juste. L'équipe est figée dans le plan de la vidéo. Il n'y a plus de banc ni de vote. Automatique, rien à faire.
- **Version 2 des six jeux** en production à partir des vidéos du 27/12/2026 (accord du propriétaire le 24/12/2026).
- Un seul gros test à la fois par plateforme.

### Saison et classement (validés par le propriétaire le 13/11/2026, élargis aux 3 jeux 3D le 14/11/2026)
- **Gagnants naturels.** Le gagnant de chaque vidéo 3D est tiré au sort avec les vraies chances de son jeu (`production.games.<jeu>.winOdds`, environ 1/8 chacun). On garde ensuite la meilleure des 600 parties gagnées par cet animal (pour Infection, seules les parties de 55 à 78 s sont gardées, et les chances sont mesurées sur celles-là). Il ne faut jamais choisir un gagnant pour équilibrer ou arranger le classement.
- **Saisons** de 4 semaines à partir du lundi 16/11/2026. Les victoires des 3 jeux 3D comptent pareil : Hot Potato 3D, Musical Chairs 3D et Infection 3D, 1 victoire = 1 point (`config.standings.games`, `src/standings.js`). La 2D ne compte pas.
- **Où le classement apparaît :**
  - une ligne « Season leader » dans les légendes 3D ;
  - la ligne « SEASON n · #rang · x WINS » sous « X WINS! » à la fin des vidéos des 3 jeux 3D, passée au jeu par `STANDING`.

Claude est l'orchestrateur. Il lance les trois agents, dans `.claude/agents/`, dans l'ordre ci-dessous. Les scripts de `src/` font tout le travail déterministe. Seuls les appels Buffer passent par le connecteur MCP Buffer officiel.

### Tests en cours (détail et historique dans `data/experiments.json`)
- **T11, TikTok, du 27/12/2026 au 09/01/2027** : ouverture choc. La copie TikTok `<id>-tt.mp4` s'ouvre sur 1,5 s autour d'une élimination (jamais la première, au moins 4 animaux encore en jeu, donc sans montrer le gagnant), puis la vidéo démarre. Montage seulement : `buffer.channels.tiktok.openings`, `src/tiktokcut.js`, `src/moments.js`. Automatique, rien à faire.
- **T12, TikTok, du 10 au 23/01/2027** : version courte. La copie TikTok ne garde que la fin de la partie, 30 s au plus, en partant d'une élimination. Automatique, rien à faire.
- À partir du 24/01/2027, l'ouverture choc (T11) reste en place en attendant la décision du propriétaire.
- **T5, YouTube, jusqu'au 31/12** : catégorie Jeux vidéo (`categoryIdTest`). Automatique.
- **T7, TikTok et YouTube, du 01 au 14/01/2027** : pas de décor espace pour les vidéos 3D (`production.themesTest`). Automatique.
- Terminés ou annulés : T1, T2, T3 (coupe de 1,8 s, dernière vidéo le 26/12), T4, T6 (dernier jour le 24/12), T8, T9 (bandeau, annulé avant diffusion : il recouvrait les textes du jeu), T10.

## Règles absolues
1. **Ne jamais modifier les jeux** (`engine/`, `engine2d/arena.html`), ni inventer un mode de jeu, sans autorisation écrite du propriétaire. Modifications autorisées à ce jour (13/11/2026) : la ligne de classement sur l'écran de fin du jeu 3D, et les 7 nouveaux animaux du jeu 3D (éléphant, pingouin, kangourou, tortue, crocodile, grenouille, lapin) avec le choix des 8 animaux d'une partie (`production.animals`, transmis au jeu par `?roster=`). Le 14/11/2026, le propriétaire a validé deux nouveaux jeux 3D construits sur le même moteur : `games/musical-chairs/` et `games/infection/` (leur dossier `music/` est un lien vers celui d'`engine/dist`). Ils suivent la même règle : on ne les modifie pas sans accord. Le 24/12/2026, le propriétaire a demandé la version 2 des jeux : caméra serrée, noms seulement en cas de danger, ralenti avant chaque élimination (3D) ; mèche plus courte à chaque manche (Hot Potato 3D) ; deux fausses alertes et coussin doré (Musical Chairs) ; antidote (Infection) ; têtes plus grosses, fond plus clair, bombe dès la première image (2D). Les valeurs d'équilibre (`BAL`) ne se changent qu'après un test sur des milliers de parties.
2. **Une vidéo non validée n'est jamais publiée.** `publisher.js payload` refuse tout ce qui n'est pas `uploaded` avec un contrôle qualité réussi. Ne jamais contourner ce refus.
3. **Une publication n'est « scheduled » qu'avec l'identifiant renvoyé par Buffer**, enregistré par `publisher.js record`.
4. **Jamais deux fois la même vidéo sur le même canal.** Avant chaque `create_post`, lister les posts Buffer du canal et passer le fichier à `payload --existing`. S'il refuse avec DUPLICATE BLOCKED, ne rien créer.
5. **Statut incertain = on ne publie pas.** C'est le cas si `create_post` échoue ou ne répond pas : ne pas réessayer à l'aveugle. Lister d'abord les posts du canal. Si le post existe, lancer `record` ; s'il n'existe pas, recréer.
6. Ne jamais supprimer une vidéo validée ni un fichier de `approved/` ou de la branche `media`. Seul le moniteur peut supprimer un post Buffer, et uniquement un **doublon** au statut scheduled qui n'est pas celui du registre.
7. Ne jamais afficher, écrire ni committer de clé ou de jeton. Le dépôt est public, et le gagnant ne doit apparaître ni dans les légendes ni dans les noms de fichiers.
8. Respecter `config/config.json` : `mode` vaut test, draft ou live. En mode test, aucun appel `create_post`, `edit_post` ni `delete_post`.

## Statuts (registre `data/registry.json`)
Vidéo : `planned → produced → validated → uploaded → scheduled → published`, ou `error`.
Publication (une par vidéo et par canal) : `prepared → scheduled → published`, ou `error` / `needs_review`.

## Exécution quotidienne (tâche planifiée, vers 21 h)

### Règle de production (validée par le propriétaire le 12/11/2026)
Chaque soir, on regarde dans Buffer si les jours J+1 et J+2 sont **complets**. Un jour est complet quand toutes ses publications prévues sont programmées, soit 4 publications : 3 sur TikTok et 1 sur YouTube (celle de 12:30). Le jeu du créneau `alt3d` est choisi au moment de la planification (le jeu utilisé le moins récemment).

| Ce qu'on trouve dans Buffer | Ce qu'on produit |
|---|---|
| J+1 et J+2 complets | rien, contrôle seulement |
| seul J+1 complet | J+2 et J+3 |
| seul J+2 complet | J+1 et J+3 |
| aucun des deux (démarrage) | J+1, J+2 et J+3 |

- Un jour à moitié programmé n'est pas complet. On complète seulement ce qui manque, sans refaire ce qui est déjà programmé.
- Si la file Buffer est pleine (plan gratuit, 10 publications par canal), on ne programme pas à moitié : on envoie une alerte.

### Déroulé
1. **Préparation**
   - Cloner le dépôt s'il n'est pas déjà là.
   - Si `media/` n'existe pas : `git fetch origin +media:refs/remotes/origin/media && git worktree add media origin/media -B media`.
   - `list_posts` sur les deux canaux, avec `dueAt` de J+1 00:00 à J+3 23:59 (tous statuts), sauvegardé dans `buffer/plan-<date>.json`.
   - `node src/orchestrator.js plan-today --buffer buffer/plan-<date>.json`. La commande affiche l'état de J+1, J+2 et J+3, puis les dates à produire (`PRODUCE`) ou `NOTHING TO PRODUCE`.
2. **Production** (agent video-producer), pour chaque date `PRODUCE`, une date après l'autre :
   - lancer `node src/producer.js run <date>` en arrière-plan ;
   - attendre la ligne `PRODUCER_RESULT`, soit environ 30 min par date (une vidéo 3D en mode « full » et deux vidéos 2D) ;
   - enchaîner tout de suite la publication de cette date (étape 3) avant de passer à la date suivante ;
   - enregistrer l'avancement avec `node src/orchestrator.js save "producer <date>"`.
3. **Publication** (agent social-publisher), pour chaque vidéo validée de ces dates :
   - mettre en ligne ;
   - écrire les légendes ;
   - préparer la requête ;
   - appeler `create_post` ;
   - lancer `record`.
4. **Contrôle** (agent daily-monitor) de J+1 : lister les posts Buffer, lancer `monitor.js check`, appliquer les corrections sûres, puis relancer le contrôle.
5. **Synchronisation** des posts passés :
   - `list_posts` (statuts sent ou error, 3 derniers jours), sauvegardé dans `buffer/sync-<date>.json` ;
   - `node src/publisher.js sync <fichier>` ;
   - **statistiques** : `list_posts` des posts envoyés (statut sent, `includeMetrics: true`, toutes les pages), sauvegardé dans `buffer/metrics/sent-<date>.json`, puis `node src/analytics.js snapshot <fichier>` (relevé quotidien utilisé par le rapport du dimanche) ;
   - `node src/orchestrator.js prune-media` : ne fait rien tant que `media.pruneAfterPublished` vaut false ;
   - `node src/orchestrator.js save "daily run"`.
6. **Compte rendu** :
   - si le verdict est OK, un court message suffit ;
   - s'il y a une ALERTE ou une étape impossible, envoyer une notification claire au propriétaire : quoi, quelle vidéo ou publication, ce qui a été tenté, ce qu'il doit faire ;
   - s'il y a une ligne `MANUAL_TODO` (créneau manuel, inactif à ce jour), envoyer une notification au propriétaire : date et heure, lien de la vidéo, légende TikTok à copier.

## Rapport hebdomadaire (tâche planifiée du dimanche)
L'agent `channel-analyst` analyse la semaine, du dimanche au samedi. Il croise les stats Buffer et, si le Mac est allumé, les données fines de TikTok Studio et YouTube Studio. Il rédige un document et propose 2 à 3 tests. **Aucun test n'est appliqué sans l'accord du propriétaire.** Les tests validés sont notés dans `data/experiments.json`.

## Reprise après erreur
Chaque étape est idempotente : relancer la même commande reprend là où le registre s'est arrêté. Une vidéo en erreur au rendu ou au contrôle qualité est refaite une fois automatiquement avec une autre partie. Le verrou `data/registry.json.lock` expire au bout de 30 min.

## Repères
- YouTube : Buffer gratuit limite YouTube à **1 Short par 24 h** (limite temporaire de Buffer, 3 en plan payant ; page d'aide Buffer « Temporary YouTube Shorts limits »). Ce n'est pas un problème de la chaîne.
- Buffer : organisation « My organization » `6af60d1f91eb89558077e389`. Plan gratuit, donc 10 posts au plus en file par canal : avec la règle des 3 jours, on monte à 9 au maximum.
- Horaires : `config.slots` (12:30, 19:00, 16:00) ; le jeu de chaque créneau est dans `config.slotGames` (`alt3d` = rotation des 3 jeux 3D, `config.production.alt3d`). Les vidéos déjà programmées ne bougent pas.
- Journaux : `data/logs/<date>.log`. Rapports : `reports/`. Requêtes et réponses Buffer : `buffer/<date>/`.
- Le moteur et sa notice : `engine/` (rendu : `engine/grender.js`, 9 à 12 min par vidéo). Les deux autres jeux 3D et leurs notices : `games/musical-chairs/` et `games/infection/`, rendus par le même `engine/grender.js` (`GAME=<dossier du jeu>`).
