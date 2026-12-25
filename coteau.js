// Le coteau en volume (WebGL 2) : terrasses, murs, ceps et village posés en 3D, Alpes en relief, lac qui les reflète.
// Le décor n'est redessiné que si la lumière ou la saison change ; seule l'eau s'anime ensuite.

const TERRASSES = 24, LARGE = 5.2, MARCHE = 2.8, PENTE = 0.12, RAD = Math.PI / 180;
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), lisse = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hasard = (g) => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Mois par mois : teinte et densité du feuillage, herbe entre les rangs, limite de la neige sur les Alpes, sarments pas encore taillés, grappes
const S = (feuille, dens, herbe, neige, longs = 0, grappes = 0) => ({ feuille, dens, herbe, neige, longs, grappes });
export const SAISONS = [
  S([96, 74, 50], 0, [104, 112, 62], 0.34), S([96, 74, 50], 0, [106, 116, 62], 0.36), S([126, 140, 60], 0, [100, 128, 56], 0.5),
  S([146, 164, 76], 0.12, [98, 136, 52], 0.72), S([112, 142, 58], 0.45, [94, 134, 50], 0.98), S([86, 122, 50], 0.85, [98, 132, 52], 1.3),
  S([76, 108, 46], 1, [116, 130, 60], 1.7), S([78, 106, 44], 1, [128, 130, 66], 1.9, 0, 1), S([112, 122, 46], 0.96, [116, 128, 58], 1.7, 0, 2),
  S([190, 132, 46], 0.85, [106, 126, 56], 1.2), S([150, 84, 40], 0.26, [102, 118, 58], 0.7, 1), S([110, 80, 52], 0, [102, 116, 60], 0.42, 1),
];

/* ---------- Matières peintes une fois, puis réduites par la carte graphique ---------- */
const feuille = (l, h) => { const c = document.createElement("canvas"); c.width = l; c.height = h; return [c, c.getContext("2d")]; };
const rvb = (c, k = 1, a = 1) => `rgba(${c.map((v) => Math.round(borne(v * k, 0, 255))).join()},${a})`;

function peindreMur() {
  const [c, x] = feuille(1024, 256), r = hasard(7); x.fillStyle = "#4b463b"; x.fillRect(0, 0, 1024, 256);
  for (let y = 0; y < 256;) {
    const h = Math.min(256 - y, 24 + r() * 17), debut = r() * 60; let bas = h; if (256 - y - h < 16) bas = 256 - y;
    for (let u = debut; u < 1024 + debut;) {
      const l = Math.min(1024 + debut - u, 34 + r() * 74), k = 0.72 + r() * 0.46, teinte = r() < 0.2 ? [176, 152, 116] : r() < 0.5 ? [186, 180, 160] : [166, 162, 148], j = () => (r() - 0.5) * 5;
      const pts = [[u + 2 + j(), y + 2 + j()], [u + l * 0.5, y + 1.5 + j() * 0.6], [u + l - 2 + j(), y + 2 + j()], [u + l - 2 + j(), y + bas - 2 + j()], [u + l * 0.5, y + bas - 1.5], [u + 2 + j(), y + bas - 2 + j()]];
      for (const d of [0, -1024]) {
        const trace = (dy) => { x.beginPath(); pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a + d, b + dy)); x.closePath(); };
        trace(0); const g = x.createLinearGradient(0, y, 0, y + bas); g.addColorStop(0, rvb(teinte, k * 1.18)); g.addColorStop(0.25, rvb(teinte, k)); g.addColorStop(1, rvb(teinte, k * 0.7)); x.fillStyle = g; x.fill();
      }
      u += l;
    }
    y += bas;
  }
  for (let i = 0; i < 5200; i++) { x.fillStyle = r() < 0.5 ? "rgba(40,36,28,.16)" : "rgba(255,250,232,.13)"; x.fillRect(r() * 1024, r() * 256, 1 + r() * 5, 1 + r() * 2.5); }
  for (let i = 0; i < 46; i++) { const a = r() * 1024, b = r() * 256; for (let j = 0; j < 26; j++) { x.fillStyle = `rgba(${96 + r() * 30},${108 + r() * 26},62,.2)`; x.beginPath(); x.ellipse(a + (r() - 0.5) * 60, b + (r() - 0.5) * 34, 2 + r() * 8, 1 + r() * 5, 0, 0, 7); x.fill(); } }
  return c;
}

// Bande de terrasse : en long le rang, en large du bord du mur (bas) au pied du mur suivant (haut)
function peindreTerre(s) {
  const [c, x] = feuille(512, 256), r = hasard(11); x.fillStyle = "#83694a"; x.fillRect(0, 0, 512, 256);
  const tache = (n, coul, l, h) => { for (let i = 0; i < n; i++) { x.fillStyle = coul(); const a = r() * 512, b = r() * 256, w = l * (0.4 + r()), k = h * (0.4 + r()); for (const d of [0, 512, -512]) { x.beginPath(); x.ellipse(a + d, b, w, k, r(), 0, 7); x.fill(); } } };
  tache(500, () => `rgba(${70 + r() * 90},${54 + r() * 70},${34 + r() * 50},.22)`, 24, 9); tache(900, () => (r() < 0.4 ? "rgba(196,180,150,.55)" : "rgba(56,42,28,.4)"), 3, 1.8);
  // L'herbe pousse entre les rangs, plantés à 1/5, 1/2 et 4/5 de la largeur
  for (let i = 0; i < 5200; i++) { const v = r(), pres = Math.min(Math.abs(v - 0.2), Math.abs(v - 0.5), Math.abs(v - 0.8)); if (pres < 0.035 + r() * 0.07) continue; const a = r() * 512, k = 0.62 + r() * 0.7; x.strokeStyle = rvb(s.herbe, k, 0.55); x.lineWidth = 1.6; for (const d of [0, 512, -512]) { x.beginPath(); x.moveTo(a + d, v * 256); x.lineTo(a + d + (r() - 0.5) * 8, v * 256 - 3 - r() * 6); x.stroke(); } }
  return c;
}

