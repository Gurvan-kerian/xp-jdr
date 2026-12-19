# Tests

- `migration.test.js` : mise à jour des données (version 0 → 1, puis 1 → 2 : journaux v2 du lot 2 du 24/11) sur une copie anonymisée des données réelles (`fixtures/donnees-anonymisees.json`) : structure du nouveau modèle, stabilité des bonus, aller-retour de l'éditeur de race, données trop anciennes, reprise après interruption, installation vierge.
  Avec le dossier de l'ancienne version en second argument, compare les valeurs calculées avant et après, personnage par personnage :
  `node tests/migration.test.js tests/fixtures/donnees-anonymisees.json ../ancienne-version`
- `e2e.test.js` : l'appli dans un vrai navigateur (Playwright) avec un Supabase simulé : bandeau et lecture seule pour un joueur, carte et lancement de la mise à jour pour la gestion, écran Données, signalement manuel, tour de tous les écrans, rechargement, refus des données trop anciennes ; lot 2 : accueil et pictos, même page au rechargement, rang et Kanka sur la fiche, détail du calcul, libellés de Paramètres, case « inconnu » et son avertissement, rôle MJ, consigner masqué, propositions de découverte (joueur, rejet, confirmation avec session) et leurs notifications. Lot 3 : catalogue des pouvoirs et filtre par catégorie, nature déduite des emplacements, fiche d'un pouvoir (champs obligatoires, zone d'effet, sous-types), toutes les fiches de pouvoirs et de capacités, onglet Capacités et harmonisation, contrôle de catégorie et nouveau pouvoir sur la fiche de race, noms masculin / féminin et genre du personnage, personnages masqués visibles par la gestion, illustrations. Lot 4 (section 7) : Paramètres › Profils (traits, spécialités, titre, éléments du tableau), achat de PP dans le tableau du profil (activité principale, contact humain / fée, autre achat, annulation), traits et nature féerique, fiche complète, onglet Informations de la race (joueur : informations masquées invisibles).

- `lot2bis.test.js` (24/11/2026) : sur des données déjà en version 2 (export Supabase converti au format coll/id → data) : Univers › Pouvoirs et capacités (visibilité joueur, gestion hors et en mode édition, fiches, Paramètres sans l'entrée), image entière et visionneur sur les fiches de race et de pouvoir, illustration masquée / démasquée des PJ, PNJ à illustration unique, filtre « Achetables » des PP.
  `node tests/lot2bis.test.js chemin/vers/donnees-v2.json`

- `lot3.test.js` (24/11/2026) : calculs (jours de la semaine, lune, solstices et équinoxes, âges, numéros de session) puis, dans le navigateur, sur des données en version 2 : accueil « Deux horloges » et ordre des onglets, date du jeu, événement créé par un joueur, résumé, liste et vue mois, filtre par PJ, Feuilleton, agenda et droits de son auteur, fêtes, âge et anniversaire, rattachements des sessions, historique (retour du téléphone / page précédente, fenêtre fermée d'abord, onglets sans étape, rechargement).
  `node tests/lot3.test.js chemin/vers/donnees-v2.json`

- `lot4.test.js` (25/11/2026) : PNJ v2 et Bestiaire, sur des données inventées (ou un export en argument) : visibilité des PNJ préparés / révélés et du féal, droits, onglets, liste PJ | PNJ (recherche, filtres), fiche PNJ, création par un joueur et par la gestion, Révéler, alias, lien réciproque, PJ liés, Relations d'un PJ, traits sur l'onglet Fiche, forme démasquée par défaut, Progression du féal, Bestiaire sans Notes MJ, session Scénario rattachée à un événement prérempli, tour des écrans sans erreur.
  `node tests/lot4.test.js`

- `lotC.test.js` (25/11/2026) : création de personnage, sur des données inventées : ordre des étapes (PJ 10, féal 5), caractéristiques (minima + 10, plafond, troll), compétences (majeur, mineur, prédilection, plafonds, bonus d'Esprit, X/Y, futiles, spécialités), PP (rang + 8 / + 4, Contact, langues, Fortune), complétude et envoi, retour en arrière, construction de la fiche (section Création, 0 XP, XP de départ), féal ; dans le navigateur : tuile « + Nouveau PJ », plein écran, brouillon, retour du téléphone, envoi, renvoi et validation par le MJ, bouton PNJ en haut. `SHOTS=dossier` enregistre des captures.
  `node tests/lotC.test.js`

- `lotC-etapes.test.js` (25/11/2026) : calculs de la création étape par étape sur les vraies races (export en argument) : après chaque étape, PdV, Initiative et Fortune de l'encart « Le personnage à ce stade », de l'étape PP et de la fiche validée identiques ; Fortune des atouts et avantages (Manoir somptueux, Brevets, Fortune immobilière, Trésor précieux), Initiative (Vivacité, Rapière ancestrale), dernier changement signalé, retour en arrière, féal.
  `node tests/lotC-etapes.test.js chemin/vers/donnees-v2.json`

- `lot6.test.js` (25/11/2026) : lieux et objets, sur des données inventées (ou un export en argument) : visibilité et arborescence (lieu au parent préparé à la racine), yeux du Fief, rattachement par nom, fief et onglet Gestion, propriétaire / résident ajouté depuis le lieu (inscrit dans la Situation), retrait, objet unique, détenteur et emplacement, collection, Mentions, suppressions (liens repassés en texte), Visiteur ; dans le navigateur : fiches Lieu et Objet (joueur, gestion), Situation d'un PJ, liste des objets, Données, tour des écrans.
  `node tests/lot6.test.js`

Installation : `npm install` puis `npx playwright install chromium`, puis `npm test`.

- `lot8b.test.js` (26/11/2026) : import Kanka des objets, créatures, événements, journaux et quêtes (aperçu, import, relance sans doublon, fusion des entrées de journal), Bestiaire › Spécimens connus (œil, ajout et retrait par un joueur, Mentions), image et lien Kanka de l'événement. Sans navigateur.
  `node tests/lot8b.test.js docs.json import-objets.json import-creatures.json import-evenements.json import-journaux.json`

- `reperes.test.js` (29/11/2026) : lot 5 Cartes, repères. Données inventées : types de départ, type d'un repère (fiche rattachée ou `typ`), bibliothèque (53 pictos, 7 thèmes), famille comme cible ; navigateur : fenêtre Repère (type, nouveau type, recherche de picto), pastille et bulle, « Sur la carte » d'une famille, Paramètres › Cartes (renommer, picto, fusion), infobulle des dérivées en thème sombre.
  `node tests/reperes.test.js`
- `cartes.test.js` (26/11/2026) : lot Cartes interactives. Sans argument, données inventées : distances et durées, visibilité (carte, repère préparé, cible cachée), droits (joueur, Visiteur), pose / modification / déplacement / suppression des repères, trajets, règle, échelle, nouvelle catégorie, « Sur la carte », Paramètres › Cartes, suppressions en cascade ; dans le navigateur : glisser, molette, bulle, pose au clic, tracé, plein écran. Avec l'export et les fichiers d'import : aperçu, import simulé (cartes puis repères), relance, tour des écrans.
  `node tests/cartes.test.js docs.json import-cartes.json import-reperes.json` (`SHOTS=dossier` pour des captures)

- `ux3.test.js` (28/11/2026) : Nettoyage UX 3 (Accueil, gestion et réglages), sur des données inventées : accueil en tableau de bord (Temps, À traiter, Mon personnage avec féal, brouillon et fief, Nouveautés, texte d'accueil modifiable, blocs repliés au téléphone et ouverts sur ordinateur, navigation visible), page « À traiter » selon les droits (MJ, gestion, joueur), Règles en 6 sections et recherche globale « Règles », Paramètres à 8 entrées (barre d'enregistrement, ancienne entrée redirigée, coûts des arts obscurs et du fief datés), réglages d'un art sur sa fiche, mode édition de la gestion, Joueurs (partis repliés, corbeille, « Parti de la table » réservé au MJ).
  `node tests/ux3.test.js`

- `uxp-d.test.js` (01/12/2026) : passe UX lot D « Univers », données inventées : PNJ (lettres uniques), organisations (titres réels, une seule forme, types multiples, n membres), lieux (personnages liés par nature, décédés repliés), objets (détenteur seul, catégorie dans Filtres), galerie des lieux et objets, Mentions, familles, Histoire (page de l'élément), Bestiaire en groupes, Situation d'un PNJ, aides « ? », colonnes sur ordinateur, contrastes, tour des écrans.
  `node tests/uxp-d.test.js`
- `cartes-sync.test.js` (01/12/2026) : Paramètres › Cartes suit les données (catégories, types, moyens créés ailleurs visibles tant que rien n'est modifié ; à l'enregistrement, créations faites ailleurs gardées, fusions appliquées ; « Annuler » reprend les données) ; fenêtres catégorie et type : « Enregistrer » applique tout de suite, « Annuler » ou ✕ abandonne. Sans navigateur.
  `node tests/cartes-sync.test.js`
- `periodes.test.js` (16/12/2026) : Chronique, événement joué en plusieurs périodes, données inventées (MJ, gestion, joueur, Visiteur ; téléphone et ordinateur) : une ligne et une barre par période, étendue, résumé par période, mentions, recherche, fin du dernier événement, saisie (ajout, date refusée, tri, retrait avec avertissement), retour à une seule période, création.
  `node tests/periodes.test.js` (`SHOTS=dossier` pour des captures)
- `scenes.test.js` (17/12/2026) : Chronique, scènes d'un événement, données inventées (MJ, gestion, joueur, Visiteur ; téléphone et ordinateur) : destinataires de la notification (`scNotifTo`, repris de `notify-index.ts`), rangement par période et par date, filtre par PJ, page de lecture (précédente / suivante), sous-titres et séparateurs, recherche, mentions, Feuilleton, ajout, modification, suppression (scène, événement), période repliée, adresse `#sc-…`.
  `node tests/scenes.test.js` (`SHOTS=dossier` pour des captures)
- `droits-profils.test.js` (17/12/2026) : droits par profil, données inventées ; un marqueur dans chaque élément réservé au MJ, parcours automatique de l'appli (écrans, fenêtres, menus, suggestions, recherche, « @ », export) en gestion, joueur, Visiteur et dans les vues « Voir comme » ; actions interdites ; race jouée connue ; quêtes publiques par défaut ; PIN demandé à tous. À lancer pour tout changement de droit.
  `node tests/droits-profils.test.js`

- `mobile-bas.test.js` (19/12/2026) : téléphone, données inventées : bas de l'accueil au-dessus de la barre de navigation ; liste « @ » visible et sans cacher la ligne en cours (clavier fermé, clavier ouvert simulé à 420 px, haut du texte, ordinateur), choix d'une fiche.
  `node tests/mobile-bas.test.js`
