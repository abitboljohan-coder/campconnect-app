#!/usr/bin/env python3
"""Prépare le dossier de rendu « Carnet de route » : copie film.html, polices, logos,
fonds (images extraites des rushes de la Vidéothèque) et écrit timeline.js.
Usage : build.py <travail> ; <travail> contient bg/, vac/ (capture visite vacancier),
adm/ (capture visite gérant), entry.png, vac.json et adm.json (capture.json)."""
import json, sys, os, shutil
W = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
shutil.copy(os.path.join(HERE, 'film.html'), W)
def taps(p): return [{'f': a['f'], 'x': a['x'], 'y': a['y']} for a in json.load(open(p))['shots'][0]['appuis']]

L = lambda y, h: [y - 4, h + 8]
V = [  # visite vacancier : (f0, f1, ring, loupe)
 (19, 48, None, L(545.25, 186.75)),
 (49, 108, (48, 777, 66, 66), L(545.25, 186.75)),
 (109, 174, (122, 777, 66, 66), L(477.25, 186.75)),
 (196, 261, (267, 777, 66, 66), L(545.25, 186.75)),
 (262, 327, (340, 777, 66, 66), L(545.25, 186.75)),
 (328, 393, (352, 76, 64, 64), L(545.25, 186.75)),
]
A = [  # visite gérant
 (37, 96, (39, 793, 62, 68), L(515.75, 228.25)),
 (97, 162, (117, 793, 62, 68), L(515.75, 228.25)),
 (187, 246, (273, 793, 62, 68), L(559.25, 184.75)),
]
def segs(lst):
    out = []
    for f0, f1, ring, lo in lst:
        s = {'f0': f0, 'f1': f1, 'loupe': lo}
        if ring: s['ring'] = {'x': ring[0], 'y': ring[1], 'w': ring[2], 'h': ring[3]}
        out.append(s)
    return out