// Planche de cartes : quatre ceps, puis quatre arbres
function peindreCartes(s) {
  const [c, x] = feuille(1024, 512), r = hasard(23); x.lineCap = "round"; x.lineJoin = "round";
  const trait = (pts, l, coul) => { x.strokeStyle = coul; x.lineWidth = l; x.beginPath(); x.moveTo(pts[0], pts[1]); x.quadraticCurveTo(...pts.slice(2)); x.stroke(); };
  for (let i = 0; i < 4; i++) {
    x.save(); x.beginPath(); x.rect(i * 256, 0, 256, 256); x.clip(); x.translate(i * 256, 0);
    if (i === 0) { x.fillStyle = "#8d8069"; x.fillRect(120, 26, 9, 230); x.fillStyle = "#5f5442"; x.fillRect(126, 26, 3, 230); }
    const pied = 128 + (r() - 0.5) * 16, tete = 150 + (r() - 0.5) * 16, cx = 128 + (r() - 0.5) * 26, bois = "#3f2d20";
    for (const [l, k] of [[15, bois], [6, "#5d4836"]]) { trait([pied - (l < 10 ? 3 : 0), 258, pied + (r() - 0.5) * 34, 205, cx, tete], l, k); trait([cx, tete, cx - 30, tete - 22, cx - 74, tete - 12], l * 0.5, k); trait([cx, tete, cx + 32, tete - 24, cx + 76, tete - 10], l * 0.5, k); }
    const n = s.dens > 0.5 ? 9 : s.longs ? 11 : 3, tiges = []; // en hiver, trois bois gardés à la taille ou tous les sarments de l'année
    for (let j = 0; j < n; j++) { const t = n > 1 ? j / (n - 1) : 0.5, a = 128 + (t - 0.5) * 156, haut = s.longs || s.dens > 0.5 ? 22 + r() * 66 : 96 + r() * 26, pli = a + (t - 0.5) * 44 + (r() - 0.5) * 34; tiges.push([a, pli, haut]); trait([a, tete - 14 + Math.abs(t - 0.5) * 6, a + (r() - 0.5) * 18, (tete + haut) / 2, pli, haut], s.longs ? 3.4 : 5, ["#5c4334", "#6d5040", "#7c6350"][Math.floor(r() * 3)]); }
    const quantite = Math.round(s.dens * 330);
    for (let j = 0; j < quantite; j++) {
      const f = j / quantite, k = 0.5 + f * 0.62 + (r() - 0.5) * 0.24, a = 128 + (r() + r() - 1) * 118, b = 118 + (r() + r() - 1) * (62 + 34 * s.dens), t = 7 + r() * 7;
      const varie = s.dens < 0.95 && s.feuille[0] > 150 ? [s.feuille[0] + (r() - 0.6) * 70, s.feuille[1] + (r() - 0.55) * 90, s.feuille[2]] : s.feuille; x.fillStyle = rvb(varie, k);
      x.beginPath(); const o = r() * 6; for (let q = 0; q < 10; q++) { const w = t * (q % 2 ? 0.66 : 1), g = o + (q / 10) * 6.283; x[q ? "lineTo" : "moveTo"](a + Math.cos(g) * w, b + Math.sin(g) * w * 0.86); } x.fill();
    }
    if (s.grappes) for (let j = 0; j < 6; j++) { const a = 58 + j * 28 + r() * 12, b = 172 + r() * 12; for (let q = 0; q < 22; q++) { const v = r(), l = 11 * (1 - v); x.fillStyle = i % 2 && s.grappes ? rvb([50, 36, 62], 0.7 + r() * 0.6) : rvb([186, 186, 84], 0.75 + r() * 0.4); x.beginPath(); x.arc(a + (r() - 0.5) * 2 * l, b + v * 34, 4.2, 0, 7); x.fill(); } }
    x.restore();
  }
  const nu = s.dens < 0.4, arbre = (a, b, ang, l, w) => { const u = a + Math.cos(ang) * l, v = b + Math.sin(ang) * l; trait([a, b, (a + u) / 2 + (r() - 0.5) * l * 0.2, (b + v) / 2, u, v], w, w > 4 ? "#453a31" : "#5f544a"); if (w > 1.1) for (let q = 0; q < 3; q++) arbre(u, v, ang + (r() - 0.5) * 1.5, l * (0.66 + r() * 0.16), w * 0.62); else if (!nu) return; };
  for (let i = 0; i < 4; i++) {
    x.save(); x.beginPath(); x.rect(i * 256, 256, 256, 256); x.clip(); x.translate(i * 256, 256);
    if (i < 2) { // sapins
      for (let e = 0; e < 26; e++) { const y = 18 + e * 9, l = 5 + e * 3.1 * (0.8 + r() * 0.4); for (let q = 0; q < 12; q++) { x.fillStyle = rvb([44, 70, 52], 0.55 + r() * 0.75); const a = 128 + (r() * 2 - 1) * l; x.beginPath(); x.moveTo(128, y - 8); x.lineTo(a, y + 9 + r() * 5); x.lineTo(a * 0.6 + 51, y + 11); x.fill(); } }
      x.fillStyle = "#3a2c20"; x.fillRect(124, 244, 8, 12);
    } else {
      arbre(128, 258, -1.57, 62, 13);
      if (!nu) for (let j = 0; j < 420; j++) { const g = r() * 6.283, d = Math.sqrt(r()), a = 128 + Math.cos(g) * d * 98, b = 98 + Math.sin(g) * d * 80; x.fillStyle = rvb(s.feuille[0] > 150 ? s.feuille : [74, 104, 48], 0.5 + (j / 420) * 0.5 + (98 - b) * 0.002 + r() * 0.2); x.beginPath(); x.ellipse(a, b, 7 + r() * 9, 5 + r() * 7, r() * 3, 0, 7); x.fill(); }
    }
    x.restore();
  }
  return c;
}

