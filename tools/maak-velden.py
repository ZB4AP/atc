#!/usr/bin/env python3
"""Schrijft tools/velden/<icao>.json en tools/velden/maatschappijen-extra.json: de gegevens die niet in de bronbestanden staan.
Gebruik: python3 tools/maak-velden.py   (daarna tools/bouw-veld.py per veld)"""
import json, os
hier = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'velden')

# ICAO | naam | roepnaam | werelddeel | vloot (type:gewicht)
MIJ = '''
KLM|KLM|KLM|EU|B737:5 B738:14 B739:3 A21N:5 A332:2 A333:2 B772:5 B77W:6 B789:5 B78X:5
TRA|Transavia|Transavia|EU|B738:12 A20N:3 A21N:8 B737:1
BAW|British Airways|Speedbird|EU|A319:5 A320:12 A20N:5 A21N:4 A321:3 B772:7 B77W:3 B789:4 B788:2 A35K:4 A388:2
CLH|Lufthansa CityLine|Hansaline|EU|A319:4 CRJ9:3 E190:2
OCN|Discover Airlines|Ocean|EU|A320:5 A333:4
CFG|Condor|Condor|EU|A320:4 A321:5 A339:4
SWR|Swiss|Swiss|EU|BCS3:6 A320:4 A321:3 A20N:2
AUA|Austrian Airlines|Austrian|EU|A320:6 E195:4 A321:2
BEL|Brussels Airlines|Beeline|EU|A319:4 A320:5 A333:4 A20N:2
LOT|LOT Polish Airlines|LOT|EU|E190:3 E195:4 B738:3 B38M:3
FIN|Finnair|Finnair|EU|A319:2 A320:3 A321:5 E190:4
IBE|Iberia|Iberia|EU|A320:4 A20N:3 A321:2 A359:2 A332:2
IBS|Iberia Express|Iberexpress|EU|A320:4 A21N:3
ITY|ITA Airways|Itarrow|EU|A320:4 BCS3:3 A20N:3
EJU|easyJet Europe|Alpine|EU|A319:2 A320:6 A20N:3
WZZ|Wizz Air|Wizzair|EU|A320:2 A321:4 A21N:7
TUI|TUI fly Deutschland|Tuijet|EU|B738:5 B38M:4
TOM|TUI Airways|Tomjet|EU|B738:5 B38M:4 B788:2 B789:1
JAF|TUI fly Belgium|Beauty|EU|B738:5 B38M:4 E190:2
LOG|Loganair|Logan|EU|AT76:5 E145:3
CFE|BA CityFlyer|Flyer|EU|E190:1
SHT|British Airways Shuttle|Shuttle|EU|A319:3 A320:6 A321:2
VIR|Virgin Atlantic|Virgin|EU|A333:3 A339:3 A35K:4 B789:5
SXS|SunExpress|Sunexpress|EU|B738:6 B38M:4
AEE|Aegean Airlines|Aegean|EU|A320:4 A20N:3 A21N:3
ROT|TAROM|Tarom|EU|B738:4 AT76:1
BOX|AeroLogic|German Cargo|EU|B77L:1
GEC|Lufthansa Cargo|Lufthansa Cargo|EU|B77L:1
UPS|UPS Airlines|UPS|NA|B763:5 B748:2 MD11:1
ICE|Icelandair|Iceair|EU|B38M:4 B39M:2 B752:3
DLA|Air Dolomiti|Dolomiti|EU|E195:3 E190:3
JBU|JetBlue|JetBlue|NA|A320:5 A321:6 A21N:3 BCS3:4
EDV|Endeavor Air|Endeavor|NA|CRJ9:1
RPA|Republic Airways|Brickyard|NA|E75L:1
ENY|Envoy Air|Envoy|NA|E75L:1
JIA|PSA Airlines|Blue Streak|NA|CRJ9:3 CRJ7:2
PDT|Piedmont Airlines|Piedmont|NA|E145:1
GJS|GoJet Airlines|Lindbergh|NA|CRJ7:1
SKW|SkyWest Airlines|Skywest|NA|E75L:5 CRJ9:1 CRJ7:2
ASA|Alaska Airlines|Alaska|NA|B738:3 B739:5 B39M:5
SWA|Southwest Airlines|Southwest|NA|B737:5 B738:4 B38M:5
FFT|Frontier Airlines|Frontier Flight|NA|A20N:4 A21N:3 A321:2
AAY|Allegiant Air|Allegiant|NA|A319:2 A320:4
HAL|Hawaiian Airlines|Hawaiian|NA|A332:1
WJA|WestJet|Westjet|NA|B738:3 B38M:4
CMP|Copa Airlines|Copa|SA|B39M:1
AVA|Avianca|Avianca|SA|A20N:3 B788:1
BWA|Caribbean Airlines|Caribbean Airlines|SA|B38M:1
LAN|LATAM|Lan Chile|SA|B789:2 B763:1
JAL|Japan Airlines|Japanair|AS|B77W:1 A35K:3 B789:4
ANA|All Nippon Airways|All Nippon|AS|B77W:4 B789:3
AAR|Asiana Airlines|Asiana|AS|A359:3 B77L:1
CCA|Air China|Air China|AS|B77W:3 A359:2 B789:2
CES|China Eastern|China Eastern|AS|B77W:3 A359:2
AIC|Air India|Airindia|AS|B77W:3 A359:2 B788:3
QFA|Qantas|Qantas|AS|B789:2 A388:1
MSR|EgyptAir|Egyptair|AF|B77W:2 B789:3 A333:1
SVA|Saudia|Saudia|ME|B77W:3 B789:3 B78X:2
ETH|Ethiopian Airlines|Ethiopian|AF|A359:4 B788:3
RAM|Royal Air Maroc|Royalair Maroc|EU|B738:5 B38M:1 B788:1
MEA|Middle East Airlines|Cedar Jet|EU|A21N:3 A332:1
TAR|Tunisair|Tunair|EU|A320:1
UBT|Air Hamburg|Air Hamburg|EU|E50P:3 C56X:2
NJE|NetJets Europe|Fraction|EU|C56X:3 CL35:2 GL5T:1
EJA|NetJets|Execjet|NA|C56X:4 CL35:3 C68A:3
'''
DEEL = {'EU': 'ASL AFR CND CTN DLH EIN EWG EXS EZY KLC LZB NAX PGT RJA RYR SAS TAP TFL THY VLG ELY MPH', 'NA': 'AAL ACA DAL UAL FDX AMX', 'AS': 'CAL CKK CPA CSN EVA KAL MAS SIA YZR', 'ME': 'ETD QTR UAE'}

