"""Maakt data/bestemmingen.json: per vliegveld en maatschappij de bestemmingen, met naam en plek.
Bron: OpenFlights (openflights.org, Open Database License) voor de routes, OurAirports (publiek domein) voor de namen.
Gebruik: python3 maak-bestemmingen.py <map met routes.dat airports.dat airlines.dat> <airports.csv>"""
import csv, json, sys, pathlib, collections
W = pathlib.Path(__file__).resolve().parent.parent / 'data'; M = pathlib.Path(sys.argv[1])
mij = json.load(open(W / 'maatschappijen.json'))
idicao = {r[0]: r[4] for r in csv.reader(open(M / 'airlines.dat', encoding='utf8')) if len(r) > 4}
apt = {r[0]: r[5] for r in csv.reader(open(M / 'airports.dat', encoding='utf8'))}
stad = {r[5]: r[2] for r in csv.reader(open(M / 'airports.dat', encoding='utf8'))}
NIEUW = {'LTBA': 'LTFM', 'EDDT': 'EDDB', 'OIIE': ''}                      # verhuisde vliegvelden
WEG = ('UU', 'UL', 'UR', 'UN', 'US', 'UW', 'UH', 'UK', 'UM', 'OS', 'OY', 'HL')  # hier vliegen deze maatschappijen niet meer
GELIJK = {'ITY': ['AZA'], 'EDV': ['DAL'], 'RPA': ['DAL', 'AAL', 'UAL'], 'SKW': ['UAL', 'DAL', 'AAL'], 'ENY': ['AAL'], 'JIA': ['AAL', 'USA'], 'PDT': ['AAL', 'USA'], 'GJS': ['UAL'], 'CLH': ['DLH'], 'KLC': ['KLM'], 'CFE': ['BAW'], 'SHT': ['BAW'], 'EWG': ['GWI', 'EWG'], 'DLA': ['DLH'], 'OCN': ['DLH', 'CFG'], 'EXS': ['EXS'], 'AAL': ['AAL', 'USA'], 'SWA': ['SWA', 'TRS'], 'LAN': ['LAN'], 'JAF': ['JAF'], 'TOM': ['TOM'], 'IBS': ['IBE', 'IBS'], 'SXS': ['SXS'], 'CND': ['CND', 'CAI'], 'LOG': ['LOG', 'BEE']}
# Wat er niet in de bron staat: de thuisbasis of de gewone bestemmingen (vracht, zakenvluchten, nieuwe maatschappijen)
VAST = {'FDX': 'KMEM KIND LFPG EDDK', 'UPS': 'KSDF EDDK KPHL', 'BOX': 'KORD KCVG VHHH EDDP', 'GEC': 'EDDF KORD VHHH', 'MPH': 'KMIA SBKP FAOR HKJK', 'NJE': 'LFPB LSGG LFMN EGGW LIML LEMD EKCH EDDM LOWW', 'EJA': 'KTEB KPBI KIAD KBED KASE KVNY KDAL', 'UBT': 'LFPB LSGG LFMN EGGW LIML EDDB LOWI', 'SVA': 'OERK OEJN', 'ETH': 'HAAB', 'QTR': 'OTHH', 'NAX': 'ENGM EKCH ESSA ENBR', 'CND': 'LTAI LGIR GCLP LTBS', 'WZZ': 'LHBP EPWA LROP EPGD LBSF', 'SXS': 'LTAI LTFJ LTBJ LTAC', 'JAF': 'LTAI GCTS HEGN LEAL', 'TFL': 'LTAI GCTS LGIR TNCC TNCB', 'TUI': 'LTAI LEPA GCFV LGIR', 'TOM': 'LEPA GCTS LTAI LGIR', 'EXS': 'LEPA GCTS LEAL LTBS', 'CFG': 'LEPA GCLP LGIR MDPC', 'OCN': 'LEPA GCLP LGIR FAOR', 'LGL': 'ELLX', 'YZR': 'ZSPD', 'VLG': 'LEBL LEMG LEZL LEBB', 'BEL': 'EBBR', 'RYR': 'LEAL LEGE LIML LEMG EPKK LIRA'}
D = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
for r in csv.reader(open(M / 'routes.dat', encoding='utf8')):
    if r[7] != '0' or r[6] == 'Y': continue
    a, van, naar = idicao.get(r[1], ''), apt.get(r[3]), apt.get(r[5])
    naar = NIEUW.get(naar, naar)
    if not naar or naar.startswith(WEG): continue
    if van and naar and len(van) == 4 and len(naar) == 4: D[van][a][naar] += 1