/* ---------- Le terrain ---------- */
// Rive du lac en plan : elle s'enfonce dans un vallon, puis avance en promontoire où se tient le village
const rive = (z) => -42 + 26 * Math.exp(-(((z - 95) / 55) ** 2)) - 95 * lisse(150, 380, z) + 260 * lisse(395, 500, z);
const bordX = (k, z) => rive(z) + k * LARGE + 1.1 * Math.sin(z * 0.045 + k * 0.9) * Math.min(1, k / 3);
const bordY = (k, z) => 1.4 + k * MARCHE + 0.45 * Math.sin(z * 0.03 + k * 0.6) * Math.min(1, k / 2);
const solEn = (k, t, z) => { const a = bordX(k, z), b = bordX(k + 1, z); return [a + t * (b - a), bordY(k, z) + t * PENTE * LARGE, z]; };
const CHEMIN = 12;

function terrain() {
  const v = [], point = (p, n, u, w, mat, ton) => v.push(...p, ...n, u, w, mat, ton), pas = []; for (let z = 4; z < 455; z += 1.2 + z * 0.012) pas.push(z);
  const normale = (k, z) => { const d = (bordX(k, z + 0.5) - bordX(k, z - 0.5)), l = Math.hypot(1, d); return [-1 / l, 0, d / l]; };
  for (let k = 0; k <= TERRASSES; k++) {
    let u = k * 3.7;
    for (let j = 0; j < pas.length - 1; j++) {
      const z = [pas[j], pas[j + 1]], n = z.map((q) => normale(k, q)), a = z.map((q) => solEn(k, 0, q)), bas = z.map((q) => (k ? solEn(k - 1, 1, q)[1] : -1)), l = Math.hypot(a[1][0] - a[0][0], a[1][2] - a[0][2]), us = [u, u + l]; u += l;
      const mur = (i, haut) => point([a[i][0], haut ? a[i][1] : bas[i], a[i][2]], n[i], us[i], haut ? a[i][1] - bas[i] : 0, 0, haut); mur(0, 0); mur(1, 0); mur(1, 1); mur(0, 0); mur(1, 1); mur(0, 1);
      const fin = k === TERRASSES, sol = (i, t) => { const p = fin ? [a[i][0] + t * 90, a[i][1] + t * 9, a[i][2]] : solEn(k, t, z[i]); point(p, [-0.12, 0.99, 0], us[i], t, fin ? 3 : k === CHEMIN ? 2 : 1, t); }; sol(0, 0); sol(1, 0); sol(1, 1); sol(0, 0); sol(1, 1); sol(0, 1);
    }
  }
  // Maisons : murs clairs, toits à deux pans débordants
  const maison = (x, y, z, l, p, h, t, rot, ton) => {
    const c = Math.cos(rot), s = Math.sin(rot), P = (a, b, d) => [x + a * c - d * s, y + b, z + a * s + d * c], N = (a, b, d) => { const m = Math.hypot(a, b, d); return [(a * c - d * s) / m, b / m, (a * s + d * c) / m]; }, face = (q, n, mat, uv) => { for (const i of [0, 1, 2, 0, 2, 3]) point(P(...q[i]), N(...n), ...uv[i], mat, ton); };
    const L = l / 2, D = p / 2, B = -9; for (const g of [-1, 1]) { face([[-L, B, g * D], [L, B, g * D], [L, h, g * D], [-L, h, g * D]], [0, 0, g], 4, [[0, B], [l, B], [l, h], [0, h]]); face([[g * L, B, -D], [g * L, B, D], [g * L, h, D], [g * L, h, -D]], [g, 0, 0], 4, [[0, B], [p, B], [p, h], [0, h]]); face([[g * L, h, -D], [g * L, h, D], [g * L, h + t, 0], [g * L, h + t, 0]], [g, 0, 0], 6, [[0, 0], [0, 0], [0, 0], [0, 0]]); }
    const o = 0.7, e = h - (t * o) / D; for (const g of [-1, 1]) face([[-L - o, e, g * (D + o)], [L + o, e, g * (D + o)], [L + o, h + t, 0], [-L - o, h + t, 0]], [0, D, g * t], 5, [[0, 0], [l, 0], [l, D], [0, D]]);
  };
  const r = hasard(5), poser = (k, z, ...m) => { const [x, y] = solEn(k, 0.5, z); maison(x, y, z, ...m); };
  poser(13, 118, 15, 10, 6.4, 3.6, -1.2, 0.96); poser(13, 131, 9, 8, 4.4, 2.8, -1.3, 0.9); // le domaine
  for (let i = 0; i < 26; i++) poser(Math.floor(r() * r() * 7), 292 + r() * 108, 8 + r() * 5, 7 + r() * 2, 5 + r() * 4, 2.6 + r(), -1.5 + r() * 0.55, 0.78 + r() * 0.22);
  { const [x, y] = solEn(2, 0.5, 338); maison(x, y, 338, 5, 5, 17, 0.4, -1.1, 0.95); maison(x, y + 17, 338, 5, 5, 0.2, 8, -1.1, 0.95); maison(x + 9, y, 341, 15, 8, 7, 4.5, -1.1, 0.95); }
  return new Float32Array(v);
}

