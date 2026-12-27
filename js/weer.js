/* METAR lezen en maken, wind op een baan, baancombinatie kiezen. Kent geen scherm en draait ook in Node. */

/** Leest een METAR. Onbekende delen worden overgeslagen. */
export function leesMetar(ruw) {
  const m = { ruw: ruw.trim(), wind: { richting: 0, kt: 0 }, zicht: 9999, wolken: [], qnh: 1013, cavok: false };
  for (const d of m.ruw.split(/\s+/)) {
    let q;
    if ((q = /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)$/.exec(d))) {
      const f = q[4] === 'MPS' ? 1.944 : 1;
      m.wind = { richting: q[1] === 'VRB' ? 0 : +q[1], kt: Math.round(q[2] * f), vrb: q[1] === 'VRB' };
      if (q[3]) m.wind.vlaag = Math.round(q[3] * f);
    } else if (d === 'CAVOK') { m.cavok = true; m.zicht = 9999; }
    else if (/^\d{4}$/.test(d) && !m.zichtGelezen) { m.zicht = +d; m.zichtGelezen = true; }
    else if ((q = /^(\d{1,2})SM$/.exec(d))) { m.zicht = Math.min(9999, Math.round(q[1] * 1609)); m.zichtGelezen = true; }
    else if ((q = /^(FEW|SCT|BKN|OVC|VV)(\d{3})/.exec(d))) m.wolken.push({ soort: q[1], voet: q[2] * 100 });
    else if ((q = /^(M?\d{2})\/(M?\d{2})$/.exec(d))) { m.temp = +q[1].replace('M', '-'); m.dauw = +q[2].replace('M', '-'); }
    else if ((q = /^Q(\d{4})$/.exec(d))) m.qnh = +q[1];
    else if ((q = /^A(\d{4})$/.exec(d))) { m.altimeter = q[1] / 100; m.qnh = Math.round(q[1] / 100 * 33.8639); }
    else if (/^(\+|-|VC)?(DZ|RA|SN|SG|GR|GS|FG|BR|HZ|TS|SH)+$/.test(d) || /^(\+|-)?(SH|TS)(RA|SN|GR)$/.test(d)) (m.verschijnsel ??= []).push(d);
  }
  delete m.zichtGelezen;
  return m;
}

/** Tegenwind (negatief is rugwind) en zijwind in knopen op een baan met deze koers. */
export function windOpBaan(wind, koers) {
  if (!wind || wind.vrb) return { tegen: 0, dwars: wind?.kt ?? 0 };
  const h = (wind.richting - koers) * Math.PI / 180;
  return { tegen: Math.round(wind.kt * Math.cos(h)), dwars: Math.abs(Math.round(wind.kt * Math.sin(h))) };
}

export const MAX_RUGWIND = 7, MAX_ZIJWIND = 20;

/**
 * De eerste combinatie uit de voorkeurslijst van het veld waarop elke baan binnen de windgrenzen blijft.
 * koersVan(baannaam) geeft de koers. Past er geen, dan de combinatie met de minste overschrijding.
 */
export function kiesCombinatie(combinaties, wind, koersVan) {
  let best = 0, minst = Infinity;
  for (const [i, c] of combinaties.entries()) {
    let over = 0;
    for (const b of [...c.landing, ...c.start]) { const w = windOpBaan(wind, koersVan(b)); over += Math.max(0, -w.tegen - MAX_RUGWIND) + Math.max(0, w.dwars - MAX_ZIJWIND); }
    if (!over) return { ...c, nr: i };
    if (over < minst) { minst = over; best = i; }
  }
  return { ...combinaties[best], nr: best };
}

/**
 * Hoeveel banen er open zijn, zoals LVNL het beschrijft: 's nachts (23 tot 6 uur) één voor landen en één voor starten,
 * buiten de piek samen twee, in een piek drie: twee voor wat het drukst is.
 */
export function openBanen(c, perUurA, perUurV, uur) {
  const piek = Math.max(perUurA, perUurV) >= 14 && uur >= 6 && uur < 23, landt = perUurA >= perUurV;
  return { ...c, landing: c.landing.slice(0, piek && landt ? 2 : 1), start: c.start.slice(0, piek && (!landt || c.landing.length < 2) ? 2 : 1) };
}

/** Verzint een METAR als er geen actuele is. kans() geeft een getal van 0 tot 1. */
export function maakMetar(icao, datum, kans = Math.random) {
  const p = n => String(n).padStart(2, '0'), richting = Math.round((180 + kans() * 150) / 10) * 10 % 360 || 360, kt = Math.round(4 + kans() * 14);
  const wolk = ['FEW035', 'SCT028', 'BKN022', 'BKN012 OVC030', 'FEW045 SCT250'][Math.floor(kans() * 5)], t = Math.round(4 + kans() * 14);
  return `${icao} ${p(datum.getUTCDate())}${p(datum.getUTCHours())}${datum.getUTCMinutes() < 30 ? '25' : '55'}Z ${String(richting).padStart(3, '0')}${p(kt)}KT 9999 ${wolk} ${p(t)}/${p(Math.max(0, t - 3))} Q${1002 + Math.round(kans() * 24)} NOSIG`;
}

/** ATIS-letter: elk half uur de volgende. */
export const atisLetter = datum => String.fromCharCode(65 + (datum.getUTCHours() * 2 + (datum.getUTCMinutes() >= 30 ? 1 : 0)) % 26);
