# Bande-son d'une vidéo « gérants » : voix Piper + musique et bruitages originaux (numpy), à -14 LUFS.
# Usage : python3 gerants/son.py horoscope
# Écrit src/gerants/<nom>.temps.json (début et fin de chaque phrase) et public/gerants/<nom>.m4a.
import json, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

SR = 44100
R = Path(__file__).resolve().parent.parent
nom = sys.argv[1]
film = json.loads((R / 'gerants' / f'{nom}.json').read_text())
tmp = Path(tempfile.mkdtemp())
rng = np.random.default_rng(7)

def lire(p):
    w = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(w, np.float32).astype(float)

modele = R / 'voix' / f"fr_FR-{film['voix']}.onnx"
if not modele.exists():  # voix Piper libre, téléchargée une fois
    modele.parent.mkdir(exist_ok=True); v, q = film['voix'].split('-')
    for ext in ('', '.json'):
        subprocess.run(['curl', '-fsSL', f'https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/{v}/{q}/fr_FR-{v}-{q}.onnx{ext}', '-o', str(modele) + ext], check=True)

# 1. Voix : silences rognés, phrases enchaînées ; les images se calent dessus.
t, temps, voix = 0.12, {}, []
for i, p in enumerate(film['phrases']):
    f = tmp / f'{i}.wav'
    subprocess.run([sys.executable, '-m', 'piper', '-m', str(modele), '--length-scale', str(film['vitesse']), '-f', str(f)],
                   input=p['dit'].encode(), check=True, capture_output=True)
    x = lire(f)
    fort = np.where(np.abs(x) > 0.012)[0]
    x = x[max(0, fort[0] - 400):fort[-1] + 1800]
    x[-900:] *= np.linspace(1, 0, 900)
    voix.append((t, x)); temps[p['id']] = [round(t, 3), round(t + len(x) / SR, 3)]
    t += len(x) / SR + p.get('apres', 0.15)
duree = round(t + film.get('fin', 1.5), 3)
N = int(duree * SR)
T = lambda d: np.arange(int(d * SR)) / SR
def pose(piste, x, t0, g=1.0):
    a = int(t0 * SR)
    if a >= N or a < 0: return
    m = min(len(x), N - a); piste[a:a + m] += g * x[:m]
def bruit(d): return rng.uniform(-1, 1, int(d * SR))
def bande(x, bas, haut):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F * np.exp(-(bas / np.maximum(f, 1)) ** 4) * np.exp(-(f / haut) ** 4), len(x))

# 2. Bruitages
def souffle():
    u = T(.42); return bande(bruit(.42), 400, 3800) * np.sin(np.pi * u / .42) ** 3 * 1.1
def cloche(f=1046.5, d=1.2):
    u = T(d); return sum(a * np.sin(2 * np.pi * f * k * u) * np.exp(-u * q) for k, a, q in [(1, .5, 4), (2.76, .25, 7), (5.4, .1, 12)])
def ding():
    x = np.zeros(int(1.1 * SR)); a = cloche(1318.5, .9); b = cloche(1760, .9); x[:len(a)] += a; x[int(.08 * SR):int(.08 * SR) + len(b)] += b; return x * .7
def pop():
    u = T(.13); return np.sin(2 * np.pi * (260 * u + 2600 * u ** 2)) * np.exp(-u * 26)
def gong():
    u = T(2.4); return sum(a * np.sin(2 * np.pi * f * u) * np.exp(-u * q) for f, a, q in [(98, .6, 1.4), (147, .35, 1.8), (233, .2, 2.4), (391, .12, 4)]) * np.minimum(1, u * 60)
def etincelles():
    x = np.zeros(int(1.6 * SR))
    for k, f in enumerate([1174.7, 1396.9, 1760, 2093, 2349.3, 2793.8]): c = cloche(f, .8); a = int(k * .07 * SR); x[a:a + len(c)] += c * .35
    return x
def boing():
    u = T(.6); return np.sin(2 * np.pi * (180 * u + 5 * np.sin(2 * np.pi * 9 * u) * np.exp(-u * 4))) * np.exp(-u * 6)
def pluie():
    d = temps['p2'][1] - temps['p2'][0] if 'p2' in temps else 3; u = T(d); return bande(bruit(d), 900, 7000) * np.minimum(1, np.minimum(u * 5, (d - u) * 6)) * .5
def tonnerre():
    u = T(1.8); return bande(bruit(1.8), 35, 220) * np.exp(-u * 2.2) * np.minimum(1, u * 30) * 3
def grillon():
    u = T(1.9); return np.sin(2 * np.pi * 4300 * u) * (np.sin(2 * np.pi * 26 * u) > .2) * ((u % .62) < .3) * .22
def feuillage():
    x = np.zeros(int(.8 * SR))
    for d in (0, .16, .3, .47): c = bande(bruit(.2), 1500, 8000) * np.sin(np.pi * T(.2) / .2) ** 2; a = int(d * SR); x[a:a + len(c)] += c
    return x
def pas():
    x = np.zeros(int(.9 * SR))
    for d in (0, .26, .52): c = bande(bruit(.09), 90, 900) * np.exp(-T(.09) * 45) * 2; a = int(d * SR); x[a:a + len(c)] += c
    return x
def chute():
    a, c = T(.32), T(.5); return np.concatenate([np.sin(2 * np.pi * (1250 * a - 1400 * a ** 2)) * .4, (np.sin(2 * np.pi * (95 * c - 40 * c ** 2)) + bande(bruit(.5), 60, 1200)) * np.exp(-c * 11) * 1.5])