function cartes() {
  const r = hasard(3), c = [], bati = (k, z) => (k > 11 && k < 16 && z > 108 && z < 138) || (k < 8 && z > 286 && z < 406);
  for (let k = 0; k < TERRASSES; k++) if (k !== CHEMIN) for (const t of [0.2, 0.5, 0.8]) for (let z = 5; z < 440;) { const pas = z < 80 ? 1.15 : z < 170 ? 1.7 : 2.6; z += pas; if (bati(k, z) || r() < 0.02) continue; const [x, y] = solEn(k, t, z); c.push([x, y - 0.05, z, 1.48 + r() * 0.2, 1.7 * Math.sqrt(pas / 1.15), Math.floor(r() * 4), 0.82 + r() * 0.36]); }
  const arbre = (x, y, z, h) => c.push([x, y, z, h, h, 4 + Math.floor(r() * 4), 0.75 + r() * 0.4]);
  for (let z = 70; z < 450; z += 2.6) for (let j = 0; j < 3; j++) { const d = 3 + j * 9 + r() * 8; arbre(bordX(TERRASSES, z) + d, bordY(TERRASSES, z) + d * 0.1 - 0.4, z, 8 + r() * 7); }
  for (let i = 0; i < 34; i++) { const z = 284 + r() * 126, k = Math.floor(r() * 8), [x, y] = solEn(k, 0.6, z); arbre(x, y, z, 5 + r() * 6); }
  for (const [k, z, h] of [[13, 108, 9], [14, 140, 11], [14, 146, 8], [6, 176, 7]]) { const [x, y] = solEn(k, 0.6, z); arbre(x, y, z, h); }
  return new Float32Array(c.sort((a, b) => b[2] - a[2]).flat());
}

/* ---------- Nuanceurs ---------- */
const TETE = `#version 300 es
precision highp float;precision highp sampler2D;
uniform vec2 R,S;uniform float A,T,M,Q,O;uniform vec3 L,K;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
float jour,ors;vec3 sun,amb,brume;
void lumiere(){jour=smoothstep(-9.,2.5,A);float q=A-1.5;ors=exp(-q*q/(q>0.?130.:42.));
  sun=mix(vec3(1.,.96,.88),vec3(1.,.64,.34),ors)*smoothstep(-2.5,7.,A);
  amb=mix(vec3(.15,.19,.31),mix(vec3(.56,.65,.76),vec3(.56,.56,.66),ors),jour);
  brume=mix(vec3(.14,.18,.29),mix(vec3(.76,.84,.89),vec3(.97,.80,.66),ors*.85),jour);}
vec4 projeter(vec3 p,float ech){return vec4(2.*(K.y*p.z+K.x*p.x)*R.y/R.x,2.*(K.z*p.z+K.x*p.y)-p.z,p.z*ech*1.00669-4.0134,p.z);}
`;
const PLEIN = TETE + "void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}";
const CIEL = TETE + `out vec4 o;void main(){lumiere();float a=R.x/R.y;vec2 u=gl_FragCoord.xy/R,p=vec2((u.x-.5)*a,u.y),so=vec2((S.x-.5)*a,S.y);
  float y=clamp((p.y-K.z)/(1.-K.z),0.,1.),d=distance(p,so);
  vec3 haut=mix(vec3(.05,.08,.17),vec3(.40,.62,.82),jour),bas=mix(vec3(.15,.19,.31),vec3(.86,.92,.93),jour);
  bas=mix(bas,vec3(1.,.78,.52),ors*(.35+.65*exp(-d*1.8)));haut=mix(haut,vec3(.62,.68,.80),ors*.45*jour);
  vec3 c=mix(bas,haut,pow(y,.6));
  vec2 v=vec2(p.x*1.1+3.,p.y*6.)+.35*vec2(fbm(p*3.),fbm(p*3.+9.));float nu=smoothstep(.50,.80,fbm(v))*smoothstep(.02,.3,y),om=smoothstep(.5,.9,fbm(v+vec2(.12,-.22)));
  c=mix(c,mix(vec3(.12,.15,.24),mix(vec3(1.),vec3(1.,.84,.70),ors)*mix(1.,.80,om),jour),nu*.62);
  if(A>-1.5){float hl=(exp(-d*d*240.)*.5+exp(-d*6.)*.42)*smoothstep(-1.5,2.,A)*Q;c=mix(c,mix(vec3(1.,.955,.82),vec3(1.,.82,.54),ors),min(hl,.92));c=mix(c,vec3(1.,.995,.93),smoothstep(.0265,.0245,d)*Q);}
  c+=(1.-smoothstep(.0,.35,jour))*step(.9972,h1(floor(p*R.y/2.6)))*y*vec3(.8,.85,1.);
  o=vec4(c,1.);}`;
