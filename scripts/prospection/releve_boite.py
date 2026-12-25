# Relevé de contact@campconnect.fr par le scénario Make (LECTURE SEULE : ne marque rien comme lu, n'envoie rien).
# python3 releve_boite.py AAAA-MM-JJ [jours=7]  → affiche les mails reçus, écrit boite/envoyes.json
# (adresse → jours d'envoi réels, depuis le 1/10/2026), utilisé par relances_du_jour.py.
# --alerte : seulement les mails reçus aujourd'hui (4 opérations Make au lieu de 12), pour prévenir vite d'une réponse.
# Clé de lecture et adresse du webhook : fichiers hors dépôt.
import datetime as dt, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
S = os.path.dirname(os.path.abspath(__file__))
HOOK = open(os.environ.get('HOOK_BROUILLON_FICHIER', f'{S}/hook-brouillon.txt')).read().strip()
CLE = open(os.environ.get('CLE_LECTURE_FICHIER', f'{S}/cle-lecture.txt')).read().strip()
adresse = lambda s: (re.search(r'[\w.+-]+@[\w.-]+', s or '') or [''])[0].lower()

def lire(dossier, depuis, avant, maximum=300, longueur=60):
    champs = dict(cle_lecture=CLE, action='lire', dossier=dossier, depuis=depuis, avant=avant, maximum=maximum, longueur=longueur)
    r = subprocess.run(['curl', '-s', '-m', '55'] + sum((['--form-string', f'{k}={v}'] for k, v in champs.items()), []) + [HOOK],
                       capture_output=True, text=True).stdout
    if not r.startswith('FIN_OK'): raise SystemExit(f'Lecture impossible ({dossier}) : {r[:200] or "pas de réponse"}')
    mails = [dict(zip(('id', 'date', 'de', 'a', 'objet', 'texte'), (b.split('@@', 5) + [''] * 6)[:6])) for b in r.split('@@MAIL@@')[1:]]
    mails = [m for m in mails if m['id']]
    if len(mails) >= maximum: raise SystemExit(f'{dossier} {depuis} : plafond de {maximum} atteint, réduire la période')
    return mails

if __name__ == '__main__':
    if '--alerte' in sys.argv:
        j = dt.date.fromisoformat(sys.argv[1])
        for m in lire('INBOX', str(j), str(j + dt.timedelta(days=2)), 60, 1200): print(m['date'], m['de'], '|', m['objet'], '\n   ', re.sub(r'\s+', ' ', m['texte'])[:700])
        sys.exit()
    jour = dt.date.fromisoformat(sys.argv[1]); jours = int(sys.argv[2]) if len(sys.argv) > 2 else 7
    demain = jour + dt.timedelta(days=2)
    os.makedirs(f'{S}/boite', exist_ok=True)
    f = f'{S}/boite/envoyes.json'
    envois = json.load(open(f)) if os.path.exists(f) else {}
    debut = jour - dt.timedelta(days=jours + 1) if envois else dt.date(2026, 10, 1)
    tranches = []
    while debut < demain:
        fin = min(debut + dt.timedelta(days=14), demain); tranches.append(('Sent', str(debut), str(fin))); debut = fin - dt.timedelta(days=1) if fin < demain else fin
    recus = [(d, str(jour - dt.timedelta(days=jours)), str(demain), 100, 1200) for d in ('INBOX', 'Spam')]
    fr = f'{S}/boite/recus.json'; ecrivains = set(json.load(open(fr))) if os.path.exists(fr) else None
    if ecrivains is None:   # premier passage : tous ceux qui ont écrit depuis octobre
        ecrivains = {adresse(m['de']) for d in ('INBOX', 'Spam') for m in lire(d, '2026-10-01', str(demain), 300, 20)}
    with ThreadPoolExecutor(3) as ex: res = list(ex.map(lambda t: lire(*t), recus + tranches))
    json.dump(sorted(ecrivains | {adresse(m['de']) for r in res[:2] for m in r}), open(fr, 'w'), ensure_ascii=False)  # lu par envoyer_du_jour.py
    for m in sum(res[2:], []):
        a = adresse(m['a'])
        if a: envois[a] = sorted(set(envois.get(a, [])) | {m['date'][:10]})
    json.dump(envois, open(f, 'w'), ensure_ascii=False)
    print(f'{len(envois)} adresses écrites depuis le 1/10/2026')
    for nom, r in (('REÇUS', res[0]), ('SPAM', res[1])):
        print(f'--- {nom} ({len(r)})')
        for m in r: print(m['date'], m['de'], '|', m['objet'], '\n   ', re.sub(r'\s+', ' ', m['texte'])[:500])
