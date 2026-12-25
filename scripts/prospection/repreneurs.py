# Campings qui viennent de changer de propriétaire (les créations d'entreprise sont trop bruitées, testé le 25/12/2026) : annonces officielles et gratuites du BODACC.
# python3 repreneurs.py AAAA-MM-JJ [jours=10] [liste officielle Atout France .csv]
# Lecture seule, n'envoie rien. Écrit repreneurs.json à côté du script ; chaque fiche est relue avant d'entrer au CRM.
# Le site et le nombre d'emplacements viennent de la liste des hébergements classés (data.gouv.fr), jamais devinés.
import csv, datetime as dt, json, os, re, subprocess, sys, unicodedata
S = os.path.dirname(os.path.abspath(__file__))
API = 'https://bodacc-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/annonces-commerciales/records'
jour = dt.date.fromisoformat(sys.argv[1]); jours = int(sys.argv[2]) if len(sys.argv) > 2 else 10
liste = sys.argv[3] if len(sys.argv) > 3 else f'{S}/atout/h.csv'
VIDES = set('camping domaine de du des d la le les l a au aux et en sur the village club caravaning parc sarl sas sasu eurl sci'.split())
plat = lambda s: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', str(s or '').lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode()).strip()
mots = lambda s: {m for m in plat(s).split() if m not in VIDES and len(m) > 2}
CHAINES = re.compile(r'siblu|huttopia|onlycamp|only camp|aquadis|sandaya|capfun|yelloh|homair|camping.car park|commune de|la commune', re.I)

def annonces(famille):
    debut, sortie = jour - dt.timedelta(days=jours), []
    while True:
        ou = f'search("camping") and dateparution>=date\'{debut}\' and dateparution<=date\'{jour}\' and familleavis="{famille}"'
        r = subprocess.run(['curl', '-sG', '-m', '40', '--retry', '4', '--retry-all-errors', '--retry-delay', '3', API, '--data-urlencode', f'where={ou}', '--data-urlencode', 'limit=100',
                            '--data-urlencode', f'offset={len(sortie)}', '--data-urlencode', 'order_by=dateparution desc'], capture_output=True, text=True).stdout
        try: d = json.loads(r); lot = d['results']
        except (ValueError, KeyError): sys.exit(f'BODACC illisible : {r[:200]}')
        sortie += lot
        if not lot or len(sortie) >= d['total_count']: return sortie

def objets(x, cle):
    try: v = json.loads(x).get(cle) if isinstance(x, str) else (x or {}).get(cle)
    except ValueError: v = None
    return v if isinstance(v, list) else [v] if v else []

officiels = {}
if os.path.exists(liste):
    for r in csv.DictReader(open(liste, encoding='utf-8-sig'), delimiter=';'):
        if r['TYPOLOGIE ÉTABLISSEMENT'] == 'CAMPING': officiels.setdefault(plat(r['COMMUNE']), []).append(r)

fiches, vus = [], set()
for famille in ('vente',):
    for a in annonces(famille):
        nom = a.get('commercant') or ''
        etabs = [e for e in objets(a.get('listeetablissements'), 'etablissement') if re.search(r'camping|plein air', str(e.get('activite')) + nom, re.I)]
        if not etabs or CHAINES.search(nom) or re.search(r'camping-?cars? |mobil-?home.{0,20}(vente|repar)', str(etabs[0].get('activite')), re.I): continue
        e = etabs[0]; ad = e.get('adresse') or {}; ville = ad.get('ville') or (a.get('ville') or '').split(',')[-1].strip()
        noms = nom + ' ' + str(e.get('enseigne') or '') + ' ' + str(e.get('nomCommercial') or '')
        cle = plat(ville)
        if cle in vus: continue
        vus.add(cle)
        candidats = officiels.get(plat(ville), [])
        proches = [c for c in candidats if mots(c['NOM COMMERCIAL']) & (mots(noms + ' ' + str(ad)) - mots(ville))]
        sur = proches[0] if len(proches) == 1 or proches and len({c['SITE INTERNET'] for c in proches}) == 1 else candidats[0] if len(candidats) == 1 and not proches else None
        acte = a.get('acte'); acte = json.loads(acte) if isinstance(acte, str) else acte or {}
        fiches.append(dict(type=famille, paru=a['dateparution'], reprise=acte.get('dateCommencementActivite'), annonce=nom, enseigne=e.get('enseigne'),
                           ville=ville, cp=ad.get('codePostal') or a.get('cp'), adresse=' '.join(filter(None, (ad.get('numeroVoie'), ad.get('typeVoie'), ad.get('nomVoie')))),
                           origine=(e.get('origineFonds') or '')[:90], lien=a.get('url_complete'), certain=bool(proches and sur),
                           camping=sur['NOM COMMERCIAL'] if sur else None, site=sur['SITE INTERNET'] if sur else None,
                           emplacements=sur["NOMBRE D'EMPLACEMENTS"] if sur else None, etoiles=sur['CLASSEMENT'] if sur else None,
                           autres=[c['NOM COMMERCIAL'] for c in candidats] if not sur else []))
json.dump(fiches, open(f'{S}/repreneurs.json', 'w'), ensure_ascii=False, indent=1)
print(f'{len(fiches)} campings vendus, {sum(f["site"] not in (None, "", "-") for f in fiches)} avec un site connu')
for f in fiches:
    print(f'{f["paru"]} {f["type"][:5]} | {f["annonce"][:60]} | {f["ville"]} {f["cp"]} | {f["camping"] or "?"} | {f["emplacements"]} empl. | {f["site"]} | {"sûr" if f["certain"] else "à vérifier"} {f["autres"][:4] or ""}')
