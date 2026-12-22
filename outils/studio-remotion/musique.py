# Musique de fond douce et joyeuse, générée de zéro (donc libre de droits).
# Usage : python3 musique.py sortie.wav duree_secondes [joyeux|chill|energique|tropical]
import sys, random, wave
import numpy as np

SR = 44100
out, dur = sys.argv[1], float(sys.argv[2])
mood = sys.argv[3] if len(sys.argv) > 3 else 'joyeux'
rng = random.Random()
bpm = rng.choice({'chill': [76, 82, 88], 'energique': [118, 124, 128], 'tropical': [100, 106, 112]}.get(mood, [96, 100, 104, 108]))
beat = 60 / bpm
# Grilles d'accords majeures, en demi-tons depuis la tonique.
grilles = [[0, 7, 9, 5], [0, 5, 7, 5], [0, 9, 5, 7], [0, 4, 9, 7]]
grille = rng.choice(grilles)
tonique = 220 * 2 ** (rng.choice([0, 2, 3, 5]) / 12)
n = int(dur * SR)
t = np.arange(n) / SR
mix = np.zeros(n)

def note(f, start, length, amp, decay, harm=(1, .5, .25)):
    a, b = int(start * SR), min(n, int((start + length) * SR))
    if a >= n: return
    tt = np.arange(b - a) / SR
    env = np.exp(-tt * decay) * np.minimum(1, tt * 200)
    s = sum(h * np.sin(2 * np.pi * f * (k + 1) * tt) for k, h in enumerate(harm))
    mix[a:b] += amp * env * s

mesure = 4 * beat
k = 0
while k * mesure < dur:
    racine = tonique * 2 ** (grille[k % 4] / 12)
    triade = [racine, racine * 2 ** (4 / 12), racine * 2 ** (7 / 12)]
    if grille[k % 4] == 9: triade[1] = racine * 2 ** (3 / 12)  # accord mineur
    for f in triade:  # nappe
        note(f, k * mesure, mesure + .3, .05, .6, (1, .3))
    note(racine / 2, k * mesure, mesure, .11, 1.2, (1, .2))  # basse
    motif = rng.choice([[0, 1, 2, 1, 2, 1, 0, 2], [0, 2, 1, 2, 0, 2, 1, 2], [2, 1, 0, 1, 2, 1, 2, 0]])
    for i, j in enumerate(motif):  # arpège en croches (marimba en tropical, doux en chill)
        if mood == 'tropical': note(triade[j] * 2, k * mesure + i * beat / 2 + (beat / 4 if i % 2 else 0), beat / 2, .06, 14, (1, .1, .4))
        elif mood == 'chill': note(triade[j] * 2, k * mesure + i * beat, beat * 1.5, .03, 2.5, (1, .2)) if i < 4 else None
        else: note(triade[j] * 2, k * mesure + i * beat / 2, beat, .045, 6)
    if mood == 'energique':  # charleston sur les contretemps
        for b in range(8):
            a = int((k * mesure + b * beat / 2 + beat / 4) * SR)
            if a < n:
                m = min(n - a, int(.05 * SR))
                mix[a:a + m] += .03 * np.random.uniform(-1, 1, m) * np.exp(-np.arange(m) / SR * 80)
    for b in range(0 if mood == 'chill' else 4):  # petit battement
        a = int((k * mesure + b * beat) * SR)
        if a < n:
            m = min(n - a, int(.15 * SR)); tt = np.arange(m) / SR
            mix[a:a + m] += .12 * np.sin(2 * np.pi * (60 + 60 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 25)
    k += 1

fade = np.minimum(1, np.minimum(t / 1.0, (dur - t) / 1.5))
mix = np.tanh(mix * 1.4) * fade
mix = (mix / (np.abs(mix).max() + 1e-9) * .8 * 32767).astype(np.int16)
with wave.open(out, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(mix.tobytes())