NAAM = {'Tselinograd': 'Astana', 'Plaisance': 'Mauritius', 'Zandery': 'Paramaribo', 'Hewandorra': 'Saint Lucia', 'Point Salines': 'Grenada', 'Kerkyra/corfu': 'Corfu', 'Thira': 'Santorini', 'Diass': 'Dakar', 'Villafranca': 'Verona', 'Amilcar Cabral': 'Sal', 'Madras': 'Chennai', 'Luxemburg': 'Luxembourg', 'Milano': 'Milan', 'Torino': 'Turin', 'Sevilla': 'Seville', 'Rhodos': 'Rhodes', 'Gothenborg': 'Gothenburg', 'Newquai': 'Newquay', 'Tallinn-ulemiste International': 'Tallinn', 'Tel-aviv': 'Tel Aviv', 'Port-au-prince': 'Port-au-Prince', 'Port-of-spain': 'Port of Spain', 'Raleigh-durham': 'Raleigh-Durham', 'Mahe': 'Mahé', 'Male': 'Malé', 'Rio De Janeiro': 'Rio de Janeiro', 'Connaught': 'Knock', 'Mulhouse': 'Basel Mulhouse', 'Rio Negro': 'Medellín', 'San Jose Del Cabo': 'Los Cabos', 'El Aroui': 'Nador', 'Rygge': 'Oslo Rygge', 'Scarborough': 'Tobago', 'Tanger': 'Tangier', 'Malaga': 'Málaga', 'Beziers': 'Béziers', 'Bogota': 'Bogotá', 'Cancun': 'Cancún', 'Sao Paulo': 'São Paulo', 'Isle Of Man': 'Isle of Man', 'Sharm El Sheikh': 'Sharm el-Sheikh', 'Bangalore': 'Bengaluru',
    'Alma-ata': 'Almaty', 'Duesseldorf': 'Düsseldorf', 'Algier': 'Algiers', 'Gerona': 'Girona', 'Muenster/Osnabrueck': 'Münster Osnabrück', 'Muenster': 'Münster', 'Nuernberg': 'Nuremberg', 'Zuerich': 'Zurich', 'LTFM': 'Istanbul', 'EDDB': 'Berlin', 'EDDG': 'Münster Osnabrück', 'EHBK': 'Maastricht'}
uit, plek, mis = {}, set(), []
for f in sorted(W.glob('????.json')):
    v = json.load(open(f)); i = v['icao']; plek.add(i); uit[i] = {}
    for q in v['verkeer']:
        n = q[0]; l = collections.Counter()
        for k in GELIJK.get(n, [n]) + ([n] if n not in GELIJK else []): l += D[i][k]
        l = [x for x, _ in l.most_common(200)] or [x for x in VAST.get(n, '').split() if x != i]
        if not l:  # niet vanaf hier: de drukste velden van deze maatschappij
            druk = collections.Counter({a: sum(D[a][k].values()) for a in D for k in GELIJK.get(n, [n]) if D[a][k]}); l = [NIEUW.get(x, x) for x, _ in druk.most_common(1) if x != i]; mis.append((i, n, l))
        if (i, n) == ('EBBR', 'BEL'): l = 'LEMD LEBL LPPT LIRF LIMC EDDM EDDB LOWW EKCH ESSA ENGM EGCC EGBB LFLL LFMN LSGG EPWA LKPR LHBP LGAV GOBD FZAA HRYR HUEN KJFK KIAD'.split()
        if n in ('FDX', 'UPS', 'BOX', 'GEC', 'MPH', 'NJE', 'EJA', 'UBT'): l = [x for x in VAST[n].split() if x != i]
        uit[i][n] = l; plek.update(l)
info = {}
for r in csv.DictReader(open(sys.argv[2], encoding='utf8')):
    k = r['ident']
    if k in plek or r.get('gps_code') in plek and r['gps_code'] not in info:
        k = k if k in plek else r['gps_code']; info[k] = [NAAM.get(k) or NAAM.get(stad.get(k)) or stad.get(k) or r['municipality'] or r['name'], r['iata_code'], round(float(r['latitude_deg']), 2), round(float(r['longitude_deg']), 2)]
for i in uit:
    for n in uit[i]: uit[i][n] = [x for x in uit[i][n] if x in info]
json.dump({'bron': 'OpenFlights (ODbL), OurAirports', 'plaatsen': info, 'routes': uit}, open(W / 'bestemmingen.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('velden', len(info), 'zonder plek', plek - set(info)); print('teruggevallen op thuisbasis:', mis); print('leeg:', [(i, n) for i in uit for n in uit[i] if not uit[i][n]])
