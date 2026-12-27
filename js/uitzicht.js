/* Het uitzicht: 3D-beeld uit de toren, vaste camera's bij de banen en meekijken met een vliegtuig.
 * De wereld is in meters: x is oost, y is omhoog, z is zuid (dus -y van het veld). */
import * as T from './lib/three.js';
import { NM } from './veld.js';

const KLEUR = { gras: 0x5d7045, taxi: 0x7d8286, platform: 0x969a9b, baan: 0x3d4043, wit: 0xf2f3f0, geel: 0xd9b23c, gevel: 0xc3c8cb, dak: 0x7f878d, glas: 0x5b7484 };
const LABEL = { V: '#7cc0ff', A: '#f4cf6b' };
const VOET = .3048;

/** Hoogte van de zon in graden, genoeg voor dag, schemer en nacht. */
export function zon(datum, lat, lon) {
  const dag = (Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth(), datum.getUTCDate()) - Date.UTC(datum.getUTCFullYear(), 0, 0)) / 864e5, r = Math.PI / 180;
  const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (dag + 10)) * r, uur = ((datum.getUTCHours() + datum.getUTCMinutes() / 60 + lon / 15) - 12) * 15 * r;
  const h = Math.asin(Math.sin(lat * r) * Math.sin(decl) + Math.cos(lat * r) * Math.cos(decl) * Math.cos(uur));
  const az = Math.atan2(-Math.sin(uur), Math.tan(decl) * Math.cos(lat * r) - Math.sin(lat * r) * Math.cos(uur));
  return { hoogte: h / r, azimut: (az / r + 360) % 360 };
}

/* Verzamelt platte vlakken tot één geometrie */
class Vlakken {
  constructor() { this.p = []; this.i = []; }
  vier(a, b, c, d) { const n = this.p.length / 3; for (const q of [a, b, c, d]) this.p.push(q[0], 0, -q[1]); this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  lijn(a, b, breed) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * breed / 2, ny = dx / l * breed / 2; this.vier([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]); }
  rond(x, y, r, n = 12) { const m = this.p.length / 3; this.p.push(x, 0, -y); for (let k = 0; k <= n; k++) this.p.push(x + Math.cos(k / n * 2 * Math.PI) * r, 0, -(y + Math.sin(k / n * 2 * Math.PI) * r)); for (let k = 1; k <= n; k++) this.i.push(m, m + k, m + k + 1); }
  maak(kleur, volgorde) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setIndex(this.i);
    const n = new Float32Array(this.p.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; g.setAttribute('normal', new T.BufferAttribute(n, 3));
    return grond(g, new T.MeshLambertMaterial({ color: kleur, side: T.DoubleSide }), volgorde);
  }
}
/* Alles wat plat op de grond ligt wordt op volgorde getekend, zonder diepte: zo flikkert er niets */
function grond(g, m, volgorde) { m.depthTest = m.depthWrite = false; const o = new T.Mesh(g, m); o.renderOrder = volgorde - 20; o.frustumCulled = false; return o; }

/* Verkeersvliegtuig van 1 meter, later geschaald naar het type. Neus naar -z (noord).
 * Twee vormen: het lijf met vaste kleuren, en het staartvlak in de kleur van de maatschappij. */
