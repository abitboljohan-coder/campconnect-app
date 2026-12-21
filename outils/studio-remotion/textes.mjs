// Textes des pubs. Règle : aucun chiffre, client ou témoignage inventé (nous n'avons aucun client).
// Écrans disponibles : 01-accueil, 02-groupes, 03-chat, 04-agenda, 05-infos, 06-carte.
export const ECRANS = ['01-accueil', '02-groupes', '03-chat', '04-agenda', '05-infos', '06-carte'];
export const FORMATS = ['classique', 'avant', 'liste', 'question', 'pov', 'journee', 'tuto', 'split'];

export const FEAT = {
  vac: [['02-groupes', 'Rejoins un groupe en 1 clic'], ['03-chat', 'On s’organise dans le chat'], ['04-agenda', 'Les animations du jour, avec inscription'], ['05-infos', 'Piscine, Wi-Fi, laverie : tout est là'], ['06-carte', 'La carte du camping dans ta poche'], ['01-accueil', 'Vois qui est partant ce soir'],
    ['02-groupes', 'Foot, pétanque, apéro : choisis ta bande'], ['03-chat', 'Un message, et tout le monde est au courant'], ['04-agenda', 'Ne rate plus jamais le karaoké'], ['06-carte', 'Trouve le terrain de pétanque sans chercher'], ['05-infos', 'Les horaires de la piscine, sans passer à l’accueil'], ['01-accueil', 'Ton camping, dans une seule app']],
  ger: [['04-agenda', 'Vos animations, mieux remplies'], ['05-infos', 'Le livret d’accueil sur leur téléphone'], ['02-groupes', 'Vos vacanciers créent du lien'], ['06-carte', 'Une carte claire de votre camping'], ['01-accueil', 'Une app à vos couleurs'], ['03-chat', 'Ils s’organisent entre eux'],
    ['04-agenda', 'Publiez le programme en quelques secondes'], ['05-infos', 'Moins de questions à l’accueil'], ['02-groupes', 'Une ambiance de village, saison après saison'], ['01-accueil', 'Votre logo, vos couleurs, votre camping'], ['06-carte', 'Vos vacanciers trouvent tout, tout seuls'], ['03-chat', 'Une communauté qui vit sans vous solliciter']],
};
export const HOOK = {
  vac: ['T’arrives au camping et tu connais personne ?', 'Ce soir au camping, t’es partant ?', 'Le programme des animations ? Dans ta poche.', 'Vacances au camping : trouve ta bande en 2 minutes', 'Où est la piscine ? Le Wi-Fi ? La laverie ?',
    'Les ados s’ennuient au camping ?', 'Un tournoi de pétanque, ça te dit ?', 'Le camping, c’est mieux à plusieurs', 'Tes voisins de mobil-home sont peut-être tes futurs potes', 'Arrête de tourner en rond au camping', 'L’app que ton camping devrait avoir', 'Personne pour le foot de ce soir ?'],
  ger: ['Gérants de camping : on vous demande encore le code Wi-Fi ?', 'Vos animations méritent d’être pleines', 'Un camping où les vacanciers se rencontrent, ça se raconte', 'Le livret d’accueil papier, c’est fini', 'Faites de votre camping un village',
    'Gérant de camping ? Regardez ça', 'Votre accueil répond toujours aux mêmes questions ?', 'Et si vos vacanciers revenaient pour l’ambiance ?', 'Votre animateur prépare, mais la salle reste vide ?', 'Le camping de demain se vit sur le téléphone', 'Une app pour votre camping, sans développeur'],
};
// Modèle « avant / après » : [avant, écran, après].
export const AVANT = {
  vac: [['Avant : chercher le planning des animations à l’accueil', '04-agenda', 'Maintenant : le programme sur ton téléphone'], ['Avant : passer la semaine sans parler aux voisins', '02-groupes', 'Maintenant : un groupe pour le foot, l’apéro, la pétanque'], ['Avant : tourner en rond pour trouver la laverie', '06-carte', 'Maintenant : la carte du camping dans ta poche'],
    ['Avant : crier dans les allées pour réunir l’équipe', '03-chat', 'Maintenant : un message dans le groupe'], ['Avant : faire la queue à l’accueil pour le code Wi-Fi', '05-infos', 'Maintenant : toutes les infos dans l’app']],
  ger: [['Avant : le planning scotché à l’accueil', '04-agenda', 'Avec CampConnect : sur le téléphone de chaque vacancier'], ['Avant : le livret d’accueil papier perdu dans la tente', '05-infos', 'Avec CampConnect : toutes les infos, toujours à jour'], ['Avant : des vacanciers qui restent chacun dans leur coin', '02-groupes', 'Avec CampConnect : ils créent leurs groupes et se rencontrent'],
    ['Avant : le plan photocopié qu’on ne lit pas', '06-carte', 'Avec CampConnect : une carte interactive de votre camping'], ['Avant : une app générique, sans votre identité', '01-accueil', 'Avec CampConnect : votre logo et vos couleurs']],
};
// « 3 raisons » : titre, puis 3 fonctions numérotées.
export const LISTE = {
  vac: ['3 raisons de télécharger CampConnect au camping', '3 trucs que tu ne savais pas sur ton camping', '3 façons de ne plus t’ennuyer au camping'],
  ger: ['3 raisons d’offrir une app à vos vacanciers', '3 problèmes d’accueil réglés en une app', '3 choses que vos vacanciers attendent de vous'],
};
// Question d'un vacancier (bulle), réponse de l'app, écran.
export const QUESTION = {
  vac: [['Quelqu’un pour un foot ce soir ?', 'Le groupe Foot t’attend dans CampConnect', '02-groupes'], ['C’est à quelle heure, le karaoké ?', 'Tout le programme est dans l’agenda', '04-agenda'], ['Elle est où, la laverie ?', 'Regarde la carte du camping', '06-carte'], ['C’est quoi le code Wi-Fi ?', 'Il est dans les infos du camping', '05-infos']],
  ger: [['« C’est quoi le code Wi-Fi ? »', 'Vos vacanciers le trouvent dans l’app', '05-infos'], ['« Il y a quoi ce soir ? »', 'Le programme est sur leur téléphone', '04-agenda'], ['« On peut rencontrer d’autres familles ? »', 'Les groupes sont faits pour ça', '02-groupes']],
};
export const POV = {
  vac: [['POV : premier soir au camping, tu ne connais personne', '02-groupes', 'Tu rejoins le groupe apéro'], ['POV : il pleut et tu cherches quoi faire', '04-agenda', 'Tu ouvres l’agenda des animations'], ['POV : tes enfants veulent des copains', '02-groupes', 'Ils trouvent leur bande en un clic']],
  ger: [['POV : vous êtes gérant et c’est le rush de juillet', '05-infos', 'Les infos pratiques sont déjà dans l’app'], ['POV : votre soirée animation commence', '04-agenda', 'Tout le camping a reçu le programme']],
};
// « Une journée au camping » : heures et moments (pas de chiffres inventés, ce sont des horaires d'exemple).
export const JOURNEE = {
  vac: { titre: 'Une journée au camping avec CampConnect', etapes: [['10h', 'Inscription au tournoi', '04-agenda'], ['14h', 'Direction la piscine', '06-carte'], ['18h', 'Le groupe s’organise', '03-chat'], ['21h', 'Soirée entre voisins', '02-groupes']] },
  ger: { titre: 'Une journée dans votre camping, avec CampConnect', etapes: [['9h', 'Le programme est publié', '04-agenda'], ['12h', 'Les questions trouvent leur réponse', '05-infos'], ['18h', 'Les vacanciers se retrouvent', '02-groupes'], ['21h', 'L’animation fait le plein', '01-accueil']] },
};
export const TUTO = {
  vac: { titre: 'Comment trouver ta bande au camping ?', etapes: [['Étape 1', 'Ouvre CampConnect', '01-accueil'], ['Étape 2', 'Choisis un groupe', '02-groupes'], ['Étape 3', 'Dis bonjour dans le chat', '03-chat']] },
  ger: { titre: 'Votre camping dans une app, comment ça marche ?', etapes: [['Étape 1', 'Vos couleurs et votre logo', '01-accueil'], ['Étape 2', 'Votre programme d’animations', '04-agenda'], ['Étape 3', 'Vos vacanciers se connectent', '02-groupes']] },
};
export const CTA = {
  vac: [{ text: 'Demande CampConnect à ton camping', sub: 'Gratuit sur l’App Store et Google Play', voix: 'Demande Camp Connect à ton camping !' }, { text: 'Parle de CampConnect à ton camping', sub: 'Gratuit sur l’App Store et Google Play', voix: 'Parle de Camp Connect à ton camping !' }],
  ger: [{ text: 'Pilote gratuit pour la saison 2027', sub: 'En échange de vos retours', voix: 'Pilote gratuit pour la saison deux mille vingt-sept, en échange de vos retours. Rendez-vous sur camp connect point f r.' }],
};
export const TAGS = { vac: '#camping #vacances #campingcar #ete #famille #CampConnect', ger: '#camping #gerantdecamping #hotelleriedepleinair #tourisme #CampConnect' };
export const THEMES = [{ a: '#0e8a68', b: '#0b4d3c', c: '#ffb547' }, { a: '#e8613a', b: '#7a2a14', c: '#ffe08a' }, { a: '#1f6fb2', b: '#0d3155', c: '#ffd166' }, { a: '#2f7d32', b: '#153d17', c: '#f4e285' },
  { a: '#7b3fe4', b: '#2a1260', c: '#7cf2c8' }, { a: '#ff4f7b', b: '#5c0f2a', c: '#ffe66d' }, { a: '#00a6b4', b: '#003e4a', c: '#ffcf56' }, { a: '#222831', b: '#0b0d10', c: '#ffd23f' }];
