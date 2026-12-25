# Affiche A4 au nom d'un camping, avec le QR code de son espace (kit du oui : docs/KIT_OUI.md).
# pip install segno ; python3 affiche.py camping.json <dossier de sortie> → affiche-<slug>.pdf et .png
# camping.json : {"slug", "nom", "fond": "#1f5f5a", "accent": "#ffcf5c", "langue": "fr"|"en", "logo": url ou "", "animations": [["Lundi", "Loto"], ["", "Paëlla"]]}
# Seulement des animations lues sur le site du camping, 4 au plus. Relire l'image avant de l'envoyer.
import html, json, os, re, subprocess, sys
import segno
FR = ("Qui vient ce soir&nbsp;?","Scanne, inscris-toi à la soirée, retrouve les autres.","Gratuit, sans compte à créer","et les idées des autres vacanciers")
EN = ("Who’s coming tonight?","Scan, sign up for the evening, join the others.","Free, no account needed","plus whatever the other guests suggest")
d = json.load(open(sys.argv[1])); sortie = os.path.abspath(sys.argv[2]); s = d['slug']; l = d.get('langue', 'fr')
if not re.fullmatch(r'[a-z0-9-]+', s) or not all(re.fullmatch(r'#[0-9a-fA-F]{6}', d[k]) for k in ('fond', 'accent')): sys.exit('slug ou couleur invalide')
n, c, j = html.escape(d['nom']), d['fond'], d['accent']; h, t, g, p = EN if l == 'en' else FR
q = segno.make('https://app.campconnect.fr/join/' + s, error='m', micro=False).svg_inline(scale=10, border=0, dark='#111', omitsize=True)
li = ''.join('<li>' + (f'<b>{html.escape(a)}</b>' if a else '') + f'<span>{html.escape(b)}</span></li>' for a, b in d['animations'][:4])
logo = f'<img src="{html.escape(d["logo"])}">' if d.get('logo') else ''
base = f'{sortie}/affiche-{s}'
open(base + '.html', 'w').write(f'''<!doctype html><html lang="{l}"><meta charset="utf-8"><title>Affiche {n}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;800&display=swap"><style>
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}body{{width:210mm;height:297mm;background:{c};color:#fff;font-family:'Bricolage Grotesque',sans-serif;font-weight:500;padding:16mm 16mm 14mm;display:flex;flex-direction:column;-webkit-print-color-adjust:exact}}
.t{{display:flex;align-items:center;gap:6mm;font-size:19pt;min-height:20mm}}.t img{{height:20mm;max-width:40mm;object-fit:contain;background:#fff;border-radius:4mm;padding:2mm}}
h1{{font-size:70pt;line-height:.93;font-weight:800;letter-spacing:-.03em;margin:9mm 0 10mm;color:{j};text-wrap:balance}}
ul{{list-style:none;font-size:23pt;line-height:1.2;flex:1}}li{{display:flex;gap:6mm;padding:3mm 0;border-bottom:.5mm solid #ffffff40}}li b{{width:36mm;font-weight:800}}
.q{{background:#fff;color:#151515;border-radius:7mm;padding:9mm;display:flex;gap:10mm;align-items:center}}.q svg{{width:70mm;height:70mm;flex:none}}.q p{{font-size:23pt;line-height:1.18;font-weight:800;margin-bottom:5mm}}.q small{{font-size:14pt;display:block}}
</style><body><div class="t">{logo}<span>{n}</span></div><h1>{h}</h1><ul>{li}<li style="border:0;opacity:.85"><span>… {p}</span></li></ul><div class="q">{q}<div><p>{t}</p><small>{g}</small></div></div></body></html>''')
js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:794,height:1123}});const f=process.argv[1];
await p.goto('file://'+f+'.html',{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);const h=await p.evaluate(()=>document.documentElement.scrollHeight);
await p.pdf({path:f+'.pdf',preferCSSPageSize:true,printBackground:true});await p.screenshot({path:f+'.png'});await b.close();console.log(h>1125?'DÉBORDE : raccourcir':'une page');})()"""
r = subprocess.run(['node', '-e', js, base], capture_output=True, text=True); print(r.stdout, r.stderr[-300:])
os.remove(base + '.html')
