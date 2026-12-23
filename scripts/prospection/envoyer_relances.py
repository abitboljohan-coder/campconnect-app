# Envoie la relance unique (J+4 et plus) par le scénario Make, route « Lot de relances » : 2 opérations + 1 par mail.
# Accord de Johan du 23/12/2026 : à partir du 11/01/2027, UNE relance par camping sans réponse, offre actuelle.
# python3 envoyer_relances.py AAAA-MM-JJ <dossier prospects à jour> [nombre=8] [--essai]
# Jamais : refus/STOP, camping ou domaine ayant déjà écrit, adresse ayant reçu 0 ou 2 mails et plus, prochaine_date future.
import datetime as dt, glob, html, json, os, re, subprocess, sys, time
S = os.path.dirname(os.path.abspath(__file__))
essai = '--essai' in sys.argv; args = [a for a in sys.argv[1:] if not a.startswith('--')]
jour = dt.date.fromisoformat(args[0]); N = min(int(args[2]) if len(args) > 2 else 8, 15)
if not essai and (jour != dt.date.today() or jour < dt.date(2027, 1, 11) or jour.weekday() > 4): sys.exit("Pas d'envoi : date différente d'aujourd'hui, avant le 11/01/2027 ou week-end.")
# Textes et formules repris tels quels de relances_du_jour.py (partie avant la lecture des dossiers et fonctions de texte)
src = open(f'{S}/relances_du_jour.py').read()
bloc = src[src.index('LEGAL = ('):src.index('jour = dt.date')] + src[src.index('def bonjour'):src.index('# Envois réels lus')]
if 'ANGLES' not in bloc: bloc = src[src.index('ANGLES ='):src.index('def bonjour')] + bloc
exec(bloc)
ENVOYES, RECUS = f'{S}/boite/envoyes.json', f'{S}/boite/recus.json'
if not essai and max(time.time() - os.path.getmtime(f) for f in (ENVOYES, RECUS)) > 6 * 3600: sys.exit('Boîte non relevée ce matin : lancer releve_boite.py avant.')
ENV = json.load(open(ENVOYES)); recus = {e.lower() for e in json.load(open(RECUS))}
fiches = {}
for f in glob.glob(f'{args[1]}/*.json'):
    d = json.load(open(f)); e = (d.get('email') or '').strip().lower()
    if e: fiches.setdefault(e, []).append((os.path.basename(f)[:-5], d))
if len(fiches) < 300: sys.exit(f'Fichier de prospects incomplet ({len(fiches)} adresses) : on arrête.')
GENERIQUES = {'gmail.com', 'orange.fr', 'wanadoo.fr', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'free.fr', 'sfr.fr', 'laposte.net', 'yahoo.fr', 'yahoo.com', 'live.fr', 'icloud.com'}
dom = lambda e: e.split('@')[-1]
refus = {e for e, l in fiches.items() if any(d.get('etape') == 'perdu' for _, d in l)}
fermes = {dom(e) for e in refus | recus} - GENERIQUES
choix = []
for e, l in fiches.items():
    k, d = l[0]; j = ENV.get(e, [])
    if len(j) != 1 or (jour - dt.date.fromisoformat(j[0][:10])).days < 4 or e in refus or e in recus or dom(e) in fermes: continue
    if any(x.get('etape') not in ('a_contacter', 'email_envoye') or (x.get('prochaine_date') or '')[:10] > str(jour) for _, x in l): continue
    try: score = float(d.get('score') or 0)
    except ValueError: score = 0
    choix.append((-score, j[0], k, e, d))
choix.sort(key=lambda c: c[:4])
print(f'{len(choix)} relances possibles')
cle = open(f'{S}/cle-envoi.txt').read().strip(); hook = open(f'{S}/hook-brouillon.txt').read().strip()
def corps(d):
    objet, texte = textes('r1', d)
    en = d.get('langue') == 'en'
    texte = re.sub(r'(74 94 93)', r'\1\nwww.campconnect.fr', texte)
    return objet, texte, ''.join(f'<p>{html.escape(p).replace(chr(10), "<br>")}</p>' for p in texte.split('\n\n')) + (LEGAL_EN if en else LEGAL)
def envoyer(lot):   # un seul appel : 2 opérations + 1 par mail
    mails = [{'destinataire': e, 'objet': o, 'html': h} for e, o, h in lot]
    f = f'{S}/lot.json'; json.dump({'cle_envoi': cle, 'action': 'lot', 'mails': mails}, open(f, 'w'), ensure_ascii=False)
    r = subprocess.run(['curl', '-s', '-m', '60', '-H', 'Content-Type: application/json', '--data-binary', f'@{f}', hook], capture_output=True, text=True).stdout.strip()
    os.remove(f); return r
if __name__ == '__main__':
    lot = []
    for s, _, k, e, d in choix[:N]:
        objet, texte, h = corps(d)
        if essai: print('ESSAI', -s, k, e, '|', objet, '|', re.sub(r'\s+', ' ', texte)[:150]); continue
        lot.append((e, objet, h)); print(k, '|', e, '|', objet)
    if lot:   # noté avant l'envoi : jamais deux fois, même en cas de doute
        for e, _, _ in lot: ENV[e] = sorted(set(ENV[e]) | {str(jour)})
        json.dump(ENV, open(ENVOYES, 'w'), ensure_ascii=False)
        r = envoyer(lot); print(f'{len(lot)} relances :', r)
        if r != 'Accepted': print("Réponse inattendue : vérifier l'exécution Make, ne rien renvoyer.")