def mij():
    uit = {}
    for r in MIJ.strip().splitlines():
        i, naam, roep, deel, vloot = r.split('|')
        uit[i] = {'naam': naam, 'roep': roep, 'deel': deel, 'vorm': ['###', '####'] if deel == 'NA' else ['###', '##@', '#@', '####'] if deel == 'EU' else ['###'], 'vloot': [[t, int(n)] for t, n in (q.split(':') for q in vloot.split())]}
    return uit

# Verkeer per veld: maatschappij:gewicht, met / eventueel de toestellen die er alleen komen
V = {}
V['eddf'] = ('Frankfurt', 'Frankfurt', 'eu', 'EU', {'twr': '119.905', 'gnd': '121.805', 'dep': '127.275', 'app': '118.450', 'atis': '118.030'}, None,
  'DLH:220 CLH:40 DLA:18 OCN:22 CFG:40 RYR:4 SWR:8 AUA:8 BEL:5 LOT:5 FIN:4 SAS:5 BAW:9 KLM:5 AFR:6 IBE:5 TAP:5 ITY:5 AEE:5 THY:8 PGT:3 SXS:5 TUI:6 ROT:3 CTN:4 LZB:2 EIN:3 ICE:2 UAL:12 DAL:4 AAL:2 ACA:5 UAE:4 QTR:4 ETD:3 SIA:3 CPA:2 KAL:2 AAR:2 ANA:3 JAL:2 CCA:4 CES:2 AIC:3 ETH:2 MSR:2 SVA:1 RAM:2 MEA:2 BOX:8 GEC:10 FDX:3 UPS:2',
  [('25R', '25C+18'), ('07L', '07C+18'), ('25R', '25C'), ('07L', '07C')], ['18'], ['25R', '07L'])