// Relief des Alpes : crêtes calculées une fois, normale et altitude rangées dans une image
const RELIEF = TETE + `out vec4 o;const vec2 G=vec2(1536.,384.);
float gn(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);vec4 a=6.2832*vec4(h1(i),h1(i+vec2(1,0)),h1(i+vec2(0,1)),h1(i+1.));
  return mix(mix(dot(vec2(cos(a.x),sin(a.x)),f),dot(vec2(cos(a.y),sin(a.y)),f-vec2(1,0)),w.x),mix(dot(vec2(cos(a.z),sin(a.z)),f-vec2(0,1)),dot(vec2(cos(a.w),sin(a.w)),f-1.),w.x),w.y);}
float mont(vec2 g){float q=g.x*2.4-1.2,z=7.5+g.y*8.5;vec2 p=vec2(q*z,z)*.40+vec2(31.7,4.);p+=.22*vec2(gn(p*1.3),gn(p*1.3+5.));
  float s=0.,a=.56,w=1.;for(int i=0;i<7;i++){float v=1.-abs(gn(p))*1.9;v=max(v,0.);v*=v;s+=v*a*w;w=clamp(v*1.5,0.,1.);a*=.47;p=mat2(.8,.6,-.6,.8)*p*2.07+3.1;}
  float e=.62+.85*exp(-pow((q+.36)/.20,2.))+.62*exp(-pow((q+.86)/.22,2.))+.30*exp(-pow((q-.12)/.16,2.))-.30*smoothstep(.1,1.,q);
  return smoothstep(0.,.55,g.y)*(1.-.35*smoothstep(.7,1.,g.y))*e*(.16+1.22*s)+.05*smoothstep(0.,.05,g.y);}
void main(){vec2 g=gl_FragCoord.xy/G,e=vec2(1./G.x,1./G.y);float z=7.5+g.y*8.5,h=mont(g),dx=(mont(g+vec2(e.x,0))-h)/(2.4*z*e.x),dz=(mont(g+vec2(0,e.y))-h)/(8.5*e.y);vec3 n=normalize(vec3(-dx,1.,-dz));float a=clamp(h/2.6,0.,.9999)*255.;o=vec4(n.xz*.5+.5,floor(a)/255.,fract(a));}`;
const MONT_S = TETE + `uniform sampler2D relief;uniform float alpes;out vec2 g;out float al;void main(){ivec2 i=ivec2(gl_VertexID%512,gl_VertexID/512);g=(vec2(i)+.5)/vec2(512.,96.);vec4 t=texelFetch(relief,ivec2(g*vec2(1536.,384.)),0);al=(floor(t.z*255.+.5)+t.w)/255.*2.6;float z=7.5+g.y*8.5;gl_Position=projeter(vec3((g.x*2.4-1.2)*z,al*alpes,z)*30.,1.);}`;
const MONT_F = TETE + `uniform sampler2D relief;uniform float N;in vec2 g;in float al;out vec4 o;void main(){lumiere();vec2 t=texture(relief,g).xy*2.-1.;vec3 n=vec3(t.x,sqrt(max(0.,1.-dot(t,t))),t.y);
  vec3 l=normalize(vec3(L.x-.45,max(L.y,.05)*.9+.12,L.z*.35-.25));float gr=fbm(g*vec2(190.,60.)),d=max(dot(n,l),0.);
  vec3 roc=mix(vec3(.30,.32,.35),vec3(.44,.42,.40),gr),bois=mix(vec3(.10,.17,.16),vec3(.17,.24,.17),gr);
  vec3 c=mix(bois,roc,smoothstep(.55,.95,al+(gr-.5)*.3-(n.y-.7)*.4));
  float ne=smoothstep(N-.08,N+.22,al+(gr-.5)*.34)*smoothstep(.36,.58,n.y+(gr-.5)*.22+.12*smoothstep(.8,1.5,al));c=mix(c,vec3(.93,.96,1.),ne);
  c*=amb*(.55+.45*n.y)+sun*d*1.35;float f=(.30+.20*g.y)+.36*exp(-al*3.4);c=mix(c,brume*mix(.86,1.,jour),min(f,.8)*mix(.75,1.,jour));o=vec4(c,1.);}`;
