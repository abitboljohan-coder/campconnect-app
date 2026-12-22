import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Pub, dureePub } from './Pub.jsx';
import { Horoscope, dureeHoroscope } from './gerants/Horoscope.jsx';

const exemple = {
  theme: { a: '#0e8a68', b: '#0b4d3c', c: '#ffb547' },
  scenes: [
    { type: 'hook', text: 'Ce soir au camping, t’es partant ?', photo: 'img/p1.jpg', dur: 90 },
    { type: 'feat', text: 'Rejoins un groupe en 1 clic', screen: 'img/02-groupes.jpg', photo: 'img/p2.jpg', dur: 105 },
    { type: 'cta', text: 'Demande CampConnect à ton camping', sub: 'Sur l’App Store et Google Play', dur: 120 },
  ],
  music: null,
};

import { Safari, dureeSafari } from './gerants/Safari.jsx';
const Root = () => (<>
  <Composition id="Pub" component={Pub} width={1080} height={1920} fps={30}
    durationInFrames={dureePub(exemple)} defaultProps={exemple}
    calculateMetadata={({ props }) => ({ durationInFrames: dureePub(props) })} />
  <Composition id="Safari" component={Safari} width={1080} height={1920} fps={30} durationInFrames={dureeSafari} />
  <Composition id="Horoscope" component={Horoscope} width={1080} height={1920} fps={30} durationInFrames={dureeHoroscope} />
</>);
registerRoot(Root);