def oiseaux():
    x = np.zeros(int(2.4 * SR))
    for d, f in ((.1, 2600), (.32, 3100), (1.2, 2300), (1.38, 2900), (1.56, 2500)): u = T(.15); a = int(d * SR); x[a:a + len(u)] += np.sin(2 * np.pi * (f * u + 1800 * u ** 2)) * np.sin(np.pi * u / .15) ** 2
    return x * .5
SONS = dict(feuillage=(feuillage, .45), pas=(pas, .8), chute=(chute, .75), oiseaux=(oiseaux, .3), souffle=(souffle, .5), cloche=(cloche, .4), ding=(ding, .42), pop=(pop, .6), gong=(gong, .7), etincelles=(etincelles, .5), boing=(boing, .55), pluie=(pluie, .5), tonnerre=(tonnerre, .6), grillon=(grillon, .8))
fx = np.zeros(N)
for ref, dec, s in film['bruits']:
    f, g = SONS[s]; pose(fx, f(), temps[ref][0] - .08 + dec, g)

# 3. Musique : pizzicati en ré mineur, malicieux ; bascule en majeur au moment de l'offre.
mus = np.zeros(N)
def pizz(f, d=.35): u = T(d); return sum(np.sin(2 * np.pi * f * k * u) / k ** 1.4 for k in (1, 2, 3, 4)) * np.exp(-u * 12) * np.minimum(1, u * 400)
def celesta(f): u = T(.9); return (np.sin(2 * np.pi * f * u) + .3 * np.sin(2 * np.pi * 4 * f * u) * np.exp(-u * 9)) * np.exp(-u * 5)
midi = lambda n: 440 * 2 ** ((n - 69) / 12)
b = 60 / 112
MIN = [(38, 45, [62, 65, 69]), (38, 45, [62, 65, 70]), (43, 50, [62, 67, 70]), (45, 52, [61, 64, 69])]
MAJ = [(38, 45, [62, 66, 69]), (43, 50, [62, 67, 71]), (45, 52, [61, 64, 69]), (38, 45, [62, 66, 74])]
bascule = temps.get('offre', [duree])[0]
MEL = [[0, None, 2, 1, None, 2, None, 1], [None, 2, None, 1, 0, None, 1, None]]
k = 0
if film.get('ambiance') == 'safari':  # kalimba, tambour et maracas ; silence comique après la chute
    b = 60 / 104; MOTIF = [0, None, 7, 12, None, 9, 7, None, 4, None, 7, 9, 12, None, 7, 4]
    trou = (temps['p2'][0] + .3, temps['a1'][0] - .1)
    for i in range(int(duree / (b / 4))):
        t0 = i * b / 4
        if trou[0] < t0 < trou[1]: continue
        n = MOTIF[i % 16]; base = [57, 57, 62, 64][(i // 16) % 4]
        if n is not None: u = T(.5); pose(mus, (np.sin(2 * np.pi * midi(base + n) * u) + .35 * np.sin(2 * np.pi * midi(base + n) * 5.4 * u) * np.exp(-u * 30)) * np.exp(-u * 9), t0, .3)
        if i % 8 in (0, 3, 6): u = T(.35); pose(mus, np.sin(2 * np.pi * (70 * u + 6 * np.exp(-u * 18))) * np.exp(-u * 11), t0, .6)
        pose(mus, bande(bruit(.05), 5000, 13000) * np.exp(-T(.05) * 70), t0, .1 if i % 2 else .05)
    k = 10 ** 6
while k * b * 4 < duree:
    m0 = k * b * 4; g = MAJ if m0 >= bascule - b * 2 else MIN; bas, qui, acc = g[k % 4]
    for q in range(4): pose(mus, pizz(midi(bas if q % 2 == 0 else qui), .5), m0 + q * b, .42)
    for q in range(4):
        for n in acc: pose(mus, pizz(midi(n), .25), m0 + q * b + b / 2, .1)
    for q, n in enumerate(MEL[k % 2]):
        if n is not None: pose(mus, celesta(midi(acc[n] + 12)), m0 + q * b / 2, .13)
    for q in range(8): pose(mus, bande(bruit(.05), 5000, 14000) * np.exp(-T(.05) * 90), m0 + q * b / 2, .1 if q % 2 else .05)
    k += 1

# 4. Mixage : la musique s'efface sous la voix.
vx = np.zeros(N)
for t0, x in voix: pose(vx, x / (np.abs(x).max() + 1e-9), t0, .8)
env = np.convolve((np.abs(vx) > .02).astype(float), np.ones(6000) / 6000, 'same')
echo = np.zeros(N)
for d, g in ((.043, .16), (.071, .11), (.113, .07)): a = int(d * SR); echo[a:] += g * vx[:-a]
fin = np.minimum(1, (duree - np.arange(N) / SR) / .7)
mix = (vx + echo + fx * (1 - .35 * np.clip(env, 0, 1)) + mus * (.75 - .42 * np.clip(env, 0, 1))) * fin
mix = np.tanh(mix * .9); mix = (mix / np.abs(mix).max() * .85 * 32767).astype(np.int16)
brut = tmp / 'mix.wav'
with wave.open(str(brut), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(mix.tobytes())
mesure = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(brut), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(mesure[mesure.rindex('{'):])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}"
(R / 'public/gerants').mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(brut), '-af', af, '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', str(R / f'public/gerants/{nom}.m4a')], check=True)
(R / f'src/gerants/{nom}.temps.json').write_text(json.dumps({'duree': duree, 'phrases': temps}, indent=1))
print('durée', duree); print(json.dumps(temps))
