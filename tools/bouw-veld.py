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
for r in csv.DictReader(open(f'{bron}/runways.csv', encoding='utf-8')):
    if r['airport_ident'] != icao or r['closed'] == '1': continue
    a = xy(float(r['le_latitude_deg']), float(r['le_longitude_deg'])); b = xy(float(r['he_latitude_deg']), float(r['he_longitude_deg']))
    koers = round(math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])) % 360, 1)
    banen.append({'a': r['le_ident'].lstrip('0').zfill(2) if r['le_ident'][0].isdigit() else r['le_ident'], 'b': r['he_ident'], 'pa': a, 'pb': b, 'koers': koers,
                  'lengte': round(math.hypot(b[0] - a[0], b[1] - a[1])), 'breedte': round(float(r['width_ft']) * .3048)})

g = ET.parse(f'{bron}/gn_{icao}.xml').getroot()
punten, gates = {}, []
for p in g.findall('.//Parking'):
    i = int(p.get('index')); x, y = xy(graad(p.get('lat')), graad(p.get('lon'))); punten[i] = [x, y, 0]
    naam = (p.get('name') or '') + (p.get('number') or '')
    if p.get('type') in ('gate', 'cargo') and re.fullmatch(r'[A-Z]\d{1,2}', naam):
        gates.append({'n': i, 'naam': naam, 'koers': round(float(p.get('heading') or 0)), 'r': round(float(p.get('radius') or 20)), 'wie': [c for c in (p.get('airlineCodes') or '').split(',') if c], 'vracht': p.get('type') == 'cargo'})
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
    lijnen.append([u, v, '' if naam == 'Route' else naam, 1 if a.get('isPushBackRoute') == '1' else 0])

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
    o = json.load(open(os_f))
    for s in o.get('sids', {}).values():
        if 'suffix' in s:
            for baan, suf in s['suffix'].items(): sids.setdefault(baan, []).append(s['icao'] + ' ' + suf)
        else:
            for baan in s.get('rwy', {}): sids.setdefault(re.sub('^' + icao, '', baan), []).append(s['icao'])
    for s in o['spawnPatterns']:
        for m, n in s['airlines']: mix[m.split('/')[0].upper()] = mix.get(m.split('/')[0].upper(), 0) + n

uit = {'icao': icao, 'naam': extra['naam'], 'roep': extra['roep'], 'regio': extra['regio'], 'pos': [lat0, lon0], 'hoogte': round(float(veld['elevation_ft'] or 0)),
       'banen': banen, 'punten': [punten[i] for i in ids], 'lijnen': [[nr[u], nr[v], n, p] for u, v, n, p in lijnen],
       'gates': [{**q, 'n': nr[q['n']]} for q in gates], 'opritten': [{**q, 'n': nr[q['n']], 'op': nr[q['op']]} for q in opritten],
       'sids': sids, 'verkeer': sorted(([m, n] for m, n in mix.items()), key=lambda q: -q[1])[:48], **extra['vast']}
json.dump(uit, open(os.path.join(hier, '..', 'data', icao.lower() + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

# Maatschappijen: roepnaam, vloot en vormen van het vluchtnummer
ZWAAR = re.compile(r'^(A33|A34|A35|A38|B74|B76|B77|B78|MD11|A30|A31|IL96|DC10|B75[23]F?)')
al_f = os.path.join(hier, '..', 'data', 'maatschappijen.json')
al = json.load(open(al_f)) if os.path.exists(al_f) else {}
al.update(json.load(open(os.path.join(hier, 'velden', 'maatschappijen-extra.json'))))
for f in os.listdir(f'{bron}/al'):
    try: j = json.load(open(f'{bron}/al/{f}'))
    except Exception: continue
    vloot = [[t.upper(), n] for t, n in j['fleets']['default']]
    al[j['icao'].upper()] = {'naam': j['name'], 'roep': j['callsign']['name'], 'vorm': j['callsign']['callsignFormats'], 'vloot': vloot}
for m in al.values():
    m['vloot'] = [[t, n, 'H' if ZWAAR.match(t) else 'M'] for t, n, *_ in m['vloot']]
json.dump(al, open(al_f, 'w'), separators=(',', ':'), ensure_ascii=False, sort_keys=True)
print(icao, len(banen), 'banen', len(ids), 'punten', len(lijnen), 'lijnen', len(gates), 'gates', len(opritten), 'opritten', len(al), 'maatschappijen')
