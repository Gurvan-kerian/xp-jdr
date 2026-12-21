/* ---------- Règles en tableaux (21/12/2026) ----------
   Les pages du livre des blocs « Manœuvres de combat » et « Compétences, spécialités et Fortune » transposées en données :
   - Manœuvres : 46 manœuvres (mêlée 35, distance 11), regroupées par catégorie d'effet, filtre par type d'action, recherche, ligne dépliable.
   - Compétences : encart « L'essentiel », Utiles (24, par profil, spécialités du catalogue CATSPEC) / Futiles (liste du livre), sous-tableaux
     Inventions (Sciences › Invention) et Mécanique (Habiletés › Mécanique).
   - Fortune : 16 rangs (valeurs de FORTUNE, engine.js) + exemples de métiers.
   Textes du livre dans ce fichier (RGK_*) ; corrections du MJ et de la gestion dans meta/reglesTab :
   {man:[manœuvre] (liste complète dès la 1re modification), comp:{<compétence>:{d,t,ch:{<spécialité>:champ}}}, fort:{<rang>:exemples},
    inv:[[catégorie, invention, SD]], meca:[[amélioration, SD]], fut:{l:[noms], t:texte}}.
   Filtre, recherche, bascules : dans la page, sans redessin (état S.rgkU, gardé au redessin). Lecture pour tous ; modification : canEdit(). */