function toestelVorm() {
  const delen = [], verf = (g, kleur) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new T.Color(kleur), k = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(k, i * 3); g.setAttribute('color', new T.BufferAttribute(k, 3)); g.computeVertexNormals(); delen.push(g); };
  verf(new T.LatheGeometry([[0, -.5], [.014, -.497], [.03, -.482], [.043, -.455], [.051, -.41], [.053, -.35], [.053, .18], [.047, .31], [.03, .42], [.012, .49], [0, .5]].map(q => new T.Vector2(q[0], q[1])), 18).rotateX(Math.PI / 2), 0xf4f5f3);
  const plat = (p, om) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p.map(q => om ? [-q[0], q[1], q[2]] : q).flat(), 3)); b.setIndex([0, 1, 2, 0, 2, 3]); return b; };
  for (const om of [false, true]) {
    const z = om ? -1 : 1;
    verf(plat([[.03, -.025, -.13], [.16, -.012, -.02], [.16, -.012, .1], [.03, -.025, .11]], om), 0xc4cacd); verf(plat([[.16, -.012, -.02], [.45, .018, .13], [.45, .018, .165], [.16, -.012, .1]], om), 0xc4cacd);
    verf(plat([[.45, .018, .13], [.465, .06, .165], [.465, .06, .185], [.45, .018, .165]], om), 0xe8eaea); verf(plat([[.015, .022, .37], [.17, .034, .46], [.17, .034, .49], [.015, .022, .45]], om), 0xc4cacd);
    verf(new T.CylinderGeometry(.029, .021, .11, 14).rotateX(-Math.PI / 2).translate(.158 * z, -.052, -.1), 0xdfe2e3); verf(new T.CylinderGeometry(.024, .024, .004, 14).rotateX(-Math.PI / 2).translate(.158 * z, -.052, -.156), 0x2b3238);
    verf(new T.BoxGeometry(.004, .012, .66).translate(.0528 * z, .012, -.08), 0x4c5964); verf(new T.BoxGeometry(.012, .05, .03).translate(.06 * z, -.07, .03), 0x2b3238);
  }
  verf(new T.BoxGeometry(.044, .013, .02).translate(0, .024, -.462), 0x26313a); verf(new T.BoxGeometry(.008, .05, .02).translate(0, -.07, -.38), 0x2b3238);
  // Staartvlak met een beetje dikte, anders is het van achteren onzichtbaar
  const d = .0045, rand = [[.035, .3], [.19, .455], [.19, .5], [.03, .46]], sp = [];
  for (let i = 0; i < 4; i++) { const [a, b] = [rand[i], rand[(i + 1) % 4]]; sp.push(-d, ...a, d, ...a, d, ...b, -d, ...a, d, ...b, -d, ...b); }
  for (const x of [-d, d]) for (const i of [0, 1, 2, 0, 2, 3]) sp.push(x, ...rand[i]);
  const staart = new T.BufferGeometry(); staart.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); staart.computeVertexNormals();
  return { lijf: T.mergeGeometries(delen), staart };
}
const VORM = toestelVorm(), VERF = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const staartKleur = maat => { const vast = { KLM: 0x2b9fd9, KLC: 0x2b9fd9, TRA: 0x3fae49, TFL: 0xc9302c, EZY: 0xf07c1b, EJU: 0xf07c1b, DAL: 0xb3202e, BAW: 0x1f3a73, DLH: 0x14264f, AFR: 0x1d3c84, VLG: 0xf2c51d, UAE: 0xb3202e }[maat]; if (vast) return new T.Color(vast); let h = 0; for (const x of maat) h = h * 47 + x.charCodeAt(0) >>> 0; return new T.Color().setHSL(h % 360 / 360, .55, .4); };
function vliegtuig(kleur) { const g = new T.Group(); g.add(new T.Mesh(VORM.lijf, VERF), new T.Mesh(VORM.staart, new T.MeshLambertMaterial({ color: kleur, side: T.DoubleSide }))); return g; }
/* Een structuur voor gras en akkers: vlekjes in een herhalend beeld */
function vlekken(kleur, sterkte, maat, herhaal) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), a = new T.Color(kleur); x.fillStyle = '#' + a.getHexString(); x.fillRect(0, 0, 256, 256);
  let s = 7; const kans = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const l = kans() < .5; x.fillStyle = `rgba(${l ? '255,255,220' : '10,25,5'},${kans() * sterkte})`; const r = 1 + kans() * maat; x.beginPath(); x.ellipse(kans() * 256, kans() * 256, r * 1.6, r, kans() * 3, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(herhaal, herhaal); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t;
}
const LENGTE = t => /^(B74|B77|A34|A38|A35)/.test(t) ? 68 : /^(A33|B78|MD11)/.test(t) ? 60 : /^(B76|A30|A31)/.test(t) ? 52 : /^(E|CRJ|AT|DH|F)/.test(t) ? 33 : 39;