V['egll'] = ('London Heathrow', 'Heathrow', 'eu', 'EU', {'twr': '118.500', 'gnd': '121.900', 'dep': '134.975', 'app': '119.725', 'atis': '128.075'}, None,
  'BAW:300 SHT:60 VIR:36 AAL:26 UAL:20 DAL:12 ACA:10 JBU:4 EIN:22 DLH:18 SWR:12 AUA:7 BEL:5 KLM:10 AFR:9 SAS:14 FIN:9 IBE:8 IBS:6 TAP:7 ITY:6 AEE:5 LOT:4 THY:9 VLG:3 EWG:6 ICE:4 LZB:2 CTN:2 RAM:2 MEA:2 UAE:7 QTR:8 ETD:5 SVA:4 SIA:5 CPA:5 QFA:3 MAS:3 EVA:2 KAL:2 AAR:1 ANA:2 JAL:3 CCA:4 CSN:3 CES:3 AIC:7 ETH:2 MSR:2 ELY:3 RJA:2 AVA:1 LAN:1 AMX:1',
  [('27R', '27L'), ('27L', '27R'), ('09L', '09R'), ('09R', '09L')], [], [])
V['kjfk'] = ('New York Kennedy', 'Kennedy', 'us', 'NA', {'twr': '119.100', 'gnd': '121.900', 'dep': '135.900', 'app': '132.400', 'atis': '115.100'}, None,
  'JBU:170 DAL:150 AAL:75 EDV:60 RPA:45 ENY:12 ASA:14 HAL:2 BAW:14 VIR:10 AFR:10 KLM:4 DLH:6 SWR:4 AUA:2 IBE:5 EIN:5 FIN:3 SAS:2 LOT:3 TAP:4 ITY:4 THY:5 ICE:3 ELY:6 UAE:4 QTR:5 ETD:3 SVA:2 RJA:2 MSR:2 ETH:2 RAM:3 SIA:3 CPA:5 KAL:4 AAR:3 ANA:3 JAL:4 CCA:3 CES:2 CSN:2 CAL:2 EVA:2 AIC:4 AVA:7 LAN:5 CMP:5 BWA:4 AMX:6 ACA:1 WJA:2 FDX:4 UPS:3',
  [('31R', '31L'), ('22L', '22R'), ('4R', '4L'), ('13L', '13R'), ('22L+22R', '31L'), ('4R+4L', '13R')], [], [])
V['ebbr'] = ('Brussels Zaventem', 'Brussels', 'eu', 'EU', {'twr': '120.780', 'gnd': '118.055', 'dep': '126.630', 'app': '118.255', 'atis': '132.475'}, None,
  'BEL:120 JAF:45 RYR:22 VLG:10 TRA:6 DLH:12 SWR:8 AUA:6 LOT:5 SAS:7 KLC:3 BAW:7 IBE:7 TAP:7 ITY:5 AEE:5 THY:7 PGT:5 SXS:3 FIN:4 EIN:4 LZB:2 CTN:2 ROT:2 WZZ:2 RAM:5 TAR:3 UAL:4 DAL:2 ACA:2 QTR:3 UAE:3 ETD:2 SIA:1 ETH:3 MSR:2 ANA:1 FDX:2 ELY:2 NJE:4',
  [('25L+25R', '25R'), ('01', '07R'), ('07L+07R', '07R'), ('19', '25R+19'), ('25L', '25R'), ('07L', '07R')], [], [])
V['eddl'] = ('Düsseldorf', 'Dusseldorf', 'eu', 'EU', {'twr': '118.305', 'gnd': '121.905', 'dep': '128.550', 'app': '128.650', 'atis': '123.780'}, None,
  'EWG:170 CFG:28 DLH:22 CLH:10 SXS:24 TUI:18 PGT:14 THY:12 SWR:10 AUA:10 KLC:9 BAW:6 AFR:8 LOT:5 FIN:4 SAS:6 IBE:5 AEE:7 EIN:4 LZB:2 CTN:3 ROT:2 WZZ:2 VLG:2 ITY:3 CND:4 UAE:3 NJE:4',
  [('23R', '23L'), ('05L', '05R')], [], [])