const RGK_CAT=[['S','De base'],['F','Dégâts +'],['T','Attaque +'],['P','Se protéger'],['N','Neutraliser'],['D','Se déplacer'],['C','Plusieurs cibles'],['B','Briser l’équipement']];
const RGK_CN=Object.fromEntries(RGK_CAT);
const RGK_AL={A:'Action',D:'Déplacement',B:'Bagatelle',O:'En opposition'};
const RGK_SVG={A:'<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
  D:'<path d="M18 8l4 4-4 4"/><path d="M2 12h20"/>',
  B:'<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  O:'<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  L:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'};
const rgkIc=(k,lab)=>`<svg class="rgkic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${lab?`role="img" aria-label="${esc(lab)}"`:'aria-hidden="true"'}>${RGK_SVG[k]||''}</svg>`;
const rgkActs=a=>String(a||'').split('').filter(k=>RGK_SVG[k]).map(k=>rgkIc(k,RGK_AL[k])).join('');
/* Attaque par défaut en tête de son intertitre (p:1) : Attaque simple, Tir simple */
const RGK_P1=new Set(['m01','d01']);
/* [id, type m/d, nom, actions, modificateur court, effet court, catégorie, catégorie secondaire, description, test (livre), effet (livre)] */
const RGK_MAN0=`m01|m|Attaque simple|A|Mêlée + Agilité|Arme + MR|S||Porter un coup ordinaire.|Mêlée + Agilité|Dégâts = arme + MR + éventuel bonus de Force.
m02|m|Se désengager|A|SD 10 + Mêlée adverse|Sort du contact|D||Rompre le corps-à-corps.|Mouvement + Agilité, SD 10 + rang de Mêlée adverse|Sort de la portée de Mêlée de l’adversaire.
m03|m|Assommer|A|SD Résistance (+6)|Inconscient|N||Neutraliser sans tuer.|Cible surprise : SD = Résistance physique ; sinon Défense ou Résistance physique +6|Arme contondante. Cible inconsciente pendant MR × 2 minutes, minimum 1. En cas d’échec, aucun dégât.
m04|m|Attaque à plusieurs|A|Attaque +1|Cumul avec « par derrière »|T||Profiter de la supériorité numérique.|+1 à l’attaque|Bonus lié à la supériorité numérique, cumulable avec une attaque par derrière.
m05|m|Attaque acrobatique|AD|Mêlée + Agilité (Acrobatie)|Dégâts +1, attaque suivante +1|D|F|Attaquer en se repositionnant avec agilité.|Mêlée + Agilité, limitée par Mouvement (Acrobatie)|+1 dégât et +1 à la prochaine attaque grâce au positionnement obtenu.
m06|m|Attaque avec 2 armes simultanément|A|−4 (−2 Mauvaise main)|Dégâts des 2 armes|F||Frapper avec ses deux armes en même temps.|Un seul test à −4 ; −2 avec Mauvaise main ou des armes naturelles|Additionne les dégâts des deux armes ; la Force entière n’est comptée qu’une fois.
m07|m|Attaque brutale|A|Mêlée + Force −2|Critique : étourdi|F|N|Privilégier la puissance à la précision.|Mêlée + Force, −2|Dégâts normaux ; sur réussite critique, cible étourdie 1 tour.
m08|m|Attaque par derrière|A|Attaque +2|Cumul avec « à plusieurs »|T||Frapper depuis un angle aveugle.|+2 à l’attaque|Bonus cumulable avec l’attaque à plusieurs.
m09|m|Charger — course ou vol|ADB|Mêlée + Agilité|Dégâts +3|F|D|Percuter l’adversaire lancé à pleine vitesse.|Mêlée limitée par Mouvement + Agilité ; Déplacement d’au moins 5 m|+3 dégâts, avec une arme pertinente.
m10|m|Coup à la main|A|SD +3|Dégâts −3, main inutilisable|N||Neutraliser la main d’un adversaire.|SD +3|−3 dégâts ; la main touchée devient inutilisable.
m11|m|Coup ciblé à la tête ou au cœur|A|SD +6|Dégâts ×3|F||Chercher immédiatement un point vital.|SD +6|Dégâts totaux ×3.
m12|m|Coup ciblé sur un membre|A|SD +2|Dégâts −2, membre −2|N||Handicaper un bras ou une jambe.|SD +2|−2 dégâts ; −2 pour utiliser le membre blessé.
m13|m|Désarmer|A|Attaque puis opposition|Désarmé|N||Faire lâcher son arme à l’adversaire.|Attaque normale, puis opposition Mêlée + Force avec la MR du premier test en bonus|Adversaire désarmé. Critique : arme envoyée au loin ou récupérable par une Bagatelle.
m14|m|Esquive acrobatique|AD|Acrobatie requise|Esquive +1, passer autour|P|D|Éviter une attaque tout en se repositionnant.|Nécessite Acrobatie|+1 Esquive et permet de passer autour, au-dessus ou entre les jambes de l’adversaire. Critique : arrive derrière lui ou se désengage.
m15|m|Esquive active / Parade active|O|+3 + D8/D10/D12|Défense active|P||Consacrer son action entière à sa défense.|Mouvement (Esquive) ou Mêlée (Parade) +3 + D8/D10/D12|Remplace la Défense passive par un test actif contre l’attaque.
m16|m|Feinte|A|Attaque −1 à −3|Dégâts +2 à +6|F||Sacrifier ses chances de toucher pour mieux frapper.|Malus choisi de −1 à −3|Bonus aux dégâts égal au double du malus : +2 / +4 / +6 dégâts.
m17|m|Prise — saisie|A|Mêlée + Agilité / Esquive|Cible bloquée|N||Agripper son adversaire à mains nues.|Mêlée + Agilité contre l’Esquive|Aucun dégât. La cible saisie est privée de toute Action (sauf activation possible d’un Pouvoir) et de tout Déplacement pour ce tour.
m18|m|Prise — immobilisation|A|Opposition Mêlée + Force|Immobilisée|N||Maîtriser complètement une cible déjà saisie.|Action, au tour suivant une saisie. Opposition Mêlée ou Ressort + Force ; si la victime l’emporte, elle se dégage|Si l’attaquant l’emporte, la cible est immobilisée. Les attaques par morsure ou d’un autre combattant contre elle ont un SD égal à sa Résistance physique −3.
m19|m|Prise — projection|A|Opposition Mêlée + Force|Projetée à terre|N||Projeter une cible saisie ou immobilisée.|Action, après une saisie ou une immobilisation. Opposition Mêlée ou Ressort + Force ; si la victime l’emporte, elle se dégage|Projection à MR/2 mètres, causant MR dégâts et mettant la cible à terre. Réussite critique : elle est aussi étourdie 1 tour.
m20|m|Arme dans la main non directrice|A|−2 (0 Mauvaise main)|Arme utilisable|S||Combattre de sa mauvaise main.|−2, annulé par Mauvaise main|Permet d’utiliser normalement l’arme tenue dans l’autre main.
m21|m|Coup circulaire|ADB|Mêlée + Force −3|Jusqu’à 3 ennemis|C||Balayer plusieurs adversaires d’un même coup.|Mêlée + Force, −3|Jusqu’à 3 ennemis : dégâts normaux au 1er, −2 PdV au 2e, −3 PdV au 3e. Critique : 1re cible étourdie. Arme lourde à deux mains.
m22|m|Botte secrète|ADB|SD +5|Dégâts ×3, Carac. −1|F||Exécuter une technique personnelle dévastatrice.|SD +5|×3 dégâts et −1 à une Caractéristique, temporaire. Critique : perte permanente à la place de l’effet critique normal. Une fois par adversaire et par combat ; Mêlée 4 + Spécialité de l’arme ; une seule botte par carrière.
m23|m|Pousser à son avantage|A|Dégâts annulés|MR en bonus ensuite|T||Préparer une ouverture pour l’attaque suivante.|Attaque normale ; dégâts annulés|La MR devient un bonus à la prochaine attaque effectuée dans les 3 tours. Si celle-ci échoue, bonus perdu.
m24|m|Charge montée|AD|Monture requise|Dégâts +3 + Mvt monture|F|D|Frapper en exploitant l’élan d’une monture.|Monture et initiative requises|+3 dégâts + Mouvement de la monture ; applicable à certains véhicules.
m25|m|Coup en passant|AD|Être monté|Esquive + Mvt monture|D|P|Frapper sans interrompre sa course montée.|Être monté|Mouvement de la monture ajouté à la prochaine Esquive, mais retranché aux dégâts du coup.
m26|m|Pleine attaque|A|Attaque +2|Dégâts +2, Défense −3|F||Tout miser sur l’offensive.|Attaque +2|+2 dégâts ; Défense −3 jusqu’au prochain tour.
m27|m|Jeu défensif|A|Attaque −3|Défense +4|P||Attaquer prudemment en privilégiant sa garde.|Attaque −3|Défense +4 jusqu’au prochain tour.
m28|m|Point faible|A|Attaque −4|Protection à 0|B||Chercher une faille dans la protection.|Attaque −4|La Protection est réduite à 0 pour ce coup. Les protections magiques restent effectives.
m29|m|Tenir en respect|AD|Arme plus longue|Adversaires −2|P||Maintenir les ennemis hors de portée.|Arme plus longue que celle de l’adversaire|Aucun dégât ; les adversaires concernés subissent −2 à leurs attaques tant qu’ils n’ont pas franchi la garde.
m30|m|Presser le contact|A|Arme plus courte, Défense −3|Dégâts +2|F||Entrer sous la garde d’une arme plus longue.|Initiative + arme plus courte ; Défense −3 ce tour|En cas de réussite, +2 dégâts.
m31|m|Renversement|A|Attaque −3|À terre, dégâts +1|N||Faire chuter l’adversaire avec son attaque.|Attaque −3|+1 dégât et cible automatiquement mise à terre.
m32|m|Coup d’estoc|AD|Init. +4, Attaque et Défense −2|Hémorragie|F||Porter une pointe profonde provoquant une hémorragie.|Initiative +4 ; Attaque −2 et Défense −2|Si la cible est touchée : hémorragie, −1 PdV par tour.
m33|m|Briser une arme ou une armure|A|Attaque −2|Dégâts à l’objet|B||Détruire directement l’équipement adverse.|Attaque −2|Les dégâts sont infligés à l’arme ou à la protection suivant les règles des objets.
m34|m|Frapper deux ennemis|AD|−3 / −5 (−3 Mauvaise main)|2 adversaires|C||Attaquer simultanément deux adversaires.|Deux attaques : −3 main directrice ; −5 autre main, ou −3 avec Mauvaise main|Permet de frapper deux adversaires différents, un avec chaque arme.
m35|m|Mur de fer|ADB|Parade seule|Défense + dégâts arme|P||Former une garde presque impénétrable avec son arme.|Parade uniquement|La Défense de Parade augmente des dégâts bruts de l’arme, sans Force, jusqu’au début du prochain tour.
d01|d|Tir simple|A|Tir + Précision|Arme + MR|S||Effectuer un tir ordinaire.|Tir + Précision contre SD de distance + circonstances|Dégâts = arme + MR.
d02|d|Double ou triple tir|A|−3 / −5 (−3 Mauvaise main)|2 ou 3 tirs|C||Tirer plusieurs fois très rapidement.|Action ; tireur immobile. Arme de Cadence 2 ou 3. −3 avec la main directrice ; −5 avec l’autre, ramené à −3 avec Mauvaise main|Effectue plusieurs tirs pendant le même tour. Peut aussi servir avec deux armes de Cadence 1.
d03|d|Mitrailler|A|Tir −2|Plusieurs balles|C||Arroser une cible ou une zone de projectiles.|−2 au Tir|Un seul test ; nombre de balles touchant déterminé par la MR, limité par la Cadence. Les impacts peuvent être répartis entre plusieurs cibles.
d04|d|Tir à la main|A|SD +3|Dégâts −3, main inutilisable|N||Faire lâcher ou neutraliser la main.|SD +3|−3 dégâts ; main inutilisable.
d05|d|Tir à la tête ou au cœur|A|SD +6|Dégâts ×3|F||Chercher un organe vital.|SD +6|Dégâts totaux ×3.
d06|d|Tir à un membre|A|SD +2|Membre −2, Mouvement −2|N||Handicaper un bras ou une jambe.|SD +2|−2 dégâts ; −2 pour utiliser le membre. Une jambe blessée réduit également le Mouvement de 2.
d07|d|Tir acrobatique|AD|Tir −2 (Acrobatie)|Adversaires −2|D|P|Tirer pendant une manœuvre spectaculaire.|−2 ; Tir + Précision limités respectivement par Mouvement (Acrobatie) et Agilité ; nécessite Acrobatie|Permet de contourner un obstacle ou un adversaire, ou de plonger à couvert tout en tirant. Les attaques contre le tireur subissent également −2.
d08|d|Tir de désarmement|A|SD +5|Désarmé|N||Faire sauter l’arme d’une cible.|SD +5|L’arme est touchée et l’adversaire désarmé.
d09|d|Tir en courant ou en volant|AD|Tir −2|Adversaires −2|D|P|Tirer tout en se déplaçant rapidement.|−2 au Tir|Permet de tirer en déplacement ; les adversaires subissent aussi −2 pour toucher le tireur.
d10|d|Arme de poing dans la main non directrice|A|−2 (0 Mauvaise main)|Double tir à 2 armes|S||Tirer avec sa mauvaise main.|−2, annulé par Mauvaise main|Permet notamment le double tir avec une arme dans chaque main.
d11|d|Viser|A|Tir +2 / tour|Maximum = Perception|T||Prendre son temps pour ajuster son tir.|Action en restant immobile. +2 cumulatif au prochain Tir par tour passé à viser, maximum = Perception|La cible doit rester au moins partiellement visible ; perdre le visuel fait perdre le bonus.`.split('\n').map(l=>{const a=l.split('|'),x={id:a[0],t:a[1],n:a[2],a:a[3],mo:a[4],ef:a[5],c:a[6],c2:a[7],d:a[8],te:a[9],fx:a[10]};if(RGK_P1.has(x.id))x.p=1;return x;});
/* Compétences utiles : domaine (ligne repliée), note, champ d'application de chaque spécialité du catalogue (CATSPEC) */
const RGK_COMP0={
 'Conduite':{d:'Conduire des véhicules ou monter à cheval',t:'Le premier moyen de transport est au choix et compte comme une Spécialité gratuite.',ch:{"Pilotage d'aéronefs":'ballons dirigeables et zeppelins'}},
 'Ressort':{d:'Surmonter des épreuves physiques, affronter la peur',ch:{'Courage':'résister à la peur','Endurer':'alcool, poison, froid, chaud, efforts, fatigue, coups, torture','Épreuves de force':'pousser, tirer, défoncer','Lancer':'un projectile, un grappin'}},
 'Mouvement':{d:'Mouvements rapides, sauter, esquiver les coups',ch:{'Vol':'pour les créatures ailées'}},
 'Survie':{d:'Instinct du danger, se débrouiller dans la nature',t:'Intervient dans certains tests relatifs à la perception (p. 94).',ch:{'Chasse':'et pistage','Vigilance':'détection du danger, y compris grâce à l’odorat et à l’ouïe'}},
 'Art de la guerre':{d:'Avantage dans un conflit armé, politique ou stratégique',t:'Compétence utilisée pour déterminer l’Initiative. Un test réussi octroie, en cas d’assaut ou d’embuscade (tendue ou déjouée), un bonus d’Initiative égal à MR/2, applicable à tous les alliés informés au préalable des données du combat et de la conduite à suivre.',ch:{'Embuscade':'les tendre et les détecter','Évaluer forces et faiblesses':'compétences de combat d’un opposant et son niveau Larbin / Acolyte / Pointure / Cador ; identifier des atouts divers','Initiative':'en situation de combat','Stratégie':'plan d’action, d’attaque ou de défense de plus ou moins grande ampleur'}},
 'Autorité':{d:'Imposer sa volonté pour obtenir ce qu’on veut',ch:{'Commander':'se faire obéir et donner des ordres efficaces','Hiérarchie':'connaissance de la hiérarchie militaire et des gens en place','Intimider':'faire parler, terroriser, faire fuir'}},
 'Mêlée':{d:'Se battre en combat rapproché',t:'Mauvaise main coûte 12 XP au lieu de 8 et ne fonctionne qu’avec les armes maniables à une main.',ch:{'Armes blanches légères':'dague, rapière, épée, hachette, fouet','Armes blanches lourdes':'épée bâtarde, masse d’arme, hache, marteau de guerre, hallebarde','Armes naturelles':'mains, pieds, griffes, cornes, queue','Mauvaise main':'pas de malus dû à l’utilisation de la main non directrice'}},
 'Tir':{d:'Se servir des armes de tir à distance',t:'Mauvaise main coûte 12 XP au lieu de 8 et ne fonctionne qu’avec les armes maniables à une main.',ch:{"Armes d'épaule":'fusils','Armes de poing':'pistolets, revolvers','Armes à feu lourdes':'mitrailleuses, lance-flammes','Armes de trait':'arcs, arbalètes : armes en désuétude sauf en Avalon','Mauvaise main':'pas de malus dû à l’utilisation de la main non directrice'}},
 'Culture':{d:'Culture générale ou spécialisée, langues parlées',t:'Chaque rang correspond à la connaissance d’une langue en plus de la langue maternelle. La langue officielle des cours féeriques et d’Avalon est le celte. Un test de langue s’effectue avec Culture, sous réserve de connaître la langue. Une nouvelle langue s’apprend par un rang de Culture (avec le temps requis), un Point de Personnage ou 8 XP (une Spécialité) ; il faut 3 mois − (Esprit + Culture) semaines d’étude pour bien s’y débrouiller.',ch:{"Connaissance d'Avalon":'savoir s’y rendre et s’y orienter','Folklore féerique':'traditions et usages des Fées','Culture générale':'littérature, histoire-géographie, philosophie','Langue : ':'une langue par spécialité'}},
 'Fortitude':{d:'Force d’âme, résistance à la magie et aux manipulations',ch:{'Maîtrise de soi':'résister aux tentations, à la séduction, à la souffrance, à la peur ; cacher ses émotions','Résistance psychique':'résister aux Pouvoirs psychiques'}},
 'Occultisme':{d:'Pratiques religieuses ou profanes occultes',t:'Intervient dans certains tests de perception, quand ils ont trait à la magie (p. 94).',ch:{'Sixième sens':'sentir un Faux-Semblant, la magie ou le surnaturel','Spiritisme':'dont exorcisme'}},
 'Rhétorique':{d:'Convaincre, trouver les bons mots et arguments',t:'Pédagogie : avec un rang 3 en Rhétorique, le personnage peut enseigner une Compétence où il a au moins un rang de plus que son élève, qui économise 1 point d’Expérience (2 points au rang 6 en Rhétorique). Le temps requis est fixé par le Docte.',ch:{'Conversation':'avec n’importe qui sur n’importe quoi','Diplomatie':'négocier entre plusieurs parties, apaiser des tensions','Droit':'procédures juridiques et administratives','Orateur':'captiver, impressionner, galvaniser ou raisonner une foule','Pédagogie':'enseigner ce que l’on sait','Persuader':'trouver les bons arguments en fonction de l’interlocuteur'}},
 'Classe':{d:'Élégance, savoir-vivre, prérogatives de la classe supérieure',t:'Le rang de Classe peut influencer de nombreuses interactions sociales : le Docte adapte le SD d’un test même effectué avec une autre Compétence. Un test de Classe au début d’une scène mondaine peut faciliter ou compliquer les interactions de toute la scène, selon la MR ou la ME.',ch:{'Aplomb':'faire passer pour acceptable ou crédible ce qui ne l’est pas','Argent':'soudoyer, négocier, faire fructifier son patrimoine','Élégance':'briller en société, impressionner les classes inférieures','Étiquette':'savoir se comporter en société : très important parmi les fées','Flegme':'ne rien laisser paraître en situation de stress'}},
 'Entregent':{d:'Réseau de contacts, réputation des gens notables',t:'À la création, chaque rang au-dessus de 3 en Entregent octroie un point supplémentaire à dépenser dans les Contacts.',ch:{'Beau monde':'haute société humaine et féerique','Crédit':'inspirer confiance','Politique':'politique humaine et féerique, et capacité à en tirer profit'}},
 'Séduction':{d:'Charmer, paraître amical, capter l’attention',ch:{'Charmer':'obtenir un appui, un service, un renseignement','Appâts':'attirer l’attention par des œillades ou postures, déconcentrer, tenter, exciter','Sympathie':'la susciter ou endormir la méfiance'}},
 'Sensibilité':{d:'Sentir l’état d’esprit d’autrui, évaluer la beauté',t:'Utilisée dans certains tests de perception (p. 94).',ch:{'Intuition':'sentir si quelque chose ou quelqu’un sort de l’ordinaire','Inspiration':'créativité artistique, idée soudaine et originale','Psychologie':'empathie, détection du mensonge, perception des émotions'}},
 'Comédie':{d:'Abuser autrui par ses paroles et ses manières',ch:{'Déguisement':'pour soi-même ou pour aider autrui','Jouer un rôle':'théâtralement ou pour cacher son identité','Mentir':'dont bluff et baratin'}},
 'Discrétion':{d:'Passer inaperçu dans tous les sens du terme',ch:{'Anonymat':'passer inaperçu dans une foule','Camouflage':'se dissimuler en se fondant dans le décor',"Dissimulation d'objets et d'armes":'sur soi','Furtivité':'se déplacer sans être vu'}},
 'Larçin':{d:'S’approprier les biens d’autrui',ch:{'Crochetage':'et verrouillage','Pièges':'détection, installation et désamorçage','Pickpocket':'vol à la tire : une bourse, un objet, une arme','Triche':'jeux, tours de passe-passe'}},
 'Monde du crime':{d:'Familiarité avec les milieux interlopes',ch:{'Assassinat':'garrotage, empoisonnement, détection et connaissance des poisons','Corruption':'dont escroquerie, chantage et contrebande'}},
 'Habiletés':{d:'Moyens astucieux, solutions pratiques, fabriquer des objets',t:'Artisanat : le SD et le temps pour fabriquer un objet commun sont laissés au Docte (une belle épée, avec le matériel adéquat : SD 13 et une journée de labeur). Une invention mobilise Sciences.',ch:{'Artisanat':'fabriquer quelque chose de beau, d’utile ou les deux','Ingéniosité':'avoir une idée pour se tirer d’affaire, s’introduire, faire diversion','Explosifs':'dont les grenades ; les explosifs d’allumage facile ne nécessitent pas la Spécialité','Mécanique':'réparer, améliorer, comprendre un mécanisme','Moyen improvisé':'utiliser l’environnement, se fabriquer une arme improvisée et s’en servir à la place de Mêlée'}},
 'Médecine':{d:'Connaissances et savoir-faire liés à la santé',ch:{'Pharmacopée':'connaissance des poisons, drogues et remèdes'}},
 'Observations':{d:'Analyser l’environnement, repérer l’inhabituel',t:'Règles des actions de perception : p. 94.',ch:{'Examen':'d’un objet ou d’un élément intéressant','Investigation':'notamment tout ce qui est visible ou lisible','Sociologie':'déduire des informations socio-économiques en observant quelqu’un'}},
 'Sciences':{d:'Connaissances scientifiques, biologiques, technologiques',t:'Invention : à partir du rang 4 en Sciences, avec les moyens adéquats (donc un rang suffisant de Fortune) et le temps estimé par le Docte entre deux scénarios (en général une seule tentative). Scène longue de plusieurs jours ou semaines, en trois tests consécutifs (Tricherie possible, sans regagner de points avant la fin) : élaborer les plans (Sciences (Invention) + Esprit), réaliser le cœur de l’invention (Habiletés (Artisanat / Mécanique) + Précision), finaliser (Sciences (Invention) + Précision). Un échec fait reprendre depuis le début ; retenter la même invention donne +1 à chaque test si elle a été ratée, +2 si elle a été réussie (non cumulable).',ch:{'Analyse et déduction':'pour résoudre des problèmes de logique','Faëologie':'caractéristiques physiques et comportementales des fées','Finance':'investir et faire fructifier un capital','Invention':'objets, armes ou véhicules sophistiqués','Physique-chimie':'dont la technologie électrique'}}};
/* Inventions (Sciences › Invention) : [catégorie, invention, SD] ; Mécanique (Habiletés) : [amélioration, SD] */
const RGK_INV0=[['Armes','Arme à feu existante améliorée dans une seule caractéristique : enrayage réduit d’une catégorie, Précision +1 (non cumulable), Magasin +3, Chargement −1 ou Portée +25 %','15'],
 ['Armes','Arme équivalente à une invention d’une année ultérieure (prototype) : SD 8 + le nombre d’années d’écart avec la disponibilité historique (arme de 1910 en 1900 : SD 18)','8 + écart'],['Armes','Parapluie thrace (p. 289)','12'],['Armes','Lance-flammes','15'],
 ['Armes','Électrifieur à accumulateurs : assomme pendant une minute une cible au contact, ou après un test de Mêlée réussi, si sa Résistance physique est inférieure à 13','16'],
 ['Lunettes','Vision nocturne','16'],['Lunettes','Vision thermique','18'],['Lunettes','De visée : Précision +1 à +4 au-delà de 100 m','13 / 15 / 17 / 19'],
 ['Protections','Gilet pare-balles moderne (protection de 3 au torse)','18'],['Protections','Parapluie blindé anti-balles (dévie 10 balles avant d’être détruit, p. 290)','14'],
 ['Véhicules','Automobile plus facile à conduire (+1 en Conduite)','13'],['Véhicules','Automobile plus rapide de 10 km/h','15'],['Véhicules','Automobile : les deux améliorations','17'],
 ['Véhicules','Avion biplace (ou voir l’équipement du Profil Savant, p. 118)','18'],['Véhicules','Dirigeable semi-rigide (aérostat que l’on peut diriger)','16'],['Véhicules','Montgolfière (aérostat que l’on ne peut pas diriger)','13'],
 ['Véhicules','Submersible 6 places (ou voir l’équipement du Profil Savant, p. 118)','19']];
const RGK_MECA0=[['+1 point de dégât à une arme blanche ou à feu standard','13'],['Probabilité d’enrayage réduite d’un niveau (de Fréquent à Rare, par exemple)','13'],
 ['+1 pour le maniement d’une arme blanche ou à distance (non cumulable avec une arme ayant déjà ce bonus)','15'],['+25 % de portée pour une arme à distance ou de vitesse pour un véhicule','15']];
const RGK_MECA_T='Test d’Habiletés (Mécanique) + Précision, avec les outils adéquats et au moins 5 minutes : amélioration d’une arme ou d’un véhicule pour une scène (pas de cumul).';
const RGK_FUT0={l:['Agriculture','Architecture','Arts plastiques','Astronomie','Aviation','Botanique','Chant','Chasse à courre','Cinématographe','Cirque','Croquet','Cuisine','Cyclisme','Danse','Divination','Fauconnerie','Géologie','Golf','Gourmet','Héraldique','Jeux','Joaillerie','Kama sutra','Littérature','Météorologie','Mode','Modélisme','Musique','Œnologie','Opéra','Orfèvrerie','Paris sportif','Peinture (et dessin)','Photographie','Poésie','Potins mondains','Prestidigitation','Psychanalyse','Puériculture','Sculpture','Spéléologie','Tennis','Théâtre','Zoologie'],
 t:'Les Compétences futiles reflètent les goûts et les passe-temps du personnage : elles servent surtout au roleplay, et parfois à briller dans son domaine de prédilection. Liste non exhaustive. Un rang coûte le rang visé en XP (au lieu de rang × 3 pour une Compétence utile). Une Spécialité ne coûte que 2 XP et donne +1, comme pour une Compétence utile ; elle précise le domaine où le personnage est versé (Littérature : Lecture, Écriture, Critique littéraire ; Théâtre : Dramaturgie, Jeu théâtral ; Paris sportif : Courses hippiques, Combats de boxe).'};
const RGK_FORTEX0=['Clochard, paria','Ouvrier agricole, femme de ménage, facteur, lingère, couturière, ouvrière','Aiguilleur de chemin de fer, ouvrier de l’industrie, employé de bazar, cocher, conducteur d’omnibus, camionneur, étudiant, pickpocket','Instituteur, petit fonctionnaire, petit boutiquier, policier','Architecte, avocat, boutiquier, escroc ingénieux, explorateur, ingénieur, journaliste, médecin, officier, commissaire, pharmacien','Petit aristocrate, artiste très en vue, bijoutier, cambrioleur de haut vol, contrebandier, grand médecin ou avocat, haut fonctionnaire, négociant en vin, rentier','Propriétaire terrien, petit industriel, commerçant prospère, courtier en bourse, gros rentier, marchand d’armes, contrebandier d’armes','Banquier, chef de gang, exploitant d’un comptoir colonial, industriel aisé, aristocrate, négociant international','Gros exploitant agricole, industriel du textile, négociant d’art, propriétaire d’hôtels de luxe','Propriétaire d’un grand magasin, inventeur de génie, grand industriel','Capitaine d’industrie, entrepreneur immobilier, industriel du parfum, riche famille aristocratique','Grand aristocrate au capital foncier colossal, magnat de la presse, capitaine d’industrie dans l’automobile','Capitaine d’industrie dans la sidérurgie, les chemins de fer ou l’armement, homme d’affaires, propriétaire d’une chaîne de grands magasins','Grand banquier international, financier de haut vol','Grand armateur de navire (type Vanderbilt), exploitant de mines de diamant ou d’or (Rhodes), la Reine d’Angleterre','Magnat du pétrole, des chemins de fer ou des exploitations d’or ou de diamants (Carnegie, Rockefeller), dynastie banquière (Rothschild)'];
const RGK_ESS_C='Une Spécialité donne <b>+1</b> et ne demande aucun rang préalable : sans rang, elle permet de faire les tests comme au rang 1, dans son seul champ d’application. '+rgkIc('L','Requise')+' Spécialité requise pour agir dans ce champ (par exemple, pas d’armes lourdes avec Mêlée sans Armes blanches lourdes). Les caractéristiques sont indicatives : la situation peut en faire choisir une autre. Une Spécialité peut servir avec une autre Compétence si c’est pertinent (Pièges pour repérer un piège en Observation). Rangs 1 à 6 : rangs humains ; 7 : seulement les Fées, dans une Compétence de prédilection ; 8 au plus avec une Spécialité.';
const RGK_RANGS=['Incompétent','Néophyte','Dilettante','Compétent','Exercé','Expérimenté','Expert','Maître','Grand maître'];
const RGK_ESS_F='Montants en francs de l’époque (1 franc ≈ 4 €). Dépenser deux fois l’argent disponible par mois en moins de deux mois fait perdre un rang de Fortune. Le modificateur s’applique aux tests de Classe et d’Entregent quand c’est pertinent.';

/* ---- Données en vigueur (livre + corrections) ---- */
const rgkCfg=()=>S.rgK||{};
const rgkMan=()=>{const m=rgkCfg().man;return Array.isArray(m)&&m.length?m.map(x=>x.p||!RGK_P1.has(x.id)?x:{...x,p:1}):RGK_MAN0;};
const rgkCompX=n=>{const o=RGK_COMP0[n]||{},x=(rgkCfg().comp||{})[n]||{};return {d:x.d!=null?x.d:(o.d||''),t:x.t!=null?x.t:(o.t||''),ch:{...(o.ch||{}),...(x.ch||{})}};};
const rgkInv=()=>Array.isArray(rgkCfg().inv)?rgkCfg().inv:RGK_INV0;
const rgkMeca=()=>Array.isArray(rgkCfg().meca)?rgkCfg().meca:RGK_MECA0;
const rgkFut=()=>{const x=rgkCfg().fut||{};return {l:Array.isArray(x.l)?x.l:RGK_FUT0.l,t:x.t!=null?x.t:RGK_FUT0.t};};
const rgkFortEx=i=>{const x=(rgkCfg().fort||{})[i];return x!=null?x:(RGK_FORTEX0[i]||'');};
const rgkSpecLab=n=>n==='Langue : '?'Langues':n;
/* Compétences utiles dans l'ordre des profils : [{p, lab, comps:[{n, d, t, sp:[{n, c, r, ch}]}]}] */
function rgkComps(){return PROFILS.map(p=>({p,lab:(typeof prOf==='function'?prOf(p).m:p),comps:(PROFCOMPS[p]||[]).map(n=>{const x=rgkCompX(n);
  return {n,d:x.d,t:x.t,sp:(CATSPEC[n]||[]).map(s=>({n:rgkSpecLab(s[0]),k:s[0],c:s[1]||'',r:!!s[2],ch:x.ch[s[0]]||''}))};})}));}

/* ---- État de la page (gardé au redessin) ---- */
const rgkU=()=>S.rgkU||(S.rgkU={m:'m',f:'all',q:'',c:'u',cq:'',req:false,fq:'',o:{}});
/* Lignes et groupes ouverts par la personne (gardés au redessin) : o[clé] = true (ligne ouverte) / false (groupe fermé) */
const rgkOp=k=>!!rgkU().o[k],rgkGrp=k=>rgkU().o[k]!==false;
const rgkN=s=>(typeof nrm==='function'?nrm(s):String(s||'').toLowerCase());
const rgkManS=x=>rgkN([x.n,x.mo,x.ef,x.d,x.te,x.fx].join(' '));
const rgkManOk=(t,a,s,U)=>t===U.m&&(U.f==='all'||(U.f==='A1'?a==='A':a.includes(U.f)))&&(!U.q||s.includes(rgkN(U.q)));

/* ---- Manœuvres de combat ---- */
function rgkManBlk(){const U=rgkU(),L=rgkMan(),E=canEdit(),nm=L.filter(x=>x.t==='m').length,nd=L.filter(x=>x.t==='d').length;
  const F=[['all','Toutes'],['A1','Action seule'],['D','+ Déplacement'],['B','+ Bagatelle'],['O','En opposition']];
  let h=`<div class="rgk" id="rgkM"><div class="rgkbar"><div class="rgkseg" role="group" aria-label="Type de combat"><button type="button" data-act="rgKMode" data-v="m" aria-pressed="${U.m==='m'}">Mêlée · ${nm}</button><button type="button" data-act="rgKMode" data-v="d" aria-pressed="${U.m==='d'}">Distance · ${nd}</button></div></div>
    <input type="search" class="rgkq" data-rgkq="man" value="${esc(U.q)}" placeholder="Rechercher une manœuvre ou un effet" aria-label="Rechercher une manœuvre" autocomplete="off">
    <div class="rgkchips" role="group" aria-label="Type d’action">${F.map(([k,l])=>`<button type="button" class="chip" data-act="rgKF" data-v="${k}" aria-pressed="${U.f===k}">${l}</button>`).join('')}</div>
    <div class="rgkhd rgkgm"><span>Manœuvre</span><span>Action</span><span>Modificateur</span><span>Effet</span></div>`;
  for(const [ck,cl] of RGK_CAT){const G=L.filter(x=>x.c===ck).sort((a,b)=>((b.p||0)-(a.p||0))||(a.n||'').localeCompare(b.n||'','fr',{sensitivity:'base'}));if(!G.length)continue;
    const rows=G.map(x=>{const s=rgkManS(x),ok=rgkManOk(x.t,x.a||'',s,U);
      return `<details class="rgkr" data-k="m:${esc(x.id)}"${rgkOp('m:'+x.id)?' open':''} data-t="${x.t}" data-a="${esc(x.a||'')}" data-s="${esc(s)}"${ok?'':' hidden'}><summary class="rgkgm"><span class="rgkn">${esc(x.n)}</span><span class="rgka">${rgkActs(x.a)}</span><span class="rgkc">${esc(x.mo)}</span><span class="rgkc">${esc(x.ef)}</span></summary>
        <div class="rgkd"><div><b>Description</b> · ${esc(x.d)}</div><div><b>Test</b> · ${esc(x.te)}</div><div><b>Effet</b> · ${esc(x.fx)}</div><div class="muted small">${(x.a||'').split('').map(k=>RGK_AL[k]).filter(Boolean).join(' + ')}${x.c2&&RGK_CN[x.c2]?' · voir aussi : '+esc(RGK_CN[x.c2]):''}</div>${E?`<div class="rgked"><button type="button" class="edl" data-act="rgKEd" data-s="man" data-id="${esc(x.id)}">${ICON.crayon} Modifier</button></div>`:''}</div></details>`;}).join('');
    const n=G.filter(x=>rgkManOk(x.t,x.a||'',rgkManS(x),U)).length;
    h+=`<details class="rgkgrp" data-k="gm:${ck}" data-g="${ck}"${rgkGrp('gm:'+ck)?' open':''}${n?'':' hidden'}><summary><span>${esc(cl)}</span><span class="rgkk">${n}</span></summary>${rows}</details>`;}
  h+=`<div class="rgkempty muted small"${L.some(x=>rgkManOk(x.t,x.a||'',rgkManS(x),U))?' hidden':''}>Aucune manœuvre.</div>`;
  h+=`<div class="rgkleg">${['A','D','B','O'].map(k=>`<span>${rgkIc(k)} ${RGK_AL[k]}</span>`).join('')}</div>`;
  if(E)h+=`<div class="radd"><button type="button" class="btn" data-act="rgKEd" data-s="man" data-id="">+ Manœuvre</button></div>`;
  return h+'</div>';}
/* Filtre dans la page (sans redessin) */
function rgkManApply(){const U=rgkU(),R=document.getElementById('rgkM');if(!R)return;let any=false;
  R.querySelectorAll('.rgkgrp').forEach(g=>{let n=0;g.querySelectorAll('.rgkr').forEach(r=>{const ok=rgkManOk(r.dataset.t,r.dataset.a||'',r.dataset.s||'',U);r.hidden=!ok;if(ok)n++;});
    g.hidden=!n;const k=g.querySelector('.rgkk');if(k)k.textContent=n;if(n)any=true;});
  const e=R.querySelector('.rgkempty');if(e)e.hidden=any;
  R.querySelectorAll('[data-act="rgKMode"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===U.m)));
  R.querySelectorAll('[data-act="rgKF"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===U.f)));}

/* ---- Compétences et spécialités ---- */
const rgkSpS=s=>rgkN(s.n+' '+s.ch);
const rgkSubInv=()=>{const L=rgkInv(),E=canEdit(),G=[];for(const r of L){let g=G.find(x=>x.c===r[0]);if(!g)G.push(g={c:r[0],L:[]});g.L.push(r);}
  return `<details class="rgksub" data-k="sub:inv"${rgkOp('sub:inv')?' open':''}><summary>Exemples d’inventions (${L.length})</summary><div class="rgkst">${G.map(g=>`<div class="rgksth">${esc(g.c)}</div>`+g.L.map(r=>`<div class="rgkstr"><span>${esc(r[1])}</span><span class="rgksd">SD ${esc(r[2])}</span></div>`).join('')).join('')}</div>${E?`<div class="rgked"><button type="button" class="edl" data-act="rgKEd" data-s="inv">${ICON.crayon} Modifier les exemples</button></div>`:''}</details>`;};
const rgkSubMeca=()=>{const L=rgkMeca(),E=canEdit();
  return `<details class="rgksub" data-k="sub:meca"${rgkOp('sub:meca')?' open':''}><summary>Améliorations (${L.length})</summary><div class="muted small">${esc(RGK_MECA_T)}</div><div class="rgkst">${L.map(r=>`<div class="rgkstr"><span>${esc(r[0])}</span><span class="rgksd">SD ${esc(r[1])}</span></div>`).join('')}</div>${E?`<div class="rgked"><button type="button" class="edl" data-act="rgKEd" data-s="meca">${ICON.crayon} Modifier les améliorations</button></div>`:''}</details>`;};
const rgkCompOk=(c,U)=>{const q=rgkN(U.cq);const sp=c.sp.filter(s=>(!U.req||s.r)&&(!q||rgkSpS(s).includes(q)));const cm=!q||rgkN(c.n+' '+c.d+' '+c.t).includes(q);
  return {show:(cm&&(!U.req||c.sp.some(s=>s.r)))||sp.length>0,sp};};
function rgkCompBlk(){const U=rgkU(),P=rgkComps(),E=canEdit(),F=rgkFut();
  let h=`<div class="rgk" id="rgkC"><div class="rgkbar"><div class="rgkseg" role="group" aria-label="Type de compétences"><button type="button" data-act="rgKComp" data-v="u" aria-pressed="${U.c==='u'}">Utiles · ${P.reduce((t,p)=>t+p.comps.length,0)}</button><button type="button" data-act="rgKComp" data-v="f" aria-pressed="${U.c==='f'}">Futiles · ${F.l.length}</button></div></div>`;
  /* Utiles */
  h+=`<div class="rgkpane" data-pane="u"${U.c==='u'?'':' hidden'}><div class="rgkess"><b>L’essentiel</b><br>${RGK_ESS_C}<div class="rgkrk">${RGK_RANGS.map((r,i)=>`<span>${i} ${esc(r)}</span>`).join('')}</div></div>
    <input type="search" class="rgkq" data-rgkq="comp" value="${esc(U.cq)}" placeholder="Rechercher une compétence ou une spécialité" aria-label="Rechercher une compétence ou une spécialité" autocomplete="off">
    <label class="rgktg"><input type="checkbox" data-rgkreq="1"${U.req?' checked':''}> Spécialités requises seulement</label>
    <div class="rgkhd rgkgc"><span>Compétence</span><span>Domaine</span><span class="r">Spé.</span></div>`;
  for(const p of P){const rows=p.comps.map(c=>{const o=rgkCompOk(c,U),q=rgkN(U.cq),auto=!!q&&o.sp.length>0&&!rgkN(c.n).includes(q),nr=c.sp.filter(s=>s.r).length;
      return `<details class="rgkr" data-k="c:${esc(c.n)}" data-c="${esc(c.n)}"${auto||U.req?' open data-auto="1"':rgkOp('c:'+c.n)?' open':''}${o.show?'':' hidden'}><summary class="rgkgc"><span class="rgkn">${esc(c.n)}</span><span class="rgkc">${esc(c.d)}</span><span class="rgkc r">${c.sp.length}${nr?` · ${rgkIc('L','requises')}${nr}`:''}</span></summary>
        <div class="rgkd">${c.sp.map(s=>{const hit=!!q&&rgkSpS(s).includes(q),ok=(!U.req||s.r)&&(!q||hit||rgkN(c.n+' '+c.d+' '+c.t).includes(q));
          return `<div class="rgksp${hit?' hit':''}" data-s="${esc(rgkSpS(s))}" data-r="${s.r?1:0}"${ok?'':' hidden'}><span class="rgkn">${esc(s.n)}${s.r?rgkIc('L','requise'):''}</span><span class="rgkcr">${esc(s.c||'—')}</span><span class="rgkc">${esc(s.ch)}</span></div>`+(c.n==='Sciences'&&s.k==='Invention'?rgkSubInv():'')+(c.n==='Habiletés'&&s.k==='Mécanique'?rgkSubMeca():'');}).join('')}
          ${c.t?`<div class="rgknt">${esc(c.t)}</div>`:''}${E?`<div class="rgked"><button type="button" class="edl" data-act="rgKEd" data-s="comp" data-id="${esc(c.n)}">${ICON.crayon} Modifier</button></div>`:''}</div></details>`;}).join('');
    const n=p.comps.filter(c=>rgkCompOk(c,U).show).length;
    h+=`<details class="rgkgrp" data-k="gc:${esc(p.p)}" data-g="${esc(p.p)}"${rgkGrp('gc:'+p.p)?' open':''}${n?'':' hidden'}><summary><span>${esc(p.lab)}</span><span class="rgkk">${n}</span></summary>${rows}</details>`;}
  h+=`<div class="rgkempty muted small" hidden>Aucun résultat.</div><div class="rgkleg"><span>${rgkIc('L')} Spécialité requise pour agir</span></div></div>`;
  /* Futiles */
  const fq=rgkN(U.fq);
  h+=`<div class="rgkpane" data-pane="f"${U.c==='f'?'':' hidden'}><div class="rgkess">${esc(F.t)}</div>
    <input type="search" class="rgkq" data-rgkq="fut" value="${esc(U.fq)}" placeholder="Rechercher une compétence futile" aria-label="Rechercher une compétence futile" autocomplete="off">
    <div class="rgkfu">${F.l.map(x=>`<span data-s="${esc(rgkN(x))}"${fq&&!rgkN(x).includes(fq)?' hidden':''}>${esc(x)}</span>`).join('')}</div>
    ${E?`<div class="rgked"><button type="button" class="edl" data-act="rgKEd" data-s="fut">${ICON.crayon} Modifier la liste et le texte</button></div>`:''}</div>`;
  return h+'</div>';}
function rgkCompApply(){const U=rgkU(),R=document.getElementById('rgkC');if(!R)return;const q=rgkN(U.cq);let any=false;
  R.querySelectorAll('[data-act="rgKComp"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===U.c)));
  R.querySelectorAll('.rgkpane').forEach(p=>p.hidden=p.dataset.pane!==U.c);
  R.querySelectorAll('.rgkpane[data-pane="u"] .rgkgrp').forEach(g=>{let n=0;g.querySelectorAll(':scope>.rgkr').forEach(r=>{const cs=rgkN(r.dataset.c+' '+((r.querySelector('summary .rgkc')||{}).textContent||'')+' '+((r.querySelector('.rgknt')||{}).textContent||''));
      const cm=!q||cs.includes(q);let ns=0,anyR=false;
      r.querySelectorAll('.rgksp').forEach(s=>{const rq=s.dataset.r==='1';if(rq)anyR=true;const m=!q||(s.dataset.s||'').includes(q);const ok=(!U.req||rq)&&(m||cm);s.hidden=!ok;s.classList.toggle('hit',!!q&&m);if((!U.req||rq)&&q&&m)ns++;});
      const show=(cm&&(!U.req||anyR))||ns>0;r.hidden=!show;if(show)n++;
      const auto=(!!q&&ns>0&&!rgkN(r.dataset.c).includes(q))||U.req;if(auto){r.open=true;r.dataset.auto='1';}else if(r.dataset.auto){r.open=false;delete r.dataset.auto;}});
    g.hidden=!n;const k=g.querySelector('.rgkk');if(k)k.textContent=n;if(n)any=true;});
  const e=R.querySelector('.rgkpane[data-pane="u"] .rgkempty');if(e)e.hidden=any;
  const fq=rgkN(U.fq);R.querySelectorAll('.rgkfu span').forEach(s=>s.hidden=!!fq&&!(s.dataset.s||'').includes(fq));}

/* ---- Fortune ---- */
function rgkFortBlk(){const E=canEdit(),sg=v=>v>0?'+'+v:v<0?'−'+(-v):'0',fm=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f');
  return `<div class="rgk" id="rgkF"><h3 class="rgkh3">Rangs de Fortune</h3><div class="rgkess">${esc(RGK_ESS_F)}</div>
    <div class="rgkhd rgkgf"><span>Rang</span><span>Situation</span><span class="r">Poche</span><span class="r">Dispo / mois</span><span class="r">Cl. / Ent.</span></div>
    ${FORTUNE.map((f,i)=>`<details class="rgkr" data-k="f:${i}"${rgkOp('f:'+i)?' open':''}><summary class="rgkgf"><span class="rgkn">${i}</span><span class="rgkn">${esc(f[0])}</span><span class="rgkv">${fm(f[2])}</span><span class="rgkv">${fm(f[3])}</span><span class="rgkv">${sg(f[4])}</span></summary>
      <div class="rgkd"><div><b>Revenu annuel</b> · ${esc(f[1])} francs</div><div><b>Exemples</b> · ${esc(rgkFortEx(i))}</div>${E?`<div class="rgked"><button type="button" class="edl" data-act="rgKEd" data-s="fort" data-id="${i}">${ICON.crayon} Modifier les exemples</button></div>`:''}</div></details>`).join('')}</div>`;}

/* ---- Fenêtre de modification (MJ et gestion) ---- */
const RGK_MANF=['n','t','a','mo','ef','c','c2','d','te','fx'];
function rgkOpen(d){const s=d.s,g={kind:'rgK',s,id:d.id||''};
  if(s==='man'){const x=rgkMan().find(m=>m.id===d.id)||{id:'',t:rgkU().m,n:'',a:'A',mo:'',ef:'',c:'S',c2:'',d:'',te:'',fx:''};RGK_MANF.forEach(k=>g[k]=x[k]||'');['A','D','B','O'].forEach(k=>g['a'+k]=(x.a||'').includes(k));}
  else if(s==='comp'){const x=rgkCompX(d.id);g.d=x.d;g.t=x.t;(CATSPEC[d.id]||[]).forEach((sp,i)=>g['ch'+i]=x.ch[sp[0]]||'');}
  else if(s==='fort'){g.ex=rgkFortEx(+d.id);}
  else if(s==='inv')g.txt=rgkInv().map(r=>r.join(' | ')).join('\n');
  else if(s==='meca')g.txt=rgkMeca().map(r=>r.join(' | ')).join('\n');
  else if(s==='fut'){const F=rgkFut();g.txt=F.l.join('\n');g.t=F.t;}
  else return;
  fiOpenDlg(g);render();}
const rgkTa=(k,lab,v,rows)=>`<div class="field"><label for="rgk-${k}">${lab}</label><textarea id="rgk-${k}" data-fin="${k}" rows="${rows||3}">${esc(v||'')}</textarea></div>`;
const rgkIn=(k,lab,v)=>`<div class="field"><label for="rgk-${k}">${lab}</label><input id="rgk-${k}" type="text" data-fin="${k}" value="${esc(v||'')}" autocomplete="off"></div>`;
function rgkSheet(g){if(!canEdit())return null;const err=g.err?`<div class="small" role="alert" style="color:var(--bad)">${esc(g.err)}</div>`:'';
  const book=g.s==='man'?!!RGK_MAN0.find(x=>x.id===g.id):true;
  const foot=`${err}<div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="rgKSave">Enregistrer</button></div>`
    +(g.s==='man'&&g.id?`<div class="fidel">${book?`<button class="btn ghost" data-act="rgKReset">Rétablir le texte du livre</button> `:''}${g.confirm?`<div class="muted small">Supprimer « ${esc(g.n)} » ?</div><div class="actions"><button class="btn ghost" data-act="rgKNo">Annuler</button><button class="btn" style="color:var(--bad)" data-act="rgKDelOk">Confirmer</button></div>`:`<button class="btn ghost" style="color:var(--bad)" data-act="rgKDel">Supprimer la manœuvre</button>`}</div>`
      :g.s!=='man'?`<div class="fidel"><button class="btn ghost" data-act="rgKReset">Rétablir le texte du livre</button></div>`:'');
  let b='';
  if(g.s==='man'){b=`<h2>${g.id?esc(g.n):'Nouvelle manœuvre'}</h2>${rgkIn('n','Nom',g.n)}
    <div class="field"><label for="rgk-t">Type</label><select id="rgk-t" data-fin="t"><option value="m"${g.t==='m'?' selected':''}>Mêlée</option><option value="d"${g.t==='d'?' selected':''}>Distance</option></select></div>
    <div class="field"><span class="flab">Actions</span><div class="rgkcb">${['A','D','B','O'].map(k=>`<label><input type="checkbox" data-fin="a${k}"${g['a'+k]?' checked':''}> ${rgkIc(k)} ${RGK_AL[k]}</label>`).join('')}</div></div>
    ${rgkIn('mo','Modificateur (court, ligne repliée)',g.mo)}${rgkIn('ef','Effet (court, ligne repliée)',g.ef)}
    <div class="field"><label for="rgk-c">Catégorie</label><select id="rgk-c" data-fin="c">${RGK_CAT.map(([k,l])=>`<option value="${k}"${g.c===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
    <div class="field"><label for="rgk-c2">Voir aussi <span class="muted">— facultatif</span></label><select id="rgk-c2" data-fin="c2"><option value="">—</option>${RGK_CAT.map(([k,l])=>`<option value="${k}"${g.c2===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
    ${rgkTa('d','Description',g.d,2)}${rgkTa('te','Test (texte du livre)',g.te,2)}${rgkTa('fx','Effet (texte du livre)',g.fx,3)}`;}
  else if(g.s==='comp'){b=`<h2>${esc(g.id)}</h2>${rgkIn('d','Domaine (ligne repliée)',g.d)}${rgkTa('t','Note',g.t,4)}<div class="fsub">Champ d’application des spécialités</div>
    ${(CATSPEC[g.id]||[]).map((sp,i)=>rgkIn('ch'+i,esc(rgkSpecLab(sp[0])),g['ch'+i])).join('')}<div class="muted small">La liste des spécialités, leurs caractéristiques et le caractère requis viennent du catalogue de l’appli.</div>`;}
  else if(g.s==='fort')b=`<h2>Fortune ${esc(g.id)} · ${esc((FORTUNE[+g.id]||[])[0]||'')}</h2>${rgkTa('ex','Exemples de métiers',g.ex,4)}<div class="muted small">Les montants et le modificateur viennent des réglages de l’appli.</div>`;
  else if(g.s==='inv')b=`<h2>Exemples d’inventions</h2>${rgkTa('txt','Une invention par ligne : Catégorie | Invention | SD',g.txt,14)}`;
  else if(g.s==='meca')b=`<h2>Améliorations par la Mécanique</h2>${rgkTa('txt','Une amélioration par ligne : Amélioration | SD',g.txt,6)}`;
  else if(g.s==='fut')b=`<h2>Compétences futiles</h2>${rgkTa('t','Texte',g.t,6)}${rgkTa('txt','Une compétence par ligne',g.txt,14)}`;
  return fiShell(g,'Règles : modifier',b+foot);}
function rgkSave(o){S.rgK=o;persist('meta/reglesTab',o);}
const rgkLines=(t,n)=>String(t||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const a=l.split('|').map(x=>x.trim());while(a.length<n)a.push('');return a.slice(0,n-1).concat(a.slice(n-1).join(' | '));});
function rgkAct(a,d){const g=S.dlg,U=rgkU();
  if(a==='rgKMode'){U.m=d.v==='d'?'d':'m';rgkManApply();return true;}
  if(a==='rgKF'){U.f=d.v||'all';rgkManApply();return true;}
  if(a==='rgKComp'){U.c=d.v==='f'?'f':'u';rgkCompApply();return true;}
  if(!canEdit())return true;
  if(a==='rgKEd'){rgkOpen(d);return true;}
  if(!g||g.kind!=='rgK')return true;
  const C=clone(S.rgK||{}),done=()=>{S.dlg=null;rgkSave(C);render();setTimeout(()=>toast('Enregistré'),0);return true;};
  if(a==='rgKDel'){g.confirm=true;S._fiRedraw=true;render();return true;}
  if(a==='rgKNo'){g.confirm=false;S._fiRedraw=true;render();return true;}
  if(a==='rgKDelOk'&&g.s==='man'){C.man=clone(rgkMan()).filter(x=>x.id!==g.id);if(!C.man.length)C.man=[];return done();}
  if(a==='rgKReset'){
    if(g.s==='man'){const o=RGK_MAN0.find(x=>x.id===g.id);if(!o)return true;C.man=clone(rgkMan()).map(x=>x.id===g.id?clone(o):x);}
    else if(g.s==='comp'){if(C.comp)delete C.comp[g.id];}
    else if(g.s==='fort'){if(C.fort)delete C.fort[g.id];}
    else delete C[g.s];
    return done();}
  if(a==='rgKSave'){
    if(g.s==='man'){const n=(g.n||'').trim();if(!n){g.err='Le nom est obligatoire.';S._fiRedraw=true;render();return true;}
      const act=['A','D','B','O'].filter(k=>g['a'+k]).join('');if(!act){g.err='Choisis au moins une action.';S._fiRedraw=true;render();return true;}
      const x={id:g.id||('mx'+Date.now().toString(36)),t:g.t==='d'?'d':'m',n,a:act,mo:(g.mo||'').trim(),ef:(g.ef||'').trim(),c:RGK_CN[g.c]?g.c:'S',c2:RGK_CN[g.c2]&&g.c2!==g.c?g.c2:'',d:(g.d||'').trim(),te:(g.te||'').trim(),fx:(g.fx||'').trim()};
      const L=clone(rgkMan()),i=L.findIndex(m=>m.id===x.id);if(i>=0&&L[i].p)x.p=L[i].p;else if(RGK_P1.has(x.id))x.p=1;if(i>=0)L[i]=x;else L.push(x);C.man=L;return done();}
    if(g.s==='comp'){const o=RGK_COMP0[g.id]||{},ch={};(CATSPEC[g.id]||[]).forEach((sp,i)=>{const v=(g['ch'+i]||'').trim();if(v!==((o.ch||{})[sp[0]]||''))ch[sp[0]]=v;});
      const x={};if((g.d||'').trim()!==(o.d||''))x.d=(g.d||'').trim();if((g.t||'').trim()!==(o.t||''))x.t=(g.t||'').trim();if(Object.keys(ch).length)x.ch=ch;
      C.comp={...(C.comp||{})};if(Object.keys(x).length)C.comp[g.id]=x;else delete C.comp[g.id];return done();}
    if(g.s==='fort'){const v=(g.ex||'').trim();C.fort={...(C.fort||{})};if(v===RGK_FORTEX0[+g.id])delete C.fort[g.id];else C.fort[g.id]=v;return done();}
    if(g.s==='inv'){C.inv=rgkLines(g.txt,3);return done();}
    if(g.s==='meca'){C.meca=rgkLines(g.txt,2);return done();}
    if(g.s==='fut'){C.fut={l:String(g.txt||'').split('\n').map(x=>x.trim()).filter(Boolean),t:(g.t||'').trim()};return done();}}
  return true;}
/* Saisie dans les recherches et la case « requises » : filtre sans redessin */
document.addEventListener('input',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.rgkq)return;const U=rgkU(),k=t.dataset.rgkq;
  if(k==='man'){U.q=t.value;rgkManApply();}else if(k==='comp'){U.cq=t.value;rgkCompApply();}else if(k==='fut'){U.fq=t.value;rgkCompApply();}});
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.rgkreq)return;rgkU().req=t.checked;rgkCompApply();});
/* Ouverture et fermeture à la main : mémorisées (lignes ouvertes, groupes fermés) ; l'ouverture automatique d'une recherche ne compte pas */
document.addEventListener('toggle',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.k||!t.closest||!t.closest('.rgk'))return;if(t.dataset.auto)return;const k=t.dataset.k,o=rgkU().o;
  if(/^g/.test(k)){if(t.open)delete o[k];else o[k]=false;}else{if(t.open)o[k]=true;else delete o[k];}},true);
