# Crée les brouillons de relance du jour (J+4 « en une phrase », puis J+15 « je clos le sujet »)
# par le webhook Make sécurisé. Rien n'est envoyé : ce sont des brouillons Infomaniak.
# python3 relances_du_jour.py AAAA-MM-JJ <dossier prospects> <dossier relances> [nombre=5] [--essai]
import json, glob, os, subprocess, sys, html, re, datetime as dt
S = os.path.dirname(os.path.abspath(__file__))
date = sys.argv[1]; P = sys.argv[2]; R = sys.argv[3]
N = int(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[4].isdigit() else 5
essai = '--essai' in sys.argv
CLE = open(os.environ.get('CLE_BROUILLON_FICHIER', f'{S}/cle-brouillon.txt')).read().strip()
HOOK = open(os.environ.get('HOOK_BROUILLON_FICHIER', f'{S}/hook-brouillon.txt')).read().strip()  # webhook Make, hors dépôt
LEGAL = ('<p style="font-size:12px;color:#888;margin-top:24px">CampConnect, entreprise immatriculée au RCS d\'Évry '
         '(SIREN 109 189 803). Vous recevez ce message car votre adresse figure sur le site de votre camping. '
         'Pour ne plus être contacté, répondez simplement STOP.</p>')
SIGN = 'Johan Abitbol\nCampConnect · 06 51 74 94 93'
jour = dt.date.fromisoformat(date)
age = lambda s: (jour - dt.date.fromisoformat(s[:10])).days if s else -1

prospects = {os.path.basename(f)[:-5]: json.load(open(f)) for f in glob.glob(f'{P}/*.json')}
relances = {os.path.basename(f)[:-5]: json.load(open(f)) for f in glob.glob(f'{R}/*.json')}

def bonjour(d):
    n = (d.get('contact_nom') or '').split()
    return f'Bonjour {n[0]},' if n else 'Bonjour,'

def de(nom):  # « de » contracté : du Camping X, de la Comtesse, des Pins, de l'Airial
    for a, b in (('Camping ', 'du camping '), ('Aux ', 'des '), ('Au ', 'du '), ('Flower ', 'du Flower '), ('Domaine ', 'du domaine '), ('Le ', 'du '), ('Les ', 'des '), ('La ', 'de la '), ("L'", "de l'")):
        if nom.startswith(a): return b + nom[len(a):]
    return 'de ' + nom

# Rappel de l'angle choisi au premier mail (fiche : angle). generique = pas de rappel.
ANGLES = {'animations': 'vos animations', 'enfants': 'votre club enfants', 'ambiance_avis': "l'ambiance de votre camping",
          'international': 'vos vacanciers étrangers', 'grand_camping': 'votre grand parc', 'nouveaute': 'votre nouveauté', 'evenement': 'votre événement'}

LEGAL_EN = ('<p style="font-size:12px;color:#888;margin-top:24px">CampConnect, a company registered in Évry, France '
            '(SIREN 109 189 803). You are receiving this message because your address is listed on your campsite\'s website. '
            'To stop hearing from us, simply reply STOP.</p>')
SIGN_EN = 'Johan Abitbol\nCampConnect · +33 6 51 74 94 93'

def textes_en(etape, d):  # campings tenus par des anglophones (fiche : langue = « en »)
    nom = re.sub(r'\s*\(.*?\)', '', d.get('nom') or 'your campsite')
    n = (d.get('contact_nom') or '').split()
    hello = f'Hello {n[0]},' if n else 'Hello,'
    if etape == 'r1':
        return (f'{nom}, in one sentence',
                f"{hello}\n\nJust following up in one sentence: with CampConnect, your guests see your events "
                f"and sign up from their phone, with a simple QR code at reception.\n\n"
                f"I'm looking for a few campsites to use it free of charge for the 2027 season, in exchange for their feedback; "
                f"I take care of the whole set-up. Now is the easy time to do it: once the season starts, "
                f"you'll have better things to do.\n\n"
                f"I can prepare a preview of {nom} in the app, with your own events. Shall I send it? A simple \"yes\" is enough.\n\n{SIGN_EN}")
    return ('Closing the loop',
            f"{hello}\n\nI don't want to clutter your inbox, so I'll close the loop on my side.\n\n"
            f"If, while preparing the 2027 season, you'd like to see what your campsite would look like in the app, "
            f"just reply \"preview\" and I'll send it over.\n\nBest wishes,\n{SIGN_EN}")

def textes(etape, d):
    if d.get('langue') == 'en': return textes_en(etape, d)
    nom = re.sub(r'\s*\(.*?\)', '', d.get('nom') or 'votre camping')
    if etape == 'r1':
        rappel = ANGLES.get(d.get('angle'))
        intro = f"Je reviens vers vous au sujet de {rappel}. " if rappel else 'Je reviens vers vous en une phrase : '
        return (f'{nom}, en une phrase',
                f"{bonjour(d)}\n\n{intro}avec CampConnect, vos vacanciers voient vos animations "
                f"et s'y inscrivent depuis leur téléphone, par un simple QR code à l'accueil.\n\n"
                f"Je cherche quelques campings pour l'utiliser gratuitement pendant la saison 2027, en échange de leurs retours ; "
                f"je m'occupe de tout mettre en place. Autant le faire maintenant, au calme : "
                f"une fois la saison lancée, vous aurez autre chose à penser.\n\n"
                f"Je peux vous préparer un aperçu {de(nom)} dans l'app, avec vos propres animations. "
                f"Je vous l'envoie ? Un simple « oui » suffit.\n\n{SIGN}")
    return ('Je clos le sujet',
            f"{bonjour(d)}\n\nJe ne veux pas vous encombrer, je clos le sujet de mon côté.\n\n"
            f"Si cet hiver, en préparant la saison 2027, vous voulez voir à quoi ressemblerait votre camping dans l'app, "
            f"répondez simplement « aperçu » et je vous l'envoie.\n\nBonne préparation de saison,\n{SIGN}")

# Dernier envoi réel constaté (relevé Mails du 13/12/2026). Un brouillon plus récent n'est pas
# présumé envoyé : sinon on « relance » des campings qui n'ont jamais reçu le premier mail.
# À avancer quand un relevé Mails confirme de nouveaux envois.
DERNIER_ENVOI = '2026-12-01'

def envoye_le(d):  # date d'envoi connue, ou brouillon créé il y a 3 jours (Johan l'envoie entre-temps)
    if d.get('etape') == 'email_envoye': return d.get('date_envoi')
    m = re.search(r'(\d{4}-\d{2}-\d{2})', d.get('note_brouillon') or '')
    if d.get('etape') == 'a_contacter' and m and m.group(1) <= DERNIER_ENVOI:
        return str(dt.date.fromisoformat(m.group(1)) + dt.timedelta(days=3))

def vivant(d):  # toujours sans réponse, adresse valide, pas en pause
    if not envoye_le(d) or not d.get('email'): return False
    pd = d.get('prochaine_date')
    return not (pd and pd[:10] > date)

choix = []
for k, d in prospects.items():   # clôtures d'abord (J+11 après la relance), puis relances (J+4 après le 1er mail)
    if vivant(d) and f'{k}-r1' in relances and f'{k}-r2' not in relances and relances[f'{k}-r1'].get('date', '') <= DERNIER_ENVOI and age(relances[f'{k}-r1'].get('date')) >= 11:
        choix.append((0, relances[f'{k}-r1']['date'], k, 'r2'))
for k, d in prospects.items():
    if vivant(d) and f'{k}-r1' not in relances and age(envoye_le(d)) >= 4:
        choix.append((1, envoye_le(d), k, 'r1'))
choix = sorted(choix)[:N]

os.makedirs(f'{S}/relances-{date}', exist_ok=True)
ecritures = []
for _, _, k, etape in choix:
    d = prospects[k]; objet, texte = textes(etape, d)
    corps = ''.join(f'<p>{html.escape(p).replace(chr(10), "<br>")}</p>' for p in texte.split('\n\n')) + (LEGAL_EN if d.get('langue') == 'en' else LEGAL)
    if essai:
        print(f'--- {k} | {d["email"]} | {etape} | {objet}\n{texte}\n'); continue
    r = subprocess.run(['curl', '-s', '-m', '60', '--form-string', f'cle={CLE}', '--form-string', f'destinataire={d["email"]}',
                        '--form-string', f'objet={objet}', '--form-string', f'html={corps}', HOOK], capture_output=True, text=True)
    print(f'{k} | {d["email"]} | {etape} | {objet} | {r.stdout.strip() or r.stderr.strip()}')
    if r.stdout.strip() == 'Accepted':
        p = f'{S}/relances-{date}/{k}-{etape}.json'
        json.dump({'prospect': k, 'etape': etape, 'date': date, 'email': d['email'], 'objet': objet}, open(p, 'w'), ensure_ascii=False)
        ecritures.append({'op': 'set', 'collection': 'relances', 'doc_id': f'{k}-{etape}', 'file_path': p})
print(json.dumps(ecritures, ensure_ascii=False))