V['egcc'] = ('Manchester', 'Manchester', 'eu', 'EU', {'twr': '118.625', 'gnd': '121.850', 'dep': '135.000', 'app': '135.000', 'atis': '128.175'}, None,
  'EZY:85 RYR:80 EXS:60 TOM:45 SHT:12 LOG:14 EIN:12 KLM:6 DLH:9 SWR:5 AFR:6 BEL:5 SAS:8 FIN:4 EWG:3 VLG:3 PGT:3 SXS:3 THY:5 AEE:2 IBE:1 TAP:3 ICE:3 LOT:1 VIR:7 QTR:5 UAE:5 ETD:3 SIA:2 CPA:2 ETH:1 SVA:2 MSR:1',
  [('23R', '23L'), ('05L', '05R')], [], [])
V['ksan'] = ('San Diego', 'Lindbergh', 'us', 'NA', {'twr': '118.300', 'gnd': '123.900', 'dep': '119.600', 'app': '124.350', 'atis': '134.800'}, None,
  'SWA:150 UAL:45 DAL:45 AAL:38 ASA:55 SKW:30 JBU:8 FFT:12 AAY:4 HAL:3 WJA:3 ACA:3 BAW:2 JAL:2 DLH:1 FDX:3 UPS:2', [('27', '27'), ('9', '9')], [], [])
V['ehbk'] = ('Maastricht Aachen', 'Beek', 'eu', 'EU', {'twr': '119.480', 'gnd': '121.830', 'dep': '120.205', 'app': '120.205', 'atis': '124.580'}, None,
  'RYR:30 TRA:14 CND:8 WZZ:6 THY:2/A21N QTR:5/B77L ETH:2/B77L SVA:3/B77L UBT:5 NJE:5', [('21', '21'), ('03', '03')], [], [])
V['eddg'] = ('Münster Osnabrück', 'Munster', 'eu', 'EU', {'twr': '129.805', 'gnd': '121.880', 'dep': '129.875', 'app': '129.875', 'atis': '127.180'}, None,
  'DLH:26/A319,A320 CLH:16 EWG:10 SXS:10 TUI:6 RYR:8 PGT:4 UBT:8 NJE:6', [('25', '25'), ('07', '07')], [], [])
V['eglc'] = ('London City', 'City', 'eu', 'EU', {'twr': '118.075', 'gnd': '121.825', 'dep': '132.700', 'app': '132.700', 'atis': '136.350'}, None,
  'CFE:110 SWR:18/BCS1,E190 KLC:16/E190 DLH:12/E190 LOT:7/E190 LOG:8/AT76 ITY:5/BCS1 LGL:6/DH8D NJE:4/C56X', [('27', '27'), ('09', '09')], [], [])
V['kbtv'] = ('Burlington', 'Burlington', 'us', 'NA', {'twr': '118.300', 'gnd': '121.900', 'dep': '121.100', 'app': '121.100', 'atis': '123.800'}, None,
  'JIA:22 PDT:6 EDV:16 DAL:8/A319,BCS1 UAL:8/A319,B737 GJS:10 RPA:14 SKW:10 FFT:4 EJA:10 FDX:3/B752', [('33', '33'), ('15', '15')], [], [])

m = mij(); m['LGL'] = {'naam': 'Luxair', 'roep': 'Luxair', 'deel': 'EU', 'vorm': ['###', '##@'], 'vloot': [['DH8D', 5], ['B738', 4]]}
m['KLC'] = {'naam': 'KLM Cityhopper', 'roep': 'City', 'deel': 'EU', 'vorm': ['##@', '###'], 'vloot': [['E75L', 17], ['E190', 26], ['E295', 20]]}
json.dump(m, open(os.path.join(hier, 'maatschappijen-extra.json'), 'w'), ensure_ascii=False, indent=1)
json.dump({i: d for d, l in DEEL.items() for i in l.split()}, open(os.path.join(hier, 'werelddeel.json'), 'w'))
for f, (naam, roep, regio, deel, freq, _, verkeer, combi, astart, aland) in V.items():
    lijst = []
    for q in verkeer.split():
        a, rest = q.split(':'); n, _, t = rest.partition('/'); lijst.append([a, int(n)] + ([t.split(',')] if t else []))
    json.dump({'naam': naam, 'roep': roep, 'regio': regio, 'vast': {'deel': deel, 'freq': freq, 'overgang': 18000 if regio == 'us' else 6000, 'verkeer': lijst, 'alleenStart': astart, 'alleenLanding': aland, 'combinaties': [{'landing': l.split('+'), 'start': s.split('+')} for l, s in combi]}}, open(os.path.join(hier, f + '.json'), 'w'), ensure_ascii=False, indent=1)
