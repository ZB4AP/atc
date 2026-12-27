#!/usr/bin/env python3
"""Maakt data/<icao>.json en data/maatschappijen.json uit de bronbestanden.
Gebruik: python3 tools/bouw-veld.py <map met bronnen> <ICAO>
Bronnen: runways.csv en airports.csv (OurAirports), gn_<ICAO>.xml (FlightGear), os_<icao>.json en al/*.json (openScope)."""
import csv, json, math, os, re, sys
import xml.etree.ElementTree as ET

bron, icao = sys.argv[1], sys.argv[2].upper()
hier = os.path.dirname(os.path.abspath(__file__))
extra = json.load(open(os.path.join(hier, 'velden', icao.lower() + '.json')))

veld = next(r for r in csv.DictReader(open(f'{bron}/airports.csv', encoding='utf-8')) if r['ident'] == icao)
lat0, lon0 = float(veld['latitude_deg']), float(veld['longitude_deg'])
kx, ky = math.cos(math.radians(lat0)) * 111320, 110540
xy = lambda la, lo: (round((lo - lon0) * kx, 1), round((la - lat0) * ky, 1))

def graad(s):  # "N52 20.655"
    m = re.match(r'([NSEW])(\d+) ([\d.]+)', s)
    v = int(m[2]) + float(m[3]) / 60
    return -v if m[1] in 'SW' else v

banen = []
us = extra['regio'] == 'us'
baannaam = lambda n: n.lstrip('0') if us else re.sub(r'^\d+', lambda m: m[0].zfill(2), n)
for r in csv.DictReader(open(f'{bron}/runways.csv', encoding='utf-8')):
    if r['airport_ident'] != icao or r['closed'] == '1': continue
    a = xy(float(r['le_latitude_deg']), float(r['le_longitude_deg'])); b = xy(float(r['he_latitude_deg']), float(r['he_longitude_deg']))
    koers = round(math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])) % 360, 1)
    banen.append({'a': baannaam(r['le_ident']), 'b': baannaam(r['he_ident']), 'pa': a, 'pb': b, 'koers': koers,
                  'lengte': round(math.hypot(b[0] - a[0], b[1] - a[1])), 'breedte': round(float(r['width_ft']) * .3048)})

NIET = re.compile(r'hangar|maint|glider|gat[_-]|heli|hold|general|aviation|^ang|polizei|uscg|east_ramp_parking|north_ramp|business|^ga$|^ga[_-]|deice|de-ice|test|run', re.I)
def gatenaam(ruw):
    """Van 'American_Airlines_7', 'Apron_V_01' of 'Stand 9' naar wat er op het bord staat: 8-7, V01, 9."""
    t = [q for q in re.split(r'[_ ]+', ruw) if q]
    if icao == 'KJFK':
        if t[0] == 'Terminal' and len(t) > 2: return t[1] + '-' + ''.join(t[2:])
        if t[0] == 'American': return '8-' + ''.join(t[2:])
    l = [q for q in t if re.fullmatch(r'[A-Z]{0,2}\d{1,3}[A-Z]?|[A-Z]', q)]
    n = ''.join(l[-2:]) if len(l) > 1 and re.fullmatch('[A-Z]', l[-2]) else l[-1] if l else ''
    if icao == 'KSAN' and t[0] == 'Terminal': n = t[1] + '-' + n
    return n if re.search(r'\d', n) else ''