// Polices installées depuis polices/ ; k = largeur moyenne d'une lettre / taille.
export const POLICES = [{ f: "'Poppins ExtraBold', sans-serif", k: 0.56 }, { f: "'Anton', sans-serif", k: 0.44, maj: true }, { f: "'Fredoka Bold', sans-serif", k: 0.53 }, { f: "'Montserrat Black', sans-serif", k: 0.62 }];
export const LEGENDES = ['pastille', 'bandeau', 'contour', 'surligne'];
export const TRANSITIONS = ['fondu', 'glisse', 'zoom', 'volet'];
export const AMBIANCES = ['joyeux', 'chill', 'energique', 'tropical'];
// Voix Piper libres : [nom, qualité, locuteur].
export const VOIX = [['siwis', 'medium', 0], ['tom', 'medium', 0], ['upmc', 'medium', 0], ['upmc', 'medium', 1], ['gilles', 'low', 0]];
export const PAYSAGES = ['campsite at golden hour, tents under pine trees, warm string lights, no people, photorealistic', 'family campground by a lake at sunset, caravans and tents, no people, photorealistic', 'mediterranean campsite with swimming pool and palm trees, summer evening, no people, photorealistic', 'forest campground at dusk, glowing tents, fairy lights, no people, photorealistic'];
// Ce que la voix dit, plus naturel à l'oreille que l'écrit.
export const dire = t => t.replace(/[«»]/g, '').replace(/CampConnect/g, 'Camp Connect').replace(/\bPOV\b ?:?/g, 'Point de vue :').replace(/\b1 clic/g, 'un clic').replace(/\b2 minutes/g, 'deux minutes').replace(/\b3 /g, 'trois ').replace(/\b(\d{1,2})h\b/g, '$1 heures').replace(/Wi-Fi/g, 'wifi').replace(/ : /g, ', ');
