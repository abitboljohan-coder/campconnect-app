// Textes des pubs. Règle : aucun chiffre, client ou témoignage inventé.
export const FEAT = {
  vac: [['02-groupes', 'Rejoins un groupe en 1 clic'], ['03-chat', 'On s’organise dans le chat'], ['04-agenda', 'Les animations du jour, avec inscription'], ['05-infos', 'Piscine, Wi-Fi, laverie : tout est là'], ['06-carte', 'La carte du camping dans ta poche'], ['01-accueil', 'Vois qui est partant ce soir']],
  ger: [['04-agenda', 'Vos animations, mieux remplies'], ['05-infos', 'Le livret d’accueil sur leur téléphone'], ['02-groupes', 'Vos vacanciers créent du lien'], ['06-carte', 'Une carte claire de votre camping'], ['01-accueil', 'Une app à vos couleurs'], ['03-chat', 'Ils s’organisent entre eux']],
};
export const HOOK = {
  vac: ['T’arrives au camping et tu connais personne ?', 'Ce soir au camping, t’es partant ?', 'Le programme des animations ? Dans ta poche.', 'Vacances au camping : trouve ta bande en 2 minutes', 'Où est la piscine ? Le Wi-Fi ? La laverie ?'],
  ger: ['Gérants de camping : on vous demande encore le code Wi-Fi ?', 'Vos animations méritent d’être pleines', 'Un camping où les vacanciers se rencontrent, ça se raconte', 'Le livret d’accueil papier, c’est fini', 'Faites de votre camping un village'],
};
// Modèle « avant / après » : 1 avant, puis l'écran qui le remplace.
export const AVANT = {
  vac: [['Avant : chercher le planning des animations à l’accueil', '04-agenda', 'Maintenant : le programme sur ton téléphone'], ['Avant : passer la semaine sans parler aux voisins', '02-groupes', 'Maintenant : un groupe pour le foot, l’apéro, la pétanque'], ['Avant : tourner en rond pour trouver la laverie', '06-carte', 'Maintenant : la carte du camping dans ta poche']],
  ger: [['Avant : le planning scotché à l’accueil', '04-agenda', 'Avec CampConnect : sur le téléphone de chaque vacancier'], ['Avant : le livret d’accueil papier perdu dans la tente', '05-infos', 'Avec CampConnect : toutes les infos, toujours à jour'], ['Avant : des vacanciers qui restent chacun dans leur coin', '02-groupes', 'Avec CampConnect : ils créent leurs groupes et se rencontrent']],
};
export const CTA = {
  vac: { text: 'Demande CampConnect à ton camping', sub: 'Gratuit sur l’App Store et Google Play', voix: 'Demande Camp Connect à ton camping !' },
  ger: { text: 'Pilote gratuit pour la saison 2027', sub: 'En échange de vos retours', voix: 'Pilote gratuit pour la saison deux mille vingt-sept, en échange de vos retours. Rendez-vous sur camp connect point f r.' },
};
export const TAGS = { vac: '#camping #vacances #campingcar #ete #famille #CampConnect', ger: '#camping #gerantdecamping #hotelleriedepleinair #tourisme #CampConnect' };
export const THEMES = [{ a: '#0e8a68', b: '#0b4d3c', c: '#ffb547' }, { a: '#e8613a', b: '#7a2a14', c: '#ffe08a' }, { a: '#1f6fb2', b: '#0d3155', c: '#ffd166' }, { a: '#2f7d32', b: '#153d17', c: '#f4e285' }];
export const PAYSAGES = ['campsite at golden hour, tents under pine trees, warm string lights, no people, photorealistic', 'family campground by a lake at sunset, caravans and tents, no people, photorealistic', 'mediterranean campsite with swimming pool and palm trees, summer evening, no people, photorealistic', 'forest campground at dusk, glowing tents, fairy lights, no people, photorealistic'];
// Ce que la voix dit, plus naturel à l'oreille que l'écrit.
export const dire = t => t.replace(/CampConnect/g, 'Camp Connect').replace(/\b1 clic/g, 'un clic').replace(/2 minutes/g, 'deux minutes').replace(/Wi-Fi/g, 'wifi').replace(/ : /g, ', ');