g = ET.parse(f'{bron}/gn_{icao}.xml').getroot()
punten, gates = {}, []
for p in g.findall('.//Parking'):
    i = int(p.get('index')); x, y = xy(graad(p.get('lat')), graad(p.get('lon'))); punten[i] = [x, y, 0]
    naam = (p.get('name') or '') + (p.get('number') or '')
    if icao != 'EHAM':
        ruw = naam; naam = '' if NIET.search(ruw) or p.get('type') not in ('gate', 'cargo') else gatenaam(ruw)
        if icao == 'EBBR' and p.get('type') == 'gate': naam = str(int(p.get('number')) + 100)
        while naam and any(q['naam'] == naam for q in gates): naam += 'A' if naam[-1].isdigit() else ''; naam = '' if any(q['naam'] == naam for q in gates) and not naam[-1].isdigit() else naam
    if naam and not any(q['naam'] == naam for q in gates) and (icao != 'EHAM' or p.get('type') in ('gate', 'cargo') and re.fullmatch(r'[A-Z]\d{1,2}', naam)):
        gates.append({'n': i, 'naam': naam, 'koers': round(float(p.get('heading') or 0)), 'r': round(float(p.get('radius') or 20)), 'wie': [c for c in (p.get('airlineCodes') or '').split(',') if c], 'vracht': p.get('type') == 'cargo' or 'cargo' in (p.get('name') or '').lower()})
for n in g.findall('.//TaxiNodes/node'):
    x, y = xy(graad(n.get('lat')), graad(n.get('lon'))); punten[int(n.get('index'))] = [x, y, 1 if n.get('isOnRunway') == '1' else 0]

def opbaan(p):
    """Index van de baan waar dit punt op ligt, met de afstand vanaf kop a; anders None."""
    best = None
    for k, b in enumerate(banen):
        dx, dy = b['pb'][0] - b['pa'][0], b['pb'][1] - b['pa'][1]; L = b['lengte']
        s = ((p[0] - b['pa'][0]) * dx + (p[1] - b['pa'][1]) * dy) / L
        d = abs((p[0] - b['pa'][0]) * dy - (p[1] - b['pa'][1]) * dx) / L
        if -80 <= s <= L + 80 and d < 45 and (best is None or d < best[2]): best = (k, round(s), d)
    return best

if icao != 'EHAM':  # niet overal staat bij een punt dat het op de baan ligt
    for i, p in punten.items():
        for b in banen:
            dx, dy = b['pb'][0] - b['pa'][0], b['pb'][1] - b['pa'][1]; L = b['lengte']
            if -20 <= ((p[0] - b['pa'][0]) * dx + (p[1] - b['pa'][1]) * dy) / L <= L + 20 and abs((p[0] - b['pa'][0]) * dy - (p[1] - b['pa'][1]) * dx) / L < b['breedte'] * .45: p[2] = 1
for i, p in punten.items():
    if p[2]:
        o = opbaan(p)
        p[2] = o[0] + 1 if o else 0   # 0 = geen baan, anders baanindex + 1
        if o: p.append(o[1])

lijnen, gezien = [], set()
for a in g.findall('.//TaxiWaySegments/arc'):
    u, v = int(a.get('begin')), int(a.get('end'))
    if u == v or (min(u, v), max(u, v)) in gezien or u not in punten or v not in punten: continue
    gezien.add((min(u, v), max(u, v)))
    naam = a.get('name') or ''
    lijnen.append([u, v, naam if re.fullmatch(r'[A-Z]{1,2}\d{0,2}', naam) and a.get('isPushBackRoute') != '1' else '', 1 if a.get('isPushBackRoute') == '1' else 0])

if icao != 'EHAM':
    # Gaten in het net dichten: stukken die los liggen krijgen een lijn naar het dichtstbijzijnde punt van het grote net
    while True:
        buur = {}
        for u, v, *_ in lijnen: buur.setdefault(u, []).append(v); buur.setdefault(v, []).append(u)
        deel, delen = {}, []
        for i in buur:
            if i in deel: continue
            l, rij = [], [i]; deel[i] = len(delen)
            while rij:
                u = rij.pop(); l.append(u)
                for v in buur[u]:
                    if v not in deel: deel[v] = len(delen); rij.append(v)
            delen.append(l)
        delen.sort(key=len, reverse=True); groot = delen[0]; keus = None
        for l in delen[1:]:
            d, u, v = min((math.dist(punten[u][:2], punten[v][:2]), u, v) for u in l for v in groot if not punten[v][2])
            if d < 160 and (keus is None or d < keus[0]): keus = (d, u, v)
        if not keus: break
        lijnen.append([keus[1], keus[2], '', 0])
    net = set(groot); gates = [q for q in gates if q['n'] in net]; lijnen = [l for l in lijnen if l[0] in net]

