/* Het vliegplan van een vlucht: herkomst, bestemming, squawk, hoogte, afstand en toestel. Alles volgt uit de roepnaam,
 * dus het hoeft niet bewaard te worden en is bij samen spelen voor allebei gelijk. Kent geen scherm. */
import { roep, spreek } from './tekst.js';

const TYPE = { A20N: 'Airbus A320neo', A21N: 'Airbus A321neo', A306: 'Airbus A300-600', A310: 'Airbus A310', A318: 'Airbus A318', A319: 'Airbus A319', A320: 'Airbus A320', A321: 'Airbus A321', A332: 'Airbus A330-200', A333: 'Airbus A330-300', A339: 'Airbus A330-900neo', A343: 'Airbus A340-300', A346: 'Airbus A340-600', A359: 'Airbus A350-900', A35K: 'Airbus A350-1000', A388: 'Airbus A380-800',
  AT43: 'ATR 42-300', AT45: 'ATR 42-500', AT72: 'ATR 72', AT75: 'ATR 72-500', AT76: 'ATR 72-600', B38M: 'Boeing 737 MAX 8', B39M: 'Boeing 737 MAX 9', B712: 'Boeing 717', B733: 'Boeing 737-300', B734: 'Boeing 737-400', B737: 'Boeing 737-700', B738: 'Boeing 737-800', B739: 'Boeing 737-900', B744: 'Boeing 747-400', B748: 'Boeing 747-8', B752: 'Boeing 757-200', B753: 'Boeing 757-300', B763: 'Boeing 767-300', B764: 'Boeing 767-400', B772: 'Boeing 777-200', B773: 'Boeing 777-300', B77L: 'Boeing 777-200LR/F', B77W: 'Boeing 777-300ER', B788: 'Boeing 787-8', B789: 'Boeing 787-9', B78X: 'Boeing 787-10',
  BCS1: 'Airbus A220-100', BCS3: 'Airbus A220-300', C208: 'Cessna 208 Caravan', C56X: 'Cessna Citation Excel', C68A: 'Cessna Citation Latitude', CL35: 'Bombardier Challenger 350', CRJ7: 'Bombardier CRJ700', CRJ9: 'Bombardier CRJ900', CRJX: 'Bombardier CRJ1000', DC10: 'McDonnell Douglas DC-10', DH8D: 'De Havilland Dash 8-400', E145: 'Embraer ERJ-145', E170: 'Embraer E170', E190: 'Embraer E190', E195: 'Embraer E195', E295: 'Embraer E195-E2', E50P: 'Embraer Phenom 100', E75L: 'Embraer E175', GL5T: 'Bombardier Global 5000', MD11: 'McDonnell Douglas MD-11', MD88: 'McDonnell Douglas MD-88', MD90: 'McDonnell Douglas MD-90', RJ70: 'Avro RJ70' };
export const typeNaam = t => TYPE[t] ?? t;

/** Steeds dezelfde reeks toevalsgetallen bij dezelfde tekst. */
function reeksVan(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

/** Afstand in kilometers en de koers bij vertrek, over de grote cirkel. */
export function afstand([a1, o1], [a2, o2]) {
  const r = Math.PI / 180, dO = (o2 - o1) * r, A = a1 * r, B = a2 * r, c = Math.sin(A) * Math.sin(B) + Math.cos(A) * Math.cos(B) * Math.cos(dO);
  return { km: 6371 * Math.acos(Math.min(1, Math.max(-1, c))), koers: (Math.atan2(Math.sin(dO) * Math.cos(B), Math.cos(A) * Math.sin(B) - Math.sin(A) * Math.cos(B) * Math.cos(dO)) / r + 360) % 360 };
}

/* Per soort toestel: snelheid in knopen, hoogste vluchtniveau, en tot en vanaf hoeveel kilometer het gewoonlijk vliegt */
const soort = v => /^(AT|DH8)/.test(v.type) ? { kt: v.type === 'DH8D' ? 350 : 270, fl: 250, tot: 1500, vanaf: 0 } : v.type === 'C208' ? { kt: 175, fl: 100, tot: 600, vanaf: 0 } : /^(CRJ|E1|E2|E7|RJ|BCS)/.test(v.type) ? { kt: 440, fl: 370, tot: 3000, vanaf: 0 }
  : /^(C5|C6|CL|E5|GL)/.test(v.type) ? { kt: 430, fl: 410, tot: 4000, vanaf: 0 } : v.zog === 'H' ? { kt: 480, fl: 400, tot: 16000, vanaf: 2800 } : { kt: 450, fl: 380, tot: /^(A21N|B75|B3)/.test(v.type) ? 6000 : 4600, vanaf: 0 };

/** Vluchtniveau volgens de halve cirkel: oneven naar het oosten, even naar het westen. */
function niveau(km, koers, top) {
  const wil = Math.min(top, km < 300 ? 180 : km < 600 ? 260 : km < 1100 ? 340 : 380), oost = koers < 180; let n = Math.floor(wil / 10); if (n % 2 !== (oost ? 1 : 0)) n--; return n * 10;
}

/** bron: data/bestemmingen.json. Geeft { van, naar, km, nm, min, fl, kt, squawk, regels, type, roep, maat } ; van en naar zijn { icao, iata, naam } of null. */
export function vluchtplan(v, veld, maatschappijen, bron) {
  const kans = reeksVan(v.id + v.type), hier = { icao: veld.icao, iata: bron.plaatsen[veld.icao]?.[1] ?? '', naam: bron.plaatsen[veld.icao]?.[0] ?? veld.naam }, s = soort(v);
  const lijst = (bron.routes[veld.icao]?.[v.maat] ?? []).map(i => ({ icao: i, iata: bron.plaatsen[i][1], naam: bron.plaatsen[i][0], ...afstand(veld.pos, bron.plaatsen[i].slice(2)) })).filter(q => q.km > 60);
  const past = lijst.filter(q => q.km <= s.tot && q.km >= s.vanaf), k = past.length ? past : [...lijst].sort((a, b) => s.vanaf ? b.km - a.km : a.km - b.km).slice(0, 1), ander = k.length ? k[Math.floor(kans() * k.length)] : null;
  // 0000 tot 7777, zonder de codes met een eigen betekenis
  let squawk; do squawk = String(1 + Math.floor(kans() * 7)) + Array.from({ length: 3 }, () => Math.floor(kans() * 8)).join(''); while (/^(1000|1200|2000|7000|7[567]..)$/.test(squawk));
  const terug = ander && v.soort === 'A' ? afstand(bron.plaatsen[ander.icao].slice(2), veld.pos).koers : ander?.koers;
  return { van: v.soort === 'A' ? ander : hier, naar: v.soort === 'A' ? hier : ander, km: ander?.km ?? null, nm: ander ? Math.round(ander.km / 1.852) : null, min: ander ? Math.round((ander.km / 1.852 / s.kt * 60 + 22) / 5) * 5 : null, fl: ander ? niveau(ander.km, terug, s.fl) : null, kt: s.kt, squawk, regels: 'IFR', type: typeNaam(v.type), roep: spreek(roep(v)), maat: maatschappijen[v.maat]?.naam ?? v.maat };
}
