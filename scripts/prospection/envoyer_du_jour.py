# Envoie des brouillons Infomaniak existants par le scénario Make (accord de Johan du 22/12/2026, à partir du 5/01/2027).
# python3 envoyer_du_jour.py AAAA-MM-JJ <dossier prospects à jour> [nombre=7] [--affiches] [--essai]
# --affiches : les 4 mails avec affiche. Sinon : premiers mails uniquement, petits campings d'abord.
# Quota Make gratuit : 1 000 opérations/mois, 4 par envoi ou lecture ; d'où 7 par jour et la liste des brouillons gardée 7 jours.
# Jamais envoyé : refus/STOP, camping ayant déjà écrit, adresse ayant déjà reçu un mail, brouillon « Re: » de Johan.
import datetime as dt, glob, json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from releve_boite import HOOK, S, adresse, lire
essai = '--essai' in sys.argv; affiches = '--affiches' in sys.argv
args = [a for a in sys.argv[1:] if not a.startswith('--')]
jour = dt.date.fromisoformat(args[0]); N = min(int(args[2]) if len(args) > 2 else 7, 15)
if not essai:
    if jour != dt.date.today(): sys.exit('La date doit être celle du jour.')
    if jour < dt.date(2027, 1, 5) or jour.weekday() > 4: sys.exit("Pas d'envoi : avant le 5/01/2027 ou week-end.")
CLE = '' if essai else open(os.environ.get('CLE_ENVOI_FICHIER', f'{S}/cle-envoi.txt')).read().strip()
TIEDES = {'contact@lacdeneguenou.fr', 'campingdulacdescharmilles@orange.fr', 'camping@caravanningfrance.com', 'letangbleu@orange.fr'}
OBJETS_TIEDES = ('avant la saison', 'before the season starts')

fiches = {}
for f in glob.glob(f'{args[1]}/*.json'):
    d = json.load(open(f)); e = (d.get('email') or '').strip().lower()
    if e: fiches.setdefault(e, []).append(d)
if len(fiches) < 300: sys.exit(f'Fichier de prospects incomplet ({len(fiches)} adresses) : on arrête.')

def tranches(dossier, debut, pas, longueur):
    t, fin = [], jour + dt.timedelta(days=2)
    while debut < fin:
        b = min(debut + dt.timedelta(days=pas), fin); t.append((dossier, str(debut), str(b), 300, longueur)); debut = b - dt.timedelta(days=1) if b < fin else fin
    return t
ENVOYES, RECUS, CACHE = (f'{S}/boite/{n}.json' for n in ('envoyes', 'recus', 'brouillons'))
age = lambda f: time.time() - os.path.getmtime(f) if os.path.exists(f) else 1e9
if max(age(ENVOYES), age(RECUS)) > 6 * 3600: sys.exit('Boîte non relevée ce matin : lancer releve_boite.py avant.')
ENV = json.load(open(ENVOYES)); recus = set(json.load(open(RECUS)))
if age(CACHE) > 7 * 86400 or affiches:
    with ThreadPoolExecutor(3) as ex: res = list(ex.map(lambda t: lire(*t), tranches('Drafts', dt.date(2026, 11, 8), 25, 3000)))
    json.dump({m['id']: m for r in res for m in r}, open(CACHE, 'w'), ensure_ascii=False)
brouillons = json.load(open(CACHE))

# --affiches : seulement la version validée par Johan le 23/12 (collection « envois_2027_01_05 » du CRM, un .json par camping
# dans envois-0105/). Objet et texte doivent être identiques, sinon rien ne part à ce camping.
serre = lambda t: re.sub(r'\s+', '', t)
VALIDES = {}
if affiches:
    for f in glob.glob(f'{S}/envois-0105/*.json'):
        d = json.load(open(f)); d = d.get('data', d); VALIDES[d['destinataire'].lower()] = (d['objet'], serre(d['texte']))
    if set(VALIDES) != TIEDES: sys.exit("Version validée des affiches introuvable ou incomplète : rien n'est envoyé.")

GENERIQUES = {'gmail.com', 'orange.fr', 'wanadoo.fr', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'free.fr', 'sfr.fr', 'laposte.net', 'yahoo.fr', 'yahoo.com', 'live.fr', 'icloud.com'}
dom = lambda e: e.split('@')[-1]
refus = {e for e, ds in fiches.items() if any(d.get('etape') == 'perdu' for d in ds)}
refus_dom = {dom(e) for e in refus | recus} - GENERIQUES
choix, vus = [], set()
for m in sorted(brouillons.values(), key=lambda m: -int(m['id'])):   # la version la plus récente d'abord
    e = adresse(m['a']); tiede = m['objet'].endswith(OBJETS_TIEDES) and e in TIEDES
    if not e or e in vus or e in refus: continue
    if affiches:
        if tiede and (m['objet'], serre(m['texte'])) == VALIDES[e] and not any(j >= '2026-12-22' for j in ENV.get(e, [])): vus.add(e); choix.append((0, m, e))
        continue
    ds = fiches.get(e)
    if tiede or not ds or e in ENV or e in recus or dom(e) in refus_dom: continue
    if any(d.get('etape') != 'a_contacter' for d in ds) or m['objet'].lower().startswith(('re:', 're :')): continue
    if re.search(r'STOP|fin d.année', m['texte']) is None or 'fin d' in m['texte'] and 'année' in m['texte']: continue  # mention légale obligatoire, pas de vœux périmés
    n = ds[0].get('emplacements'); n = int(n) if re.fullmatch(r'\d+', str(n or '').strip()) else (int(x[1]) if (x := re.match(r'(\d+)\s*(emplacements|empl)', str(n or ''))) else 999)
    if n < 20: n += 500   # trop petit pour une vie de camping : après les autres
    vus.add(e); choix.append((n, m, e))
choix = sorted(choix, key=lambda c: (c[0], int(c[1]['id'])))
print(f'{len(choix)} brouillons envoyables')
if affiches and TIEDES - vus: print('MANQUANTS, rien ne leur est envoyé :', sorted(TIEDES - vus))
for n, m, e in choix[:N]:
    if essai: print('ESSAI', n if n < 500 else '?', e, '|', m['objet']); continue
    champs = dict(cle_envoi=CLE, action='envoyer', id=m['id'], destinataire=e)
    if not affiches and 'www.campconnect.fr' not in m['texte']: champs['site'] = 'oui'   # Make ajoute www.campconnect.fr sous le téléphone (Johan, 23/12)
    r = subprocess.run(['curl', '-s', '-m', '50'] + sum((['--form-string', f'{k}={v}'] for k, v in champs.items()), []) + [HOOK], capture_output=True, text=True).stdout
    print(e, '|', m['objet'], '|', r)
    if r != 'Accepted': print('ARRÊT : réponse inattendue.'); break
    ENV[e] = sorted(set(ENV.get(e, [])) | {str(jour)}); json.dump(ENV, open(ENVOYES, 'w'), ensure_ascii=False)   # jamais deux fois
    time.sleep(4)
if not essai and choix:
    time.sleep(8); partis = {adresse(m['a']) for m in lire('Sent', str(jour - dt.timedelta(days=1)), str(jour + dt.timedelta(days=2)), 200, 20) if m['date'][:10] == str(jour)}
    print('CONFIRMÉS dans Envoyés :', [e for _, _, e in choix[:N] if e in partis]); print('NON CONFIRMÉS (ne pas renvoyer) :', [e for _, _, e in choix[:N] if e not in partis])