# Opritten: een lijn van een punt naast de baan naar een punt op de baan
opritten = []
for u, v, _, _ in lijnen:
    for p, q in ((u, v), (v, u)):
        if not punten[p][2] and punten[q][2]:
            opritten.append({'n': p, 'op': q, 'baan': punten[q][2] - 1, 's': punten[q][3]})

ids = sorted(punten); nr = {i: k for k, i in enumerate(ids)}
os_f = f'{bron}/os_{icao.lower()}.json'
sids, mix = {}, {}
if os.path.exists(os_f):
    try: o = json.load(open(os_f))
    except ValueError: o = {'spawnPatterns': []}
    for s in o.get('sids', {}).values():
        if 'suffix' in s:
            for baan, suf in s['suffix'].items(): sids.setdefault(baan, []).append(s['icao'] + ' ' + suf)
        else:
            for baan in s.get('rwy', {}): sids.setdefault(baannaam(re.sub('^' + icao, '', baan)), []).append(s['icao'])
    for s in o.get('spawnPatterns', []):
        for m, n in s['airlines']: mix[m.split('/')[0].upper()] = mix.get(m.split('/')[0].upper(), 0) + n

sids = {b: [re.sub(r'(\d[A-Z]) \d[A-Z]$', r'\1', n) for n in l if re.search(r'\d', n)] for b, l in sids.items()}
uit = {'icao': icao, 'naam': extra['naam'], 'roep': extra['roep'], 'regio': extra['regio'], 'pos': [lat0, lon0], 'hoogte': round(float(veld['elevation_ft'] or 0)),
       'banen': banen, 'punten': [punten[i] for i in ids], 'lijnen': [[nr[u], nr[v], n, p] for u, v, n, p in lijnen],
       'gates': [{**q, 'n': nr[q['n']]} for q in gates], 'opritten': [{**q, 'n': nr[q['n']], 'op': nr[q['op']]} for q in opritten],
       'sids': sids, 'verkeer': sorted(([m, n] for m, n in mix.items()), key=lambda q: -q[1])[:48], **extra['vast']}
uit['verkeer'] = [q for q in uit['verkeer'] if q[0] not in ('AZA', 'BCY', 'SXD', 'AMC', 'CWC', 'CKK')]
json.dump(uit, open(os.path.join(hier, '..', 'data', icao.lower() + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

# Maatschappijen: roepnaam, vloot en vormen van het vluchtnummer
ZWAAR = re.compile(r'^(A33|A34|A35|A38|B74|B76|B77|B78|B77L|MD11|A30|A310|IL96|DC10)')
al_f = os.path.join(hier, '..', 'data', 'maatschappijen.json')
al = json.load(open(al_f)) if os.path.exists(al_f) else {}
for f in os.listdir(f'{bron}/al'):
    try: j = json.load(open(f'{bron}/al/{f}'))
    except Exception: continue
    vloot = [[t.upper(), n] for t, n in j['fleets']['default']]
    al[j['icao'].upper()] = {'naam': j['name'], 'roep': j['callsign']['name'], 'vorm': j['callsign']['callsignFormats'], 'vloot': vloot}
al.update(json.load(open(os.path.join(hier, 'velden', 'maatschappijen-extra.json'))))
for i, d in json.load(open(os.path.join(hier, 'velden', 'werelddeel.json'))).items():
    if i in al: al[i]['deel'] = d
WEG = {'AZA', 'BCY', 'SXD', 'AMC', 'CWC', 'CKK'}  # vliegen niet meer
for i in WEG: al.pop(i, None)
for m in al.values():
    m['vloot'] = [[t, n, 'H' if ZWAAR.match(t) else 'M'] for t, n, *_ in m['vloot']]
json.dump(al, open(al_f, 'w'), separators=(',', ':'), ensure_ascii=False, sort_keys=True)
print(icao, len(banen), 'banen', len(ids), 'punten', len(lijnen), 'lijnen', len(gates), 'gates', len(opritten), 'opritten', len(al), 'maatschappijen')
