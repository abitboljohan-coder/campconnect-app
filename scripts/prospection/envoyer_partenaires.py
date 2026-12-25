# Envoie en un lot les mails aux offices de tourisme et syndicats de campings (accord de Johan du 25/12/2026 : 10 mails, à partir du 5/01/2027).
# python3 envoyer_partenaires.py AAAA-MM-JJ <dossier des .json {a, objet, texte}> [--essai]
# Lancer releve_boite.py le matin même. Jamais deux fois la même adresse, 10 mails au plus.
import datetime as dt, glob, html, json, os, subprocess, sys, time
S = os.path.dirname(os.path.abspath(__file__)); essai = '--essai' in sys.argv; args = [a for a in sys.argv[1:] if not a.startswith('--')]
jour = dt.date.fromisoformat(args[0]); E, R = f'{S}/boite/envoyes.json', f'{S}/boite/recus.json'
if not essai and (jour != dt.date.today() or jour < dt.date(2027, 1, 5) or jour.weekday() > 4): sys.exit("Pas d'envoi : mauvaise date ou week-end.")
if not essai and max(time.time() - os.path.getmtime(f) for f in (E, R)) > 6 * 3600: sys.exit('Boîte non relevée ce matin.')
ENV = json.load(open(E)); recus = {x.lower() for x in json.load(open(R))}
LEGAL = ('<p style="font-size:12px;color:#888;margin-top:24px">CampConnect, entreprise immatriculée au RCS d\'Évry (SIREN 109 189 803). '
         'Vous recevez ce message car votre adresse professionnelle est publiée par votre organisme. Pour ne plus être contacté, répondez simplement STOP.</p>')
lot = []
for f in sorted(glob.glob(f'{args[1]}/*.json'))[:10]:
    d = json.load(open(f)); a = d['a'].lower()
    if a in ENV or a in recus: print('ÉCARTÉ (déjà en contact)', a); continue
    h = ''.join('<p>' + html.escape(p).replace('\n', '<br>') + '</p>' for p in d['texte'].split('\n\n')) + LEGAL
    print('ESSAI' if essai else 'ENVOI', a, '|', d['objet']); lot.append({'destinataire': a, 'objet': d['objet'], 'html': h})
if essai or not lot: sys.exit()
for m in lot: ENV[m['destinataire']] = [str(jour)]
json.dump(ENV, open(E, 'w'), ensure_ascii=False)
t = f'{S}/lot.json'; json.dump({'cle_envoi': open(f'{S}/cle-envoi.txt').read().strip(), 'action': 'lot', 'mails': lot}, open(t, 'w'), ensure_ascii=False)
print(len(lot), 'mails :', subprocess.run(['curl', '-s', '-m', '60', '-H', 'Content-Type: application/json', '--data-binary', f'@{t}', open(f'{S}/hook-brouillon.txt').read().strip()], capture_output=True, text=True).stdout)
os.remove(t)