export class Uitzicht {
  constructor(vak, veld) {
    Object.assign(this, { vak, veld, gekozen: null, onKies: () => {}, vluchten: [], toestellen: new Map(), cam: 'toren', gier: 0, helling: -.04, fov: 55 });
    this.gl = new T.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true }); this.gl.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.labels = document.createElement('canvas'); this.c = this.labels.getContext('2d'); vak.append(this.gl.domElement, this.labels);
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(this.fov, 1, .3, 60000); this.camera.rotation.order = 'YXZ';
    const t = veld.toren; this.toren = new T.Vector3((t.lon - veld.pos[1]) * Math.cos(veld.pos[0] * Math.PI / 180) * 111320, t.hoogte, -(t.lat - veld.pos[0]) * 110540);
    this.#lucht(); this.#veld(); this.#gebouwen(); this.#cabine(); this.#verlichting(); this.#bedien();
    new ResizeObserver(() => this.#maat()).observe(vak); this.#maat();
  }
  #maat() { const b = this.vak.clientWidth || 1, h = this.vak.clientHeight || 1, d = Math.min(2, devicePixelRatio || 1); this.gl.setSize(b, h, false); this.camera.aspect = b / h; this.camera.updateProjectionMatrix(); this.labels.width = b * d; this.labels.height = h * d; this.c.setTransform(d, 0, 0, d, 0, 0); this.b = b; this.h = h; }

  /* ── opbouw ── */
  #lucht() {
    this.boven = { value: new T.Color() }; this.onder = { value: new T.Color() };
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { boven: this.boven, onder: this.onder }, vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 boven; uniform vec3 onder; varying float h; void main(){ gl_FragColor = vec4(mix(onder, boven, pow(clamp(h*1.6,0.,1.), .55)),1.);\n#include <colorspace_fragment>\n}' });
    this.koepel = new T.Mesh(new T.SphereGeometry(40000, 24, 12), m); this.koepel.renderOrder = -30; this.koepel.frustumCulled = false; this.scene.add(this.koepel);
    this.hemel = new T.HemisphereLight(0xffffff, 0x667755, 1); this.zonlicht = new T.DirectionalLight(0xffffff, 1); this.scene.add(this.hemel, this.zonlicht); this.scene.fog = new T.Fog(0, 100, 20000);
  }
  /** Zet licht, lucht en zicht naar de tijd en het weer. */
  zetWeer(weer, datum) {
    const { hoogte, azimut } = zon(datum, ...this.veld.pos), dag = Math.max(0, Math.min(1, (hoogte + 7) / 14)), schemer = Math.max(0, 1 - Math.abs(hoogte) / 9);
    const grijs = weer.cavok ? 0 : Math.max(0, ...weer.wolken.map(w => ({ FEW: .1, SCT: .35, BKN: .8, OVC: 1, VV: 1 }[w.soort]))), meng = (a, b, f) => new T.Color(a).lerp(new T.Color(b), f);
    const boven = meng(meng(0x05080f, 0x3f7fbf, dag), meng(0x0a0d12, 0x9aa5ae, dag), grijs), onder = meng(meng(0x141b27, 0xbcd6e8, dag), meng(0x14181e, 0xc2c8cb, dag), grijs).lerp(new T.Color(0xd98a52), schemer * .55 * (1 - grijs));
    this.boven.value.copy(boven); this.onder.value.copy(onder); this.scene.fog.color.copy(onder);
    const zicht = Math.min(weer.zicht >= 9999 ? 38000 : weer.zicht * 1.25, 38000); this.scene.fog.far = zicht; this.scene.fog.near = zicht * .12;
    this.hemel.intensity = .28 + dag * (1.9 - grijs * .3); this.zonlicht.intensity = dag * (2.2 - grijs * 1.9);
    const a = azimut * Math.PI / 180, h = Math.max(6, hoogte) * Math.PI / 180; this.zonlicht.position.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)).multiplyScalar(1000);
    this.donker = 1 - dag; const licht = this.donker > .35 || zicht < 6000; this.lampen.visible = licht; this.lampen.material.opacity = .45 + this.donker * .55; this.ramen.emissive?.setScalar(this.donker * .55);
  }
  #veld() {
    const v = this.veld, s = this.scene, taxi = new Vlakken(), plat = new Vlakken(), geel = new Vlakken(), baan = new Vlakken(), wit = new Vlakken(), P = i => v.punten[i];
    s.add(grond(new T.CircleGeometry(45000, 48).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0x66774b }), 0));
    // Akkers rond het veld, in de rechte kavels van de polder
    const akkers = [[0x6d8248, []], [0x7d8a55, []], [0x5b7340, []], [0x8a8055, []]].map(([k]) => [k, new Vlakken()]); let z = 5; const kans = () => (z = z * 16807 % 2147483647) / 2147483647, hoek = .72, ca = Math.cos(hoek), sa = Math.sin(hoek);
    for (let i = -30; i < 30; i++) for (let j = -14; j < 14; j++) { const a = i * 420, b = j * 900, om = (u, w) => [u * ca - w * sa, u * sa + w * ca]; if (kans() < .12) continue; akkers[Math.floor(kans() * 4)][1].vier(om(a, b), om(a + 405, b), om(a + 405, b + 880), om(a, b + 880)); }
    for (const [k, a] of akkers) s.add(a.maak(k, 1));
    // Het veld zelf is gras
    const [x0, y0, x1, y1] = [Math.min(...v.punten.map(p => p[0])) - 350, Math.min(...v.punten.map(p => p[1])) - 350, Math.max(...v.punten.map(p => p[0])) + 350, Math.max(...v.punten.map(p => p[1])) + 350], gras = new T.PlaneGeometry(x1 - x0, y1 - y0).rotateX(-Math.PI / 2); gras.translate((x0 + x1) / 2, 0, -(y0 + y1) / 2);
    s.add(grond(gras, new T.MeshLambertMaterial({ map: vlekken(0x70834f, .1, 7, 34) }), 2));
    for (const g of v.gates) plat.rond(P(g.n)[0], P(g.n)[1], g.r * 2.1);
    for (const [a, b, , push] of v.lijnen) { if (P(a)[2] && P(b)[2]) continue; const p = P(a), q = P(b); if (push) plat.lijn(p, q, 50); else { taxi.lijn(p, q, 24); taxi.rond(...p, 12); taxi.rond(...q, 12); } geel.lijn(p, q, .8); }
    for (const b of v.banen) {
      const ux = (b.pb[0] - b.pa[0]) / b.lengte, uy = (b.pb[1] - b.pa[1]) / b.lengte, op = (d, n) => [b.pa[0] + ux * d - uy * n, b.pa[1] + uy * d + ux * n], w = b.breedte;
      baan.lijn(op(-60, 0), op(b.lengte + 60, 0), w + 6); for (const k of [-1, 1]) wit.lijn(op(0, k * (w / 2 - .6)), op(b.lengte, k * (w / 2 - .6)), .9);
      for (let d = 90; d < b.lengte - 90; d += 50) wit.lijn(op(d, 0), op(d + 30, 0), .9);
      for (const [van, r] of [[0, 1], [b.lengte, -1]]) for (let k = 0; k < 6; k++) for (const z of [-1, 1]) wit.lijn(op(van + r * 8, z * (3 + k * (w / 2 - 5) / 6)), op(van + r * 38, z * (3 + k * (w / 2 - 5) / 6)), 1.8);
      for (const [van, r] of [[0, 1], [b.lengte, -1]]) for (const z of [-1, 1]) wit.lijn(op(van + r * 300, z * 8), op(van + r * 350, z * 8), 6);
      for (const naam of [b.a, b.b]) this.#nummer(naam);
    }
    s.add(plat.maak(KLEUR.platform, 3), taxi.maak(KLEUR.taxi, 4), geel.maak(KLEUR.geel, 5), baan.maak(KLEUR.baan, 6), wit.maak(KLEUR.wit, 7));
  }
  #nummer(naam) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f2f3f0'; x.textAlign = 'center'; x.font = '700 110px Arial, sans-serif'; const z = naam.slice(2); if (z) x.fillText(z, 64, 235); x.fillText(naam.slice(0, 2), 64, z ? 110 : 175);
    const k = this.veld.kop(naam), t = new T.CanvasTexture(c); t.anisotropy = 8; const o = grond(new T.PlaneGeometry(18, 36).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: t, alphaTest: .4 }), 8);
    o.position.set(k.drempel[0] + k.dx * 66, 0, -(k.drempel[1] + k.dy * 66)); o.rotation.y = -k.koers * Math.PI / 180; this.scene.add(o);
  }
  /* Pieren: bij elke gate staat het gebouw voor de neus. Naast elkaar vormen ze de echte pieren. */
  #gebouwen() {
    const gs = this.veld.gates.filter(g => !g.vracht), m = new T.Matrix4(), q = new T.Quaternion(), as = new T.Vector3(0, 1, 0);
    this.ramen = new T.MeshLambertMaterial({ color: KLEUR.glas, emissive: 0x000000 });
    const maak = (b, h, d, hoog, mat) => { const o = new T.InstancedMesh(new T.BoxGeometry(b, h, d), mat, gs.length); gs.forEach((g, i) => { const [x, y] = this.veld.punten[g.n], a = g.koers * Math.PI / 180, ver = g.r + 16; m.compose(new T.Vector3(x + Math.sin(a) * ver, hoog, -(y + Math.cos(a) * ver)), q.setFromAxisAngle(as, -a), new T.Vector3(1, 1, 1)); o.setMatrixAt(i, m); }); o.frustumCulled = false; this.scene.add(o); };
    maak(52, 11, 18, 5.5, new T.MeshLambertMaterial({ color: KLEUR.gevel })); maak(52.4, 3, 18.4, 7.5, this.ramen); maak(53, .8, 19, 11.4, new T.MeshLambertMaterial({ color: KLEUR.dak }));
    // Het hoofdgebouw onder de toren
    for (const [b, h, d, dx, dz, a, k] of [[330, 20, 90, 60, 40, .5, KLEUR.gevel], [331, 5, 91, 60, 40, .5, KLEUR.glas], [180, 28, 60, -40, 130, .5, 0xb4babd]]) { const o = new T.Mesh(new T.BoxGeometry(b, h, d), new T.MeshLambertMaterial({ color: k })); o.position.set(this.toren.x + dx, k === KLEUR.glas ? 13 : h / 2, this.toren.z + dz); o.rotation.y = a; this.scene.add(o); }
    const schacht = new T.Mesh(new T.CylinderGeometry(6, 8, this.toren.y - 5, 20), new T.MeshLambertMaterial({ color: 0xd8dadb })); schacht.position.set(this.toren.x, (this.toren.y - 5) / 2, this.toren.z); this.scene.add(schacht); this.schacht = schacht;
  }
  /* De torencabine om de speler heen: stijlen tussen de ramen, plafond en een lessenaar */
  #cabine() {
    const g = this.cabine = new T.Group(), m = new T.MeshBasicMaterial({ color: 0x141a20 }), licht = new T.MeshBasicMaterial({ color: 0x232c35 }); g.position.copy(this.toren);
    for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * 2 * Math.PI, o = new T.Mesh(new T.BoxGeometry(.15, 6.4, .22), m); o.position.set(Math.sin(a) * 5.15, 1.3, Math.cos(a) * 5.15); o.rotation.order = 'YXZ'; o.rotation.y = a; o.rotation.x = .2; g.add(o); }
    const rand = (r0, r1, h, y, mat) => { const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 10, 1, true, Math.PI / 10), mat); o.material.side = T.DoubleSide; o.position.y = y; g.add(o); };
    rand(5.42, 5.36, .24, 1.75, m); rand(5.9, 5.75, .7, 4.1, m); rand(4.75, 4.7, .16, -1.45, licht); rand(4.72, 4.4, 1.1, -2.05, m);
    const blad = new T.Mesh(new T.CylinderGeometry(4.75, 4.75, .04, 10, 1, false, Math.PI / 10), licht); blad.position.y = -1.56; g.add(blad); this.scene.add(g);
  }
  /* Lampen langs de banen en de taxibanen */
  #verlichting() {
    const p = [], k = [], zet = (x, y, c) => { p.push(x, .6, -y); k.push(...c); };
    for (const b of this.veld.banen) { const ux = (b.pb[0] - b.pa[0]) / b.lengte, uy = (b.pb[1] - b.pa[1]) / b.lengte, w = b.breedte / 2 + 1; for (let d = 0; d <= b.lengte; d += 60) for (const z of [-w, w]) zet(b.pa[0] + ux * d - uy * z, b.pa[1] + uy * d + ux * z, [1, .95, .8]); for (let z = -w; z <= w; z += 5) for (const d of [-2, b.lengte + 2]) zet(b.pa[0] + ux * d - uy * z, b.pa[1] + uy * d + ux * z, [.2, 1, .4]);
      for (const naam of [b.a, b.b]) { const q = this.veld.kop(naam); for (let d = 60; d <= 900; d += 60) for (const z of [-6, 0, 6]) zet(q.drempel[0] - q.dx * d - q.dy * z, q.drempel[1] - q.dy * d + q.dx * z, [1, 1, .95]); } }
    for (const [a, b, , push] of this.veld.lijnen) { const u = this.veld.punten[a], v = this.veld.punten[b]; if (push || (u[2] && v[2])) continue; const l = Math.hypot(v[0] - u[0], v[1] - u[1]); for (let d = 0; d < l; d += 45) zet(u[0] + (v[0] - u[0]) * d / l, u[1] + (v[1] - u[1]) * d / l, [.15, .75, .3]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(k, 3));
    this.lampen = new T.Points(g, new T.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })); this.lampen.frustumCulled = false; this.lampen.renderOrder = 8; this.scene.add(this.lampen);
  }

  /** Toestellen die de hele dienst aan de gate blijven staan. lijst: [{ gate, maat, type }] */
  parkeer(lijst) {
    const l = lijst.map(q => ({ ...q, g: this.veld.gates.find(g => g.naam === q.gate) })).filter(q => q.g), a = new T.InstancedMesh(VORM.lijf, VERF, l.length), b = new T.InstancedMesh(VORM.staart, new T.MeshLambertMaterial({ side: T.DoubleSide }), l.length), m = new T.Matrix4(), q = new T.Quaternion(), as = new T.Vector3(0, 1, 0);
    l.forEach((p, i) => { const [x, y] = this.veld.punten[p.g.n], s = LENGTE(p.type); m.compose(new T.Vector3(x, s * .095, -y), q.setFromAxisAngle(as, -p.g.koers * Math.PI / 180), new T.Vector3(s, s, s)); a.setMatrixAt(i, m); b.setMatrixAt(i, m); b.setColorAt(i, staartKleur(p.maat)); });
    a.frustumCulled = b.frustumCulled = false; this.scene.add(a, b);
  }

  /* ── kijken ── */
  /** De camera's van dit veld: [id, naam]. */
  cameras(landing, start) { return [['toren', 'Tower'], ...[...new Set([...landing, ...start])].map(b => ['baan-' + b, `Runway ${b}`]), ['platform', 'Apron'], ['volg', 'Selected aircraft']]; }
  kies(id) { this.cam = id; this.fov = id === 'toren' ? 55 : 45; if (id === 'toren') this.kijkNaar(this.eerste ?? this.veld.baannamen[0]); else { this.gier = 0; this.helling = id === 'volg' ? -.12 : -.03; } }
  /** Draait in de toren naar het begin van een baan. */
  kijkNaar(naam) { this.eerste = naam; const k = this.veld.kop(naam), x = k.drempel[0] + k.dx * 500 - this.toren.x, z = -(k.drempel[1] + k.dy * 500) - this.toren.z; this.gier = Math.atan2(-x, -z); this.helling = -.06; }
  #bedien() {
    const el = this.vak; let sleep = null, weg = 0;
    el.addEventListener('pointerdown', e => { sleep = [e.clientX, e.clientY]; weg = 0; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!sleep) return; const dx = e.clientX - sleep[0], dy = e.clientY - sleep[1], f = this.fov / this.h * Math.PI / 180; weg += Math.abs(dx) + Math.abs(dy); this.gier += dx * f; this.helling = Math.max(-1.2, Math.min(.9, this.helling + dy * f)); sleep = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { sleep = null; if (weg > 6) return; const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, l = this.plekken?.filter(q => (x > q.x - 14 && x < q.x + 14 && y > q.y - 14 && y < q.y + 14) || (x > q.lx && x < q.lx + q.lb && y > q.ly && y < q.ly + 18)); if (l?.length) this.onKies(l[0].v); });
    el.addEventListener('wheel', e => { e.preventDefault(); this.fov = Math.max(4, Math.min(75, this.fov * (e.deltaY < 0 ? .88 : 1 / .88))); }, { passive: false });
  }
  #plaatsCamera() {
    const c = this.camera; let basis = 0; this.cabine.visible = this.cam === 'toren'; this.schacht.visible = !this.cabine.visible;
    if (this.cam.startsWith('baan-')) { const k = this.veld.kop(this.cam.slice(5)), rx = k.dy, ry = -k.dx; c.position.set(k.drempel[0] - k.dx * 260 + rx * 130, 16, -(k.drempel[1] - k.dy * 260 + ry * 130)); basis = -(k.koers - 9) * Math.PI / 180; }
    else if (this.cam === 'platform') { const [x, y] = this.veld.punten[this.veld.gates[Math.floor(this.veld.gates.length / 2)].n]; c.position.set(x, 45, -y + 160); }
    else if (this.cam === 'volg') { const v = this.vluchten.find(q => q.id === this.gekozen); if (!v) { c.position.copy(this.toren); this.cabine.visible = true; this.schacht.visible = false; } else { basis = -v.koers * Math.PI / 180; const a = basis + this.gier, l = LENGTE(v.type) * 2.4, h = v.hoogte * VOET; c.position.set(v.x + Math.sin(a) * l, h + 12 + l * .16, -v.y + Math.cos(a) * l); } }
    else c.position.copy(this.toren);
    c.rotation.set(this.helling, basis + this.gier, 0); if (c.fov !== this.fov) { c.fov = this.fov; c.updateProjectionMatrix(); } this.koepel.position.copy(c.position);
  }

  teken(vluchten) {
    this.vluchten = vluchten; const er = new Set();
    for (const v of vluchten) {
      er.add(v.id); let o = this.toestellen.get(v.id);
      if (!o) { o = vliegtuig(staartKleur(v.maat)); o.rotation.order = 'YXZ'; o.scale.setScalar(LENGTE(v.type)); this.toestellen.set(v.id, o); this.scene.add(o);
        const lamp = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-.46, .02, .14, .46, .02, .14, 0, .05, .5, 0, -.03, -.5], 3)).setAttribute('color', new T.Float32BufferAttribute([1, .1, .1, .1, 1, .3, 1, 1, 1, 1, 1, .9], 3)), new T.PointsMaterial({ size: 3.4, sizeAttenuation: false, vertexColors: true })); lamp.name = 'lamp'; o.add(lamp); }
      const l = LENGTE(v.type), doel = v.fase === 'startrol' && v.snelheid > 65 ? .12 : v.fase === 'klim' || v.fase === 'doorstart' ? .2 : v.fase === 'nadering' ? .05 : 0;
      o.stand = (o.stand ?? doel) + (doel - (o.stand ?? doel)) * .06; let dk = v.koers - (o.koers ?? v.koers); dk = ((dk + 540) % 360) - 180; o.koers = (o.koers ?? v.koers) + dk * .15;
      o.position.set(v.x, v.hoogte * VOET + l * .095, -v.y); o.rotation.set(o.stand, -o.koers * Math.PI / 180, 0); o.getObjectByName('lamp').visible = this.donker > .3 || v.hoogte > 0;
    }
    for (const [id, o] of this.toestellen) if (!er.has(id)) { this.scene.remove(o); for (const q of o.children) { if (q.name === 'lamp') q.geometry.dispose(); if (q.material !== VERF) q.material.dispose(); } this.toestellen.delete(id); }
    this.#plaatsCamera(); this.gl.render(this.scene, this.camera); this.#labels(vluchten);
  }
  #labels(vluchten) {
    const c = this.c, p = new T.Vector3(); c.clearRect(0, 0, this.b, this.h); this.plekken = []; c.textBaseline = 'middle';
    for (const v of vluchten) {
      const gek = v.id === this.gekozen; if (!v.opFreq && !gek) continue;
      p.set(v.x, v.hoogte * VOET + LENGTE(v.type) * .2, -v.y); const ver = p.distanceTo(this.camera.position); p.project(this.camera); if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) continue;
      const x = (p.x + 1) / 2 * this.b, y = (1 - p.y) / 2 * this.h, tekst = `${v.id}${v.fase === 'nadering' ? '  ' + (v.d / NM).toFixed(1) + ' NM' : ''}`;
      c.font = `${gek ? '700 ' : ''}13px "B612 Mono", monospace`; const b = c.measureText(tekst).width + 12, lx = x - b / 2; let ly = y - 44; while (this.plekken.some(q => lx < q.lx + q.lb + 4 && lx + b > q.lx - 4 && Math.abs(q.ly - ly + 2) < 22)) ly -= 24;
      c.strokeStyle = v.roept ? '#ffb454' : LABEL[v.soort]; c.lineWidth = gek ? 2 : 1; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x, ly + 18); c.stroke(); if (ver > 900) { c.strokeRect(x - 7, y - 5, 14, 14); }
      c.fillStyle = 'rgba(16,23,30,.8)'; c.fillRect(lx, ly - 2, b, 20); if (gek || v.roept) c.strokeRect(lx, ly - 2, b, 20); c.fillStyle = LABEL[v.soort]; c.fillText(tekst, lx + 6, ly + 9);
      this.plekken.push({ v, x, y, lx, ly: ly - 2, lb: b });
    }
  }
}