def total(lst): return sum(f1 - f0 + 1 for f0, f1, *_ in lst) / 30
t_vac, t_adm = total(V), total(A)
S1, S2, S3 = 3.0, 3.6, 3.2
t = [0, S1, S1 + S2, S1 + S2 + S3]               # 0, 3.0, 6.6, 9.8
t4 = t[3]; t5 = t4 + round(t_vac, 2); t6 = t5 + round(t_adm, 2)
t7 = t6 + 3.0; T = t7 + 4.0
cuts = [t[2], t[3], t5, t6, t7]
tl = {
 'fps': 30, 'T': round(T, 2), 'cuts': [round(c, 2) for c in cuts],
 'bgmeta': {'tente': {'fps': 30, 'n': 160}, 'qr': {'fps': 24, 'n': 73}, 'retrouve': {'fps': 24, 'n': 121}, 'perdu': {'fps': 24, 'n': 121}, 'peche': {'fps': 24, 'n': 121}},
 'bgs': [
  {'name': 'tente', 't0': 0, 't1': t[2], 'z': 1, 'speed': .8, 'z0': 1.04, 'z1': 1.16},
  {'name': 'qr', 't0': t[2], 't1': t[3], 'z': 2, 'speed': .9},
  {'name': 'peche', 't0': t4, 't1': t4 + 6.1, 'z': 3, 'speed': .55, 'fadeout': .5, 'z0': 1.04, 'z1': 1.14},
  {'name': 'peche', 't0': t4 + 5.6, 't1': t5, 'z': 4, 'speed': .55, 'fadein': .5, 'flip': 1, 'off': 3.0, 'z0': 1.2, 'z1': 1.1},
  {'name': 'perdu', 't0': t5, 't1': t6, 'z': 5, 'speed': .8},
  {'name': 'retrouve', 't0': t6, 't1': t7, 'z': 6, 'speed': .7, 'off': 1.2},
  {'name': 'retrouve', 't0': t7, 't1': T, 'z': 7, 'speed': .7, 'off': 1.2 + 2.1, 'blur': 7, 'bri': .66, 'sat': .95},
 ],
 'phones': [
  {'kind': 'entry', 't0': t[2], 't1': t[3], 'tapAt': 1.9, 'loupeRect': [26, 648, 338, 84]},
  {'kind': 'vac', 't0': t4, 't1': t5, 'segs': segs(V), 'taps': taps(os.path.join(W, 'vac.json'))},
  {'kind': 'adm', 't0': t5, 't1': t6, 'segs': segs(A), 'taps': taps(os.path.join(W, 'adm.json'))},
 ],
 'caps': [
  {'t0': .15, 't1': t[1] - .05, 'l1': 'Jour 1.', 'l2': 'Où est quoi ?'},
  {'t0': t[1] + .1, 't1': t[2] - .2, 'l1': 'On s’installe…', 'l2': 'Et après ?', 'rot': 1.2},
  {'t0': t[2] + .15, 't1': t[3] - .15, 'l1': 'Pas encore arrivés ?', 'l2': 'Découvrez la démo.'},
  {'t0': t4 + .2, 't1': t4 + 5.9, 'l1': 'La visite guidée', 'l2': 'au premier lancement.'},
  {'t0': t4 + 6.1, 't1': t5 - .2, 'l1': '8 étapes.', 'l2': 'En 4 langues.', 'rot': 1.2},
  {'t0': t5 + .2, 't1': t5 + 3.2, 'l1': 'Côté gérant,', 'l2': 'un espace redessiné.'},
  {'t0': t5 + 3.4, 't1': t6 - .2, 'l1': '11 étapes,', 'l2': 'aussi sur ordinateur.', 'rot': 1.2},
  {'t0': t6 + .1, 't1': t7, 'l1': 'Jour 1 :', 'l2': 'on sait où aller.'},
 ],
 'stamps': [
  {'t0': .75, 't1': t[1] - .1, 'icon': 'tente', 'x': 40, 'y': 960, 'rot': -10, 'size': 200},
  {'t0': t4 + 1.0, 't1': t5 - .2, 'icon': 'maison', 'x': 30, 'y': 560, 'rot': -9, 'size': 160},
  {'t0': t4 + 3.0, 't1': t5 - .2, 'icon': 'groupes', 'x': 890, 'y': 650, 'rot': 7, 'size': 160},
  {'t0': t4 + 5.2, 't1': t5 - .2, 'icon': 'agenda', 'x': 30, 'y': 740, 'rot': -5, 'size': 160},
  {'t0': t4 + 7.4, 't1': t5 - .2, 'icon': 'infos', 'x': 890, 'y': 830, 'rot': 8, 'size': 160},
  {'t0': t4 + 9.6, 't1': t5 - .2, 'icon': 'profil', 'x': 30, 'y': 900, 'rot': -7, 'size': 160},
  {'t0': t5 + .9, 't1': t6 - .2, 'icon': 'maison', 'x': 30, 'y': 560, 'rot': -9, 'size': 160},
  {'t0': t5 + 3.0, 't1': t6 - .2, 'icon': 'agenda', 'x': 890, 'y': 650, 'rot': 7, 'size': 160},
  {'t0': t5 + 5.1, 't1': t6 - .2, 'icon': 'bouclier', 'x': 30, 'y': 740, 'rot': -6, 'size': 160},
  {'t0': round(t7 + 1.5, 2), 't1': round(T + 2, 2), 'icon': 'tente', 'x': 770, 'y': 1000, 'rot': -12, 'size': 210},
 ],
 'card': {'t0': round(t7 + .4, 2), 't1': round(T, 2)},
}
open(os.path.join(W, 'timeline.js'), 'w').write('window.TL=' + json.dumps(tl, ensure_ascii=False) + ';')
print(json.dumps({k: tl[k] for k in ('T', 'cuts')}), 'vac', t_vac, 'adm', t_adm)