const SOL_S = TETE + `layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 u;out vec3 P,N;out vec4 U;void main(){P=a;N=n;U=u;gl_Position=projeter(vec3(a.x,a.y*M-O,a.z),1.);}`;
const PAN = "float pan=smoothstep(-.14,.16,dot(vec3(-.45,.89,-.1),L));float loin=(1.-exp(-P.z/950.));";
const SOL_F = TETE + `uniform sampler2D mur,terre;in vec3 P,N;in vec4 U;out vec4 o;void main(){lumiere();${PAN}
  vec3 n=normalize(N),c;float ao=1.,lueur=0.;int m=int(U.z+.5);
  if(m==0){c=texture(mur,vec2(U.x/9.,1.-U.y/2.4)).rgb;float g=n2(vec2(U.x*.16,U.y*.5));c*=.86+.30*g;ao=.55+.45*smoothstep(0.,.35,U.w);float ch=smoothstep(.90,.93,U.w);c=mix(c,vec3(.80,.77,.69)*(.86+.2*n2(vec2(U.x*2.2,3.))),ch*.8);c*=1.-.45*smoothstep(.86,.90,U.w)*(1.-ch);}
  else if(m==1){c=texture(terre,vec2(U.x/9.,U.y)).rgb*(.84+.32*n2(P.xz*.13));ao=1.-.42*smoothstep(.86,1.,U.w);}
  else if(m==2){c=mix(vec3(.55,.53,.49),vec3(.40,.44,.26),smoothstep(.12,.05,abs(U.y-.5))*.7+smoothstep(.36,.46,abs(U.y-.5)))*(.88+.24*n2(P.xz*.9));ao=1.-.42*smoothstep(.86,1.,U.w);}
  else if(m==3)c=mix(vec3(.34,.40,.20),vec3(.44,.44,.25),fbm(P.xz*.08));
  else if(m==5)c=mix(vec3(.46,.25,.18),vec3(.60,.36,.25),n2(vec2(U.x*1.6,U.y*3.)))*(.82+.18*step(.35,fract(U.y*1.6)));
  else{c=mix(vec3(.80,.74,.62),vec3(.93,.91,.85),U.w);
    if(m==4){vec2 q=vec2(U.x-1.4,U.y-.7),i=floor(q/vec2(2.7,2.8)),f=q-i*vec2(2.7,2.8);float v=step(abs(f.x-.85),.45)*step(abs(f.y-1.25),.72)*step(0.,U.y),vo=step(abs(abs(f.x-.85)-.72),.24)*step(abs(f.y-1.25),.78)*step(0.,U.y);
      c=mix(c,vec3(.17,.30,.24),vo);c=mix(c,vec3(.13,.16,.19),v);lueur=v*step(.42,h1(i+floor(P.zx*.12)));}}
  vec3 rl=vec3(L.x,-L.y,L.z);float eau=(.04+.42*exp(-max(A,0.)/9.));
  vec3 e=c*(amb*ao*(.72+.28*n.y)+sun*pan*(1.45*max(dot(n,L),0.)+eau*max(dot(n,rl),0.)));
  e=mix(e,brume*mix(.8,1.,jour),loin*.72);e=mix(e,vec3(1.,.76,.36),lueur*(1.-smoothstep(.15,.75,jour)));o=vec4(e,1.);}`;
const CARTE_S = TETE + `layout(location=0)in vec4 a;layout(location=1)in vec3 b;out vec2 V;out vec3 P;out float B;flat out float W;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);W=b.y;B=b.z;V=vec2((mod(b.y,4.)+.012+q.x*.976)/4.,(floor(b.y/4.)+.996-q.y*.99)/2.);vec3 p=a.xyz;
  if(M<.5){vec2 d=normalize(L.xz);float l=min(length(L.xz)/max(L.y,.05),2.3);vec2 s=-d*l*a.w*q.y;p.xz+=s+vec2(d.y,-d.x)*(q.x-.5)*b.x;p.y+=.09+.12*s.x;if(W>3.5)p.z=-1.;}
  else p+=vec3((q.x-.5)*b.x,q.y*a.w,0.);P=p;gl_Position=projeter(vec3(p.x,p.y-O,p.z),1.);if(M<.5)gl_Position.z-=(1.2+.03*p.z)/p.z;}`;
const CARTE_F = TETE + `uniform sampler2D cartes;uniform float feuillu;in vec2 V;in vec3 P;in float B;flat in float W;out vec4 o;void main(){lumiere();${PAN}vec4 t=texture(cartes,V);t*=min(mix(.80,1.,feuillu)+(.05+.5*feuillu)*smoothstep(60.,240.,P.z),1./max(t.a,.001));if(t.a<.012)discard;
  if(M<.5){o=vec4(0.,0.,0.,t.a*.52*pan*smoothstep(0.,4.,A)*(1.-loin));return;}
  float hx=fract(V.x*4.)-.5,hy=1.-fract(V.y*2.);vec3 l=amb*(.55+.45*hy)+sun*pan*(.62+.75*max(0.,-hx*sign(-L.x))*1.2+.25*hy);l+=sun*pan*vec3(.16,.15,.03)*feuillu*smoothstep(-.2,.9,L.z);
  o=vec4(mix(t.rgb*l*B,brume*t.a*mix(.8,1.,jour),loin*.72),t.a);}`;
// Image finale : ciel, eau qui reflète montagnes et village, coteau par-dessus
const EAU = TETE + `uniform sampler2D fond,devant,miroir;out vec4 o;void main(){lumiere();float a=R.x/R.y;vec2 u=gl_FragCoord.xy/R,p=vec2((u.x-.5)*a,u.y);float sx=(S.x-.5)*a;vec4 h=texture(devant,u);vec3 c;
  if(u.y>=K.z)c=texture(fond,u).rgb;
  else if(h.a>.995)c=vec3(0.);
  else{float z=K.z-u.y,D=K.x*O/z,X=(p.x-K.y)*D/K.x,fin=1./(1.+pow(D*D*.10/(K.x*O*R.y),2.));vec2 w=vec2(X*.10,D*.20);
    float vent=smoothstep(.40,.66,fbm(vec2(X*.0035+T*.004,D*.011))),o1=(n2(w+vec2(T*.10,T*.42))-.5)*fin,o2=(n2(w*vec2(2.7,2.9)+vec2(-T*.17,T*.8))-.5)*fin,on=(o1+o2*.6)*mix(.45,1.25,vent);
    vec2 m=vec2(u.x+on*.012/a,2.*K.z-u.y);float et=(.006+.05*z)*mix(.6,1.5,vent);vec3 r=vec3(0.);float ty=on*.10*(.15+z);
    for(int i=0;i<4;i++){vec2 q=vec2(m.x,min(m.y+ty+et*(float(i)-.8),.995));r+=texture(fond,vec2(clamp(q.x,.002,.998),max(q.y,K.z+.002))).rgb;}r*=.25;
    vec4 v=texture(miroir,vec2(u.x+on*.010/a,u.y-ty*.5));r=mix(r,v.rgb*.86,v.a*.8);
    float fr=mix(.34,.88,smoothstep(.40,.0,z))-.10*vent*smoothstep(.0,.2,z);vec3 prof=mix(vec3(.035,.14,.19),vec3(.05,.21,.25),smoothstep(.1,.42,z))*(amb*1.15+sun*.18);c=mix(prof,r,fr);
    float l=.018+z*.30+max(0.,A)*.0018,col=exp(-pow((p.x-sx)/l,2.)),fi3=1./(1.+pow(D*D*1.1/(K.x*O*R.y),2.)),o3=n2(vec2(X*.42,D*1.1)+vec2(T*.5,T*1.7))-.5,ec=mix(.34,smoothstep(.12,.40,o3+on*.7)*2.2+.05,fi3);c+=sun*col*ec*.95*Q*smoothstep(-2.,3.,A);
    c=mix(c,brume,.30*smoothstep(.05,.0,z));}
  c=c*(1.-h.a)+h.rgb;c=mix(c,c*c*(3.-2.*c),.22);c*=1.-.09*pow(abs(u.x-.5)*1.8,3.);c+=(h1(gl_FragCoord.xy)-.5)/220.;o=vec4(clamp(c,0.,1.),1.);}`;

