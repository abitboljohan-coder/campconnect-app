# Liste officielle des campings classés (Atout France, licence ouverte) -> campings.json (page) et campings.sql (référence côté serveur)
# python3 -I campings.py hebergements_classes.csv   (source : data.classement.atout-france.fr, jeu « Hébergements touristiques classés »)
import csv, json, re, sys, unicodedata, pathlib
ICI = pathlib.Path(__file__).parent
PETITS = {'de','du','des','la','le','les','et','sur','sous','en','au','aux','a','à','lès','lez','d','l'}
def joli(s):
    s = re.sub(r'\s+', ' ', s.replace('’', "'")).strip()
    if s != s.upper(): return s
    m = re.split(r"([ '\-/(])", s.lower())
    return ''.join(x if (i and x in PETITS) else x[:1].upper() + x[1:] for i, x in enumerate(m))
def slug(s): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', s.lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode()).strip('-')
L = {}
for r in csv.DictReader(open(sys.argv[1], encoding='utf-8-sig'), delimiter=';'):
    if r['TYPOLOGIE ÉTABLISSEMENT'] != 'CAMPING': continue
    n, v, cp = joli(r['NOM COMMERCIAL']), joli(r['COMMUNE']), r['CODE POSTAL'].strip()
    if n and re.fullmatch(r'\d{5}', cp): L[f'{slug(n)[:80].strip("-")}-{cp}'] = (n[:120], v[:80], cp)
L = sorted(L.items(), key=lambda x: slug(x[1][0]))
(ICI / 'campings.json').write_text('[\n' + ',\n'.join(json.dumps([k, *v], ensure_ascii=False, separators=(',', ':')) for k, v in L) + '\n]\n', encoding='utf-8')
q = lambda s: "'" + s.replace("'", "''") + "'"
(ICI / 'campings.sql').write_text('insert into public.departs_campings (cle, nom, commune, code_postal) values\n' + ',\n'.join('(' + ','.join(map(q, (k, *v))) + ')' for k, v in L) + '\non conflict (cle) do update set nom = excluded.nom, commune = excluded.commune;\n', encoding='utf-8')
print(len(L), 'campings')