/* ---------- Le moteur ---------- */
export function creerCoteau(toile) {
  const gl = toile.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" }); if (!gl) return null;
  let P = null, tampons, mat, principale = null, courant = null, balise = null, saison = -1;
  // Les nuanceurs se compilent en parallèle quand le navigateur le permet : la page reste vive pendant ce temps
  const programme = (s, f) => { const p = gl.createProgram(), n = [[gl.VERTEX_SHADER, s], [gl.FRAGMENT_SHADER, f]].map(([t, c]) => { const n = gl.createShader(t); gl.shaderSource(n, c); gl.compileShader(n); gl.attachShader(p, n); return n; }); gl.linkProgram(p); return { p, n, u: {} }; };
  const verifier = ({ p, n, u }) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n.map((x) => gl.getShaderInfoLog(x)).join(" ") || "liaison refusée"); for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < k; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } };
  const image = (source, repete, bords = gl.LINEAR_MIPMAP_LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, bords); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const vide = (l, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, l, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
  const jeter = (c) => { for (const { t, f } of [c.fond, c.devant, c.miroir, c.sortie].filter(Boolean)) { gl.deleteTexture(t); gl.deleteFramebuffer(f); } gl.deleteFramebuffer(c.f); c.r.forEach((r) => gl.deleteRenderbuffer(r)); };
  // Un atelier de rendu : tampon à quatre échantillons pour des arêtes nettes, puis trois images à plat
  const atelier = (l, h, sortie) => { const c = { l, h, fond: vide(l, h), devant: vide(l, h), miroir: vide(l, h), sortie: sortie && vide(l, h), f: gl.createFramebuffer(), r: [gl.RGBA8, gl.DEPTH_COMPONENT24].map((format) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), format, l, h); return r; }) }; gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c.r[0]); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, c.r[1]); return c; };

  const matieres = (mois) => ({ terre: image(peindreTerre(SAISONS[mois]), true), cartes: image(peindreCartes(SAISONS[mois]), false) });
  async function preparer() {
    P = principale = courant = balise = null; saison = -1; const parallele = gl.getExtension("KHR_parallel_shader_compile"), bake = programme(PLEIN, RELIEF), neufs = { ciel: programme(PLEIN, CIEL), mont: programme(MONT_S, MONT_F), sol: programme(SOL_S, SOL_F), carte: programme(CARTE_S, CARTE_F), eau: programme(PLEIN, EAU) }, tous = [bake, ...Object.values(neufs)];
    if (parallele) while (!gl.isContextLost() && !tous.every((x) => gl.getProgramParameter(x.p, parallele.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 16));
    if (gl.isContextLost()) return false; tous.forEach(verifier);
    const tampon = (d, type = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, d, gl.STATIC_DRAW); return b; }, attribut = (i, n, pas, dec, div) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, pas * 4, dec * 4); if (div) gl.vertexAttribDivisor(i, 1); };
    const t = terrain(), c = cartes(), va = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); return v; }; tampons = { nSol: t.length / 10, nCartes: c.length / 7, vide: va() };
    tampons.sol = va(); tampon(t); attribut(0, 3, 10, 0); attribut(1, 3, 10, 3); attribut(2, 4, 10, 6);
    tampons.cartes = va(); tampon(c); attribut(0, 4, 7, 0, 1); attribut(1, 3, 7, 4, 1);
    const ix = new Uint32Array(511 * 95 * 6); let n = 0; for (let j = 0; j < 95; j++) for (let i = 0; i < 511; i++) { const a = j * 512 + i; ix.set([a, a + 1, a + 512, a + 1, a + 513, a + 512], n); n += 6; } tampons.mont = va(); tampon(ix, gl.ELEMENT_ARRAY_BUFFER); tampons.nMont = n;
    const relief = vide(1536, 384); gl.viewport(0, 0, 1536, 384); gl.useProgram(bake.p); gl.bindVertexArray(tampons.vide); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(relief.f); gl.deleteProgram(bake.p);
    mat = { mur: image(peindreMur(), true), relief: relief.t }; P = neufs; return true;
  }

  const lumiere = ({ haut, azimut }, mois, vue, disque, l, h) => { const d = (-95 + (azimut - 125) * 0.45) * RAD, a = Math.max(haut, 0.5) * RAD; return { R: [l, h], S: [0.1 + (azimut - 125) * 0.0032, vue.hz + (haut > 0 ? 0.56 * (1 - Math.exp(-haut / 24)) : haut / 43)], A: haut, L: [Math.sin(d) * Math.cos(a), Math.sin(a), Math.cos(d) * Math.cos(a)], K: [vue.focale, vue.cx, vue.hz], O: vue.oeil, alpes: vue.alpes || 1, Q: disque, N: SAISONS[mois].neige, feuillu: SAISONS[mois].dens }; };
  const poser = ({ p, u }, vals) => { gl.useProgram(p); let unite = 0; for (const [k, v] of Object.entries(vals)) { if (!u[k]) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[k], unite++); } else if (Array.isArray(v)) gl[`uniform${v.length}f`](u[k], ...v); else gl.uniform1f(u[k], v); } };
  const aplatir = (c, vers) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, c.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, vers.f); gl.blitFramebuffer(0, 0, c.l, c.h, 0, 0, c.l, c.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); };

  function decor(c, u, m) {
    const t = { ...u, ...mat, ...m }; gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.l, c.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthMask(false); poser(P.ciel, t); gl.bindVertexArray(tampons.vide); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    poser(P.mont, t); gl.bindVertexArray(tampons.mont); gl.drawElements(gl.TRIANGLES, tampons.nMont, gl.UNSIGNED_INT, 0); aplatir(c, c.fond);
    const sol = (M) => { gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); poser(P.sol, { ...t, M }); gl.bindVertexArray(tampons.sol); gl.drawArrays(gl.TRIANGLES, 0, tampons.nSol); };
    sol(-1); aplatir(c, c.miroir); sol(1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(tampons.cartes);
    for (const M of u.A > 0 ? [0, 1] : [1]) { poser(P.carte, { ...t, M }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, tampons.nCartes); }
    gl.disable(gl.BLEND); gl.depthMask(true); aplatir(c, c.devant); gl.disable(gl.DEPTH_TEST);
  }
  const finir = (c, u, T, vers) => { gl.bindFramebuffer(gl.FRAMEBUFFER, vers); gl.viewport(0, 0, c.l, c.h); poser(P.eau, { ...u, T, fond: c.fond.t, devant: c.devant.t, miroir: c.miroir.t }); gl.bindVertexArray(tampons.vide); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // Sur un écran étroit, la focale raccourcit et le point de fuite glisse à droite pour garder le lac et les terrasses.
  // Sur un écran large, l'horizon et les Alpes descendent pour laisser le texte d'accueil sur le ciel
  const cadrer = (a) => { const e = lisse(0.55, 1.6, a); return { focale: 0.92 + 0.33 * e, cx: 0.15 * (1 - e), hz: 0.42 - 0.04 * e, oeil: 27, alpes: 1 - 0.18 * e }; };

  // Balise posée derrière un dessin : tant que la carte graphique ne l'a pas atteinte, rien de neuf n'est demandé
  const baliser = () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return f; }, atteinte = (f) => { if (gl.isContextLost()) return true; const e = gl.clientWaitSync(f, 0, 0); if (e === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(f); return true; };
  return {
    preparer,
    occupe() { if (balise && atteinte(balise)) balise = null; return !!balise; },
    // nouveau : la lumière, la saison ou la taille ont changé
    peindre(etat, T, nouveau) {
      const { width: l, height: h } = toile; if (!P || !l || !h || gl.isContextLost()) return;
      if (!principale || principale.l !== l || principale.h !== h) { if (principale) jeter(principale); principale = atelier(l, h); nouveau = true; }
      if (saison !== etat.mois) { if (saison >= 0) { gl.deleteTexture(mat.terre); gl.deleteTexture(mat.cartes); } Object.assign(mat, matieres(etat.mois)); saison = etat.mois; nouveau = true; }
      if (nouveau || !courant) { courant = lumiere(etat.soleil, etat.mois, cadrer(l / h), 1, l, h); decor(principale, courant, {}); }
      finir(principale, courant, T, null); balise = baliser();
    },
    // Une tranche verticale du coteau à un autre mois, rendue hors écran
    ouvrirTranches(l, h) {
      const c = atelier(l, h, true), vue = { focale: 1.3, cx: (-0.36 * l) / h, hz: 0.68, oeil: 37 };
      return {
        async tranche(soleil, mois, x0, x1) {
          if (gl.isContextLost()) return null; const m = matieres(mois), u = lumiere(soleil, mois, vue, 0, l, h), n = x1 - x0, brut = new Uint8Array(n * h * 4), im = new ImageData(n, h), relais = gl.createBuffer(), P = gl.PIXEL_PACK_BUFFER;
          gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, 0, n, h); decor(c, u, m); gl.disable(gl.SCISSOR_TEST); finir(c, u, 7, c.sortie.f); gl.deleteTexture(m.terre); gl.deleteTexture(m.cartes);
          gl.bindBuffer(P, relais); gl.bufferData(P, brut.length, gl.STREAM_READ); gl.readPixels(x0, 0, n, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(P, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          const f = baliser(); while (!atteinte(f)) await new Promise((r) => setTimeout(r, 16)); if (gl.isContextLost()) return null;
          gl.bindBuffer(P, relais); gl.getBufferSubData(P, 0, brut); gl.bindBuffer(P, null); gl.deleteBuffer(relais); for (let y = 0; y < h; y++) im.data.set(brut.subarray((h - 1 - y) * n * 4, (h - y) * n * 4), y * n * 4); return im;
        },
        fermer() { jeter(c); },
      };
    },
  };
}
