// Clos du Vallon : soleil réel sur le coteau, conseil d'après le plat, carton de six, visites.
// Rien n'est envoyé ni enregistré.
import { creerCoteau, SAISONS } from "./coteau.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add("js");
// Au retour arrière, le navigateur ne remet pas d'anciens réglages sous un calcul remis à neuf
for (const c of document.querySelectorAll("form, input:not([autocomplete])")) c.autocomplete = "off";
const el = (nom, attributs = {}, ...enfants) => { const n = Object.assign(document.createElement(nom), attributs); n.append(...enfants); return n; };
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), CALME = matchMedia("(prefers-reduced-motion: reduce)").matches;

const boutonMenu = $(".menu"), nav = $("#navigation");
const basculer = (o) => { nav.classList.toggle("ouvert", o); boutonMenu.setAttribute("aria-expanded", o); };
boutonMenu.addEventListener("click", () => basculer(!nav.classList.contains("ouvert")));
nav.addEventListener("click", (e) => e.target.closest("a") && basculer(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { basculer(false); boutonMenu.focus(); } });

/* ---------- Le soleil à Lavaux ---------- */
const LAT = 46.49, LON = 6.73, RAD = Math.PI / 180, JOUR = 864e5;
function soleil(ms) {
  const j = ms / JOUR + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * j) * RAD, l = (280.459 + 0.98564736 * j + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.436 * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), h = (((18.697374558 + 24.06570982441908 * j) % 24) * 15 + LON) * RAD - ra, f = LAT * RAD;
  return { haut: Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(h)) / RAD, azimut: Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(f) - Math.tan(dec) * Math.cos(f)) / RAD + 180 };
}
// Minuit à l'heure suisse, quel que soit le fuseau du visiteur
const decalage = (ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zurich", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(ms).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 6e4) * 6e4; };
const minuit = (ms) => { const d = decalage(ms); return Math.floor((ms + d) / JOUR) * JOUR - d; };
function leverCoucher(debut) { let lever = 0, coucher = 0; for (let m = 0; m < 1440; m++) { const h = soleil(debut + m * 6e4).haut > -0.833; if (h && !lever) lever = m; if (h) coucher = m; } return { lever, coucher }; }
const hm = (m) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, "0")}`;
// Le jour est compté depuis midi moins douze heures : les nuits de changement d'heure, le soleil garde ainsi l'heure de la montre
const MAINTENANT = Date.now(), ZERO = minuit(minuit(MAINTENANT) + 12 * 36e5), CIEL = leverCoucher(ZERO), minuteReelle = Math.round((MAINTENANT - ZERO) / 6e4);
const MOIS = new Date(MAINTENANT + decalage(MAINTENANT)).getUTCMonth();
const SAISON = SAISONS[MOIS];

const etat = { minute: 0, soleil: null };
const abonnes = [];
function regler(minute) { etat.minute = minute; etat.soleil = soleil(ZERO + minute * 6e4); for (const f of abonnes) f(etat); }

/* ---------- Le coteau en volume ---------- */
let coteau = null, coteauPret = Promise.resolve(false), finesse = 1;
{
  const toile = $("#coteau"), scene = $("#haut"), bouton = $("#figer"); let visible = true, fige = CALME, attente = 0, dernier = 0, t = 0, lentes = 0, nouveau = true, lourd = true, perdu = false;
  coteau = creerCoteau(toile);
  const repli = () => { toile.remove(); bouton.remove(); scene.classList.add("sans-relief"); };
  const preparer = () => coteau.preparer().catch((e) => { console.warn("Coteau sans relief :", e.message); repli(); perdu = true; return false; }), taille = () => { const k = Math.min(devicePixelRatio || 1, innerWidth < 600 ? 1.75 : 1.25) * finesse, l = Math.round(toile.clientWidth * k), h = Math.round(toile.clientHeight * k); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; nouveau = true; } };
  // Une machine lente reçoit une image moins fine, puis une eau immobile
  const tourner = (ms) => {
    attente = 0; if (perdu) return; const pas = ms - dernier;
    if ((pas > 32 || nouveau) && !coteau.occupe()) { if (pas > 75 && pas < 900 && !nouveau && !lourd) lentes++; else if (lentes) lentes--; if (lentes > 8) { lentes = 0; if (finesse > 0.5) finesse *= 0.7; else { fige = true; dire(); } } t += Math.min(0.1, pas / 1000); dernier = ms; taille(); coteau.peindre({ soleil: etat.soleil, mois: MOIS }, t, nouveau); lourd = nouveau; nouveau = false; }
    if (visible && (!fige || nouveau) && !document.hidden) attente = requestAnimationFrame(tourner);
  };
  const lancer = () => { if (!attente) attente = requestAnimationFrame(tourner); }, dire = () => { bouton.textContent = fige ? "Animer l’eau" : "Figer l’eau"; };
  if (coteau) {
    perdu = true; coteauPret = preparer(); coteauPret.then((ok) => { if (ok) { perdu = false; toile.classList.add("pret"); lancer(); } });
    abonnes.push(() => { nouveau = true; lancer(); }); new ResizeObserver(() => { nouveau = true; lancer(); }).observe(toile); new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) lancer(); }).observe(toile); document.addEventListener("visibilitychange", lancer);
    toile.addEventListener("webglcontextlost", (e) => { e.preventDefault(); perdu = true; scene.classList.add("sans-relief"); }); toile.addEventListener("webglcontextrestored", () => { preparer().then((ok) => { if (ok) { perdu = false; nouveau = true; scene.classList.remove("sans-relief"); lancer(); } }); });
    dire(); bouton.addEventListener("click", () => { fige = !fige; dire(); lancer(); });
    abonnes.push(({ soleil: s }) => { scene.dataset.ciel = s.haut > 1 ? "clair" : s.haut > -3.5 ? "crepuscule" : "sombre"; });
  } else repli();
}

/* ---------- Trois soleils : lumière directe, réflexion de l'eau, chaleur des murs ---------- */
const direct = ({ haut }) => (haut <= 0 ? 0 : 1361 * 0.7 ** ((1 / (Math.sin(haut * RAD) + 0.50572 * (haut + 6.07995) ** -1.6364)) ** 0.678));
const face = (s, pente) => Math.max(0, Math.sin(s.haut * RAD) * Math.cos(pente * RAD) + Math.cos(s.haut * RAD) * Math.sin(pente * RAD) * Math.cos((s.azimut - 180) * RAD));
const eau = (haut) => { if (haut <= 0) return 0; const i = (90 - haut) * RAD, t = Math.asin(Math.sin(i) / 1.333), s = (Math.sin(i - t) / Math.sin(i + t)) ** 2, p = (Math.tan(i - t) / Math.tan(i + t)) ** 2; return (s + p) / 2; };
const MURS = []; { let t = 0; for (let tour = 0; tour < 3; tour++) for (let m = 0; m < 1440; m += 10) { const s = soleil(ZERO + m * 6e4); t += (10 / 300) * (0.03 * direct(s) * face(s, 90) - t); MURS[m / 10] = t; } }
{
  const svg = $("#coupe"), marches = Array.from({ length: 7 }, (_, i) => ({ x: 440 + i * 112, y: 436 - i * 52 })), HM = 40, nu = SAISON.dens < 0.1, vert = `rgb(${SAISON.feuille.join()})`, herbe = `rgb(${SAISON.herbe.join()})`;
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`, bruitDe = (n) => { const v = Math.sin(n * 91.7) * 4373.13; return v - Math.floor(v); };
  let sol = "M-9 529V498C150 494 300 470 439 445"; for (const { x, y } of marches) sol += `V${y - HM}L${x + 112} ${y - 52}`; sol += "V529z";
  // Un cep : tronc noueux, puis sarments nus l'hiver ou feuillage à la densité du mois
  const cep = (x, y, g) => `<path d="M${x} ${y + 2}q${g * 3}-8 0-15" stroke-width="4.5"/>${nu ? [-9, -4, 1, 6, 10].map((d) => `<path d="M${x} ${y - 13}q${d * 0.6}-7 ${d}-${SAISON.longs ? 20 : 9}" stroke-width="1.6"/>`).join("") : `<g stroke="none" fill="${vert}">${Array.from({ length: 9 }, (_, q) => `<circle cx="${(x + (bruitDe(x + q) - 0.5) * 20 * (0.5 + SAISON.dens / 2)).toFixed(1)}" cy="${(y - 20 - (bruitDe(x * 2 + q) - 0.5) * 22 * SAISON.dens).toFixed(1)}" r="${(3 + 4.5 * SAISON.dens).toFixed(1)}" opacity="${(0.7 + 0.3 * bruitDe(q)).toFixed(2)}"/>`).join("")}</g>`}`;
  const ceps = `<g fill="none" stroke="#3a2a1e" stroke-linecap="round">${marches.map(({ x, y }) => [40, 67, 94].map((d, k) => cep(x + d, y - HM - (d / 112) * 12, k - 1)).join("")).join("")}</g>`;
  const herbes = marches.map(({ x, y }) => `M${x + 15} ${y - HM - 1.5}L${x + 111} ${y - 52}`).join(""), eboulis = marches.map(({ x, y }) => Array.from({ length: 16 }, (_, q) => `<circle cx="${(x + 21 + bruitDe(x + q * 3) * 13).toFixed(1)}" cy="${(y - HM + 9 + q * 2.4).toFixed(1)}" r="${(2 + bruitDe(q + y) * 2.4).toFixed(1)}"/>`).join("")).join("");
  const strates = Array.from({ length: 13 }, (_, k) => `M300 ${575 - k * 46}q300-34 480-18t460-30`).join("");
  const mur = ({ x, y }, chaud, jour) => Array.from({ length: 5 }, (_, r) => { const c = x + 5 + bruitDe(x + r) * 8, h = y - HM - 4 + r * 9.6; return [[x - 1, c], [c + 1, x + 18]].map(([a, b], q) => { const k = 0.82 + bruitDe(x + r * 7 + q) * 0.3; return `<path d="M${a.toFixed(1)} ${h.toFixed(1)}H${b.toFixed(1)}v8.600H${a.toFixed(1)}z" fill="${mix([158 * k * jour, 152 * k * jour, 134 * k * jour], [226 * k, 112 * k, 50 * k], chaud)}"/>`; }).join(""); }).join("");
  const rayon = (x1, y1, x2, y2, c, o, l) => `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)}L${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="${c}" stroke-width="${l.toFixed(1)}" opacity="${o.toFixed(2)}" stroke-linecap="round"/>`;
  abonnes.push(({ minute, soleil: s }) => {
    const cote = Math.cos((s.azimut - 180) * RAD), profil = s.haut > 0 && cote > 0.02 ? Math.atan2(Math.sin(s.haut * RAD), Math.cos(s.haut * RAD) * cote) : 0, r = eau(s.haut), chaud = MURS[Math.min(143, Math.round(minute / 10))], j = borne((s.haut + 7) / 14, 0, 1), or = Math.exp(-(((s.haut - 1.5) / 9) ** 2)), feu = borne(chaud / 15, 0, 1); let rayons = "", astre = "";
    if (profil) {
      const c = Math.cos(profil), h = Math.sin(profil), t = Math.min(330 / Math.max(c, 0.01), 250 / h); astre = `<circle cx="${(390 - t * c).toFixed(0)}" cy="${(300 - t * h).toFixed(0)}" r="60" fill="url(#halo)"/><circle cx="${(390 - t * c).toFixed(0)}" cy="${(300 - t * h).toFixed(0)}" r="21" fill="#fff6d8"/>`;
      for (const [k, { x, y }] of marches.entries()) { const cx = x + 67, cy = y - HM - 24, L = 1500; if (k % 2 === 0) rayons += rayon(cx - L * c, cy - L * h, cx, cy, "#E9A21A", 0.35 + 0.6 * borne(direct(s) / 800, 0, 1), 3.5); const my = y - 18, x0 = x - (436 - my) / Math.tan(profil); if (x0 < 436) rayons += rayon(x0, 436, x - 2, my, "#2F7EA6", 0.2 + 0.8 * borne(r / 0.45, 0, 1), 1.5 + 5 * r) + rayon(x0 - L * c, 436 - L * h, x0, 436, "#E9A21A", 0.25, 1.6); }
    }
    svg.innerHTML = `<defs><linearGradient id="c-ciel" x2="0" y2="1"><stop offset="0" stop-color="${mix([17, 25, 46], or > 0.4 ? [178, 199, 222] : [152, 194, 224], j)}"/><stop offset=".84" stop-color="${mix([44, 54, 82], or > 0.4 ? [250, 222, 188] : [229, 238, 238], j)}"/></linearGradient><linearGradient id="c-eau" x2="0" y2="1"><stop offset="0" stop-color="${mix([34, 58, 78], [112, 160, 182], j)}"/><stop offset="1" stop-color="${mix([12, 26, 40], [28, 72, 98], j)}"/></linearGradient><radialGradient id="halo"><stop offset=".2" stop-color="#ffe9ad" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9ad" stop-opacity="0"/></radialGradient><radialGradient id="lueur" cx="1" cy=".5" r="1"><stop offset="0" stop-color="#E0662A" stop-opacity="${(0.55 * feu).toFixed(2)}"/><stop offset="1" stop-color="#E0662A" stop-opacity="0"/></radialGradient><clipPath id="c-sol"><path d="${sol}"/></clipPath></defs>
      <path d="M0 0H1200V520H0z" fill="url(#c-ciel)"/>${astre}<path d="M0 436V372l34-16 26 10 40-48 22 20 30-34 34 44 30-14 38 34 44-22 40 30 48 6 54 24V436z" fill="${mix([30, 40, 62], [146, 168, 186], j)}"/>${SAISON.neige < 0.8 ? `<path d="M78 344l22-26 22 20 30-34 27 35-17-6-13 10-14-15-12 14-16-7-12 12zM196 340l18-9 20 17-16-3-9 6zM280 350l16-8 22 16-20-4z" fill="${mix([88, 100, 128], [246, 249, 251], j)}"/>` : ""}
      <path d="M0 436H450V520H0z" fill="url(#c-eau)"/><path d="M0 437H440" stroke="#fff" stroke-width="3" opacity="${(0.18 + r).toFixed(2)}"/>${rayons}
      <path d="${sol}" fill="${mix([44, 42, 38], [150, 137, 108], 0.2 + 0.8 * j)}"/><g clip-path="url(#c-sol)" fill="none"><path d="${strates}" stroke="#000" stroke-width="15" opacity=".07"/><path d="${strates}" stroke="#fff" stroke-width="1.5" opacity=".16"/><path d="${sol}" stroke="${mix([36, 28, 22], [116, 84, 54], 0.2 + 0.8 * j)}" stroke-width="34"/><g fill="${mix([62, 60, 56], [176, 168, 146], 0.2 + 0.8 * j)}">${eboulis}</g></g><path d="${herbes}" stroke="${herbe}" stroke-width="4" opacity="${(0.4 + 0.6 * j).toFixed(2)}"/>
      ${marches.map((m) => `<path d="M${m.x - 58} ${m.y - HM - 22}h60v${HM + 22}h-60z" fill="url(#lueur)"/>${mur(m, feu * 0.8, 0.45 + 0.55 * j)}`).join("")}${ceps}
      <g font-family="Work Sans,sans-serif" font-weight="600" font-size="19" fill="#fff"><text x="118" y="484">Léman, 372 m</text><text x="820" y="486">Molasse</text></g>`;
  });
  abonnes.push(({ minute, soleil: s }) => {
    const r = eau(s.haut), chaud = MURS[Math.min(143, Math.round(minute / 10))];
    const w = Math.round((direct(s) * face(s, 25)) / 10) * 10;
    $("#m-ciel").textContent = w ? `${w} watts par mètre carré de coteau, soleil à ${Math.round(s.haut)}° de hauteur.` : s.haut > 0 ? "Le soleil est levé, mais encore derrière le coteau." : "Le soleil est couché.";
    $("#m-lac").textContent = r ? `L’eau renvoie ${Math.round(r * 100)} % de la lumière reçue${r > 0.2 ? " vers les terrasses." : ", surtout vers le bas du coteau."}` : "L’eau ne renvoie plus que le ciel.";
    $("#m-murs").textContent = chaud >= 0.5 ? `${chaud.toLocaleString("fr-CH", { maximumFractionDigits: 0 })} °C de plus que l’air${s.haut <= 0 && minute > 720 ? ", rendus à la vigne pendant la nuit." : "."}` : "La pierre est à la température de l’air.";
    $("#heure-2-dite").textContent = hm(minute);
  });
}
{
  const a = $("#heure"), b = $("#heure-2"), dit = $("#heure-dite"), min = Math.floor((CIEL.lever - 45) / 5) * 5, max = Math.ceil((CIEL.coucher + 75) / 5) * 5;
  $("#reglage").hidden = $("#reglage-2").hidden = false; for (const c of [a, b]) { c.min = min; c.max = max; }
  // La nuit, la page s'ouvre sur la dernière lumière du jour
  const auSoleil = minuteReelle > CIEL.lever && minuteReelle < CIEL.coucher; let depart = Math.round((auSoleil ? minuteReelle : CIEL.coucher - 100) / 5) * 5, premier = true;
  abonnes.push(({ minute, soleil: s }) => {
    a.value = b.value = minute; const h = Math.round(s.haut), t = `${hm(minute)}, ${h > 0 ? `soleil à ${h}° au-dessus du lac` : "soleil sous l’horizon"}`;
    dit.textContent = premier && auSoleil ? `En ce moment : ${t}` : premier ? `Aujourd’hui à ${t}` : t; for (const c of [a, b]) c.setAttribute("aria-valuetext", t);
  });
  for (const c of [a, b]) c.addEventListener("input", () => { premier = false; regler(+c.value); });
  regler(depart);
  // Page laissée ouverte : l'heure avance tant que le visiteur n'a pas touché au curseur
  if (auSoleil) setInterval(() => { const m = Math.min(max, Math.round((Date.now() - ZERO) / 3e5) * 5); if (!premier || m === etat.minute) return; if (m === max) premier = false; regler(m); }, 30000);
}

/* ---------- Le calendrier : jours fériés vaudois, ouverture du caveau, tournée du facteur ---------- */
const LONG = new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }), COURT = new Intl.DateTimeFormat("fr-CH", { weekday: "short", timeZone: "UTC" }), MC = new Intl.DateTimeFormat("fr-CH", { month: "short", timeZone: "UTC" }), DATE = new Intl.DateTimeFormat("fr-CH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dater = (f, d) => f.format(d).replace(/(^| )1 (?=\p{L})/u, "$11er ");
const jourSuisse = (ms) => Math.floor((ms + decalage(ms)) / JOUR) * JOUR, aujourdhui = new Date(jourSuisse(MAINTENANT)), plus = (n) => new Date(aujourdhui.getTime() + n * JOUR), cle = (d) => d.toISOString().slice(5, 10);
function feries(an) {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  const paques = Date.UTC(an, Math.floor(n / 31) - 1, (n % 31) + 1), jeune = Date.UTC(an, 8, 1 + ((7 - new Date(Date.UTC(an, 8, 1)).getUTCDay()) % 7) + 14) + JOUR;
  return ["01-01", "01-02", "08-01", "12-24", "12-25", "12-26", ...[-2, 1, 39, 50].map((k) => cle(new Date(paques + k * JOUR))), cle(new Date(jeune))];
}
const ferme = (d) => feries(d.getUTCFullYear()).includes(cle(d)), ouvert = (d) => [4, 5, 6].includes(d.getUTCDay()) && !ferme(d);
const prochain = (() => { let i = 1; while (!ouvert(plus(i))) i++; return plus(i); })(), livraison = (() => { let i = 0, n = 0; while (n < 3) { i++; const d = plus(i); if (d.getUTCDay() % 6 && !ferme(d)) n++; } return plus(i); })();

/* ---------- Les vins : millésimes, garde et conseil ---------- */
// Une mise en bouteille au printemps : dès mai, le tarif passe au millésime suivant
const ANNEE = aujourdhui.getUTCFullYear(), TARIF = ANNEE - (MOIS < 4 ? 1 : 0), nb = "\u00a0", carton = [], pluriel = (n, mot) => `${n}${nb}${mot}${n > 1 ? "s" : ""}`;
const vins = new Map($$(".vin").map((li) => { const d = li.dataset, an = TARIF - d.recul, [de, a] = d.garde.split(" ").map((x) => an + +x); return [d.id, { ...d, prix: +d.prix, an, de, a, li, format: d.id === "automne" ? `37,5${nb}cl` : `75${nb}cl`, cepage: $(".cepage", li).textContent }]; }));
const franc = (c) => `CHF${nb}${String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, "’")}.${c % 100 ? String(c % 100).padStart(2, "0") : "–"}`;
const AXE = [TARIF - 3, TARIF + 15], surAxe = (a) => borne(((a - AXE[0]) / (AXE[1] - AXE[0])) * 100, 0, 100), frise = (v) => `<svg viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8H100" stroke="#aab2aa" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="M${surAxe(v.de)} 8H${surAxe(v.a + 1)}" stroke="#6B1233" stroke-width="7" vector-effect="non-scaling-stroke"/><path d="M${surAxe(ANNEE + (MOIS + 0.5) / 12)} 0V16" stroke="#17201B" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`;
for (const v of vins.values()) {
  $(".an", v.li).textContent = v.an; $(`#b-${v.id} .an`).textContent = v.an; $(".garde", v.li).textContent = `À boire de ${v.de} à ${v.a}`; $(".garde", v.li).insertAdjacentHTML("beforeend", frise(v));
  v.bouton = el("button", { type: "button", className: "bouton" }); v.bouton.addEventListener("click", () => ajouter(v.id)); $("div", v.li).append(v.bouton);
}
$("#plats").hidden = false;
$("#plats").addEventListener("change", () => {
  const p = $("[name=plat]:checked"), ok = [...vins.values()].filter((v) => v.plats.split(" ").includes(p.value)); for (const v of vins.values()) { v.li.classList.toggle("hors", !!p.value && !ok.includes(v)); v.li.classList.toggle("avec", ok.includes(v)); }
  $("#conseil").textContent = p.value ? `${p.nextElementSibling.textContent}${nb}: ${ok.map((v) => `${v.nom} à ${v.service}${nb}°C`).join(", ou ")}.` : "";
});

/* ---------- Le carton de six ---------- */
const combien = (id) => carton.filter((c) => c === id).length, resume = () => [...vins.values()].filter((v) => combien(v.id)).map((v) => `${combien(v.id)}${nb}${v.nom}`).join(", ");
const nombre = $("#cartons"), envoi = () => $("[name=remise]:checked").value === "envoi"; for (let i = 1; i <= 10; i++) nombre.append(new Option(i, i));
function dessinCaisse() {
  let b = ""; for (let i = 0; i < 6; i++) { const x = 38 + i * 139, id = carton[i]; b += `<path d="M${x} 38h124v424H${x}z" fill="#6f4b26"/><path d="M${x} 38h124v30H${x}z" fill="#0004"/><path d="M${x} 38h14v424H${x}z" fill="#0002"/>${id ? "" : `<g transform="translate(${x + 62} 250)${i % 2 ? " rotate(180)" : ""}"><path d="M-14 -186h28v72c0 40 27 50 27 100v178a14 14 0 0 1-14 14H-27a14 14 0 0 1-14-14V-14c0-50 27-60 27-100z" fill="none" stroke="#c99a5f" stroke-width="2.5" stroke-dasharray="7 8"/></g>`}`; if (id) { const s = id === "automne" ? 0.78 : 1; b += `<g transform="translate(${x + 62} 250)${i % 2 ? " rotate(180)" : ""} scale(${s})"><use href="#b-${id}" x="-61" y="-204" width="122" height="408"/></g>`; } }
  return `<svg viewBox="0 0 900 500" role="img" aria-label="${carton.length ? `Caisse en bois vue de dessus : ${resume()}` : "Caisse en bois vide, vue de dessus"}"><path d="M4 4h892v492H4z" fill="#c1935b"/><path d="M4 4h892v26H4zM4 470h892v26H4z" fill="#d3a76f"/><path d="M4 4h26v492H4zM870 4h26v492h-26z" fill="#b28248"/><path d="M4 30h892M4 470h892" stroke="#7d5628" stroke-width="2"/><g fill="#5a3b1a"><circle cx="17" cy="17" r="3.4"/><circle cx="883" cy="17" r="3.4"/><circle cx="17" cy="483" r="3.4"/><circle cx="883" cy="483" r="3.4"/></g>${b}<text x="450" y="489" text-anchor="middle" font-family="Source Serif,serif" font-weight="600" font-size="17" fill="#4a2f12">Clos du Vallon</text></svg>`;
}
// Une ligne par vin choisi, avec de quoi en retirer ou en rajouter
const lignes = new Map([...vins.values()].map((v) => { const n = el("b"), moins = el("button", { type: "button", textContent: "−", ariaLabel: `Retirer une bouteille : ${v.nom}` }), encore = el("button", { type: "button", textContent: "+", ariaLabel: `Ajouter une bouteille : ${v.nom}` }), li = el("li", { hidden: true }, el("span", { textContent: `${v.nom} ${v.an}` }), moins, n, encore); moins.addEventListener("click", () => { carton.splice(carton.lastIndexOf(v.id), 1); majCarton(); if (li.hidden) ($("#lignes li:not([hidden]) button") || $("#decouverte")).focus(); }); encore.addEventListener("click", () => ajouter(v.id)); $("#lignes").append(li); return [v.id, { li, n, encore }]; }));
function ajouter(id) { if (carton.length < 6) { carton.push(id); majCarton(); } }
function majCarton() {
  const n = carton.length, plein = n === 6, boites = +nombre.value, total = boites * (carton.reduce((s, c) => s + vins.get(c).prix, 0) + (envoi() ? 1200 : 0)); $("#caisse").innerHTML = dessinCaisse(); $("#recap-carton").hidden = true; $("#lien-dit").textContent = "";
  $("#etat-carton").textContent = !n ? "Le carton attend ses six bouteilles." : plein ? "Le carton est plein." : `Encore ${pluriel(6 - n, "bouteille")} pour fermer le carton.`;
  for (const [id, l] of lignes) { const q = combien(id); l.li.hidden = !q; l.n.textContent = q; l.encore.disabled = plein; }
  $("#rapide").hidden = false; $("#vider").hidden = !n; $("#decouverte").hidden = plein; $("#suite").hidden = !plein; $("#emporter").hidden = !n;
  for (const v of vins.values()) { v.bouton.disabled = plein; const q = combien(v.id); v.bouton.textContent = plein ? (q ? `Carton plein, ${q} ici` : "Carton plein") : q ? `Encore une (${q} au carton)` : "Mettre au carton"; v.bouton.setAttribute("aria-label", `${v.bouton.textContent} : ${v.nom}`); }
  $("#barre").hidden = !n; $("#barre").replaceChildren(el("span", { textContent: `${n} sur 6 dans le carton` }), el("span", { textContent: "Voir le carton" }));
  $("#remise-caveau").textContent = `Retrait au caveau dès ${dater(LONG, prochain)}, gratuit`; $("#remise-envoi").textContent = `Envoi en Suisse, chez vous ${dater(LONG, livraison)}, CHF${nb}12.– par carton`;
  $("#total").replaceChildren(franc(total), el("small", { textContent: `${boites > 1 ? `${boites} cartons, ${boites * 6} bouteilles. ` : ""}TVA de 8,1${nb}% comprise, soit ${franc(Math.round((total * 8.1) / 108.1))}` })); return total;
}
$("#decouverte").addEventListener("click", () => { carton.splice(0, 6, "echo", "echo", "aube", "vallon", "vieilles", "automne"); majCarton(); });
$("#vider").addEventListener("click", () => { carton.length = 0; majCarton(); $("#decouverte").focus(); });
$("#commande").addEventListener("change", (e) => { if (e.target.id === "majeur") { $("#majeur-e").textContent = ""; e.target.removeAttribute("aria-invalid"); $("#recap-carton").hidden = true; } else majCarton(); });
$("#commande").addEventListener("submit", (e) => {
  e.preventDefault(); if (carton.length < 6) return; const m = $("#majeur"); if (!m.checked) { $("#majeur-e").textContent = `La vente est réservée aux personnes de 18${nb}ans et plus. Cochez la case pour confirmer votre âge.`; m.setAttribute("aria-invalid", "true"); m.focus(); return; }
  const r = $("#recap-carton"), total = majCarton(), b = +nombre.value; r.replaceChildren(el("h3", { textContent: "Commande prête" }), el("p", { textContent: `${b > 1 ? `${b} cartons identiques : ` : ""}${resume()}.` }), el("p", { textContent: `${envoi() ? `Envoi, chez vous ${dater(LONG, livraison)}` : `Retrait au caveau dès ${dater(LONG, prochain)}`}. Total : ${franc(total)}.` }), el("p", { textContent: "Démonstration : rien n’est envoyé." })); r.hidden = false; r.focus();
});

/* ---------- Le carton emporté : lien et fiche de cave ---------- */
// Le lien ne porte que des chiffres : un par bouteille (1 à 5, l'ordre des vins), puis le nombre de cartons
const RANG = [...vins.keys()], adresse = () => `${location.href.split("#")[0]}#carton=${carton.map((c) => RANG.indexOf(c) + 1).join("")}x${nombre.value}`;
function lireLien() {
  const m = /^#carton=([1-5]{1,6})x([1-9]|10)$/.exec(location.hash); if (!m) { if (location.hash.startsWith("#carton=")) { $("#carton").scrollIntoView(); majCarton(); $("#etat-carton").textContent = `Ce lien ne correspond à aucun carton. ${carton.length ? $("#etat-carton").textContent : "En voici un vide, à composer."}`; } return; }
  carton.splice(0, 6, ...[...m[1]].map((c) => RANG[c - 1])); nombre.value = m[2]; majCarton(); $("#etat-carton").textContent = `Carton retrouvé grâce au lien. ${$("#etat-carton").textContent}`; $("#carton").scrollIntoView();
}
$("#lier").addEventListener("click", async () => {
  const dit = $("#lien-dit"), a = adresse(); try { await navigator.clipboard.writeText(a); dit.textContent = "Lien copié. Il rouvre cette page avec le même carton."; }
  catch { const c = el("input", { value: a, readOnly: true, ariaLabel: "Lien du carton" }); dit.replaceChildren("Copiez ce lien : ", c); c.focus(); c.select(); }
});
function dresserFiche() {
  const choisis = [...vins.values()].filter((v) => combien(v.id)), ordre = [...choisis].sort((a, b) => a.a - b.a), annees = []; for (let a = Math.ceil(AXE[0] / 3) * 3; a < AXE[1] - 1; a += 3) annees.push(a); const n = carton.length, b = +nombre.value;
  $("#fiche").innerHTML = `<div class="f-tete"><p class="nom">Clos du Vallon</p><p>Route des Terrasses 12, 1099 Mont-sur-Vigne<br>+41 21 000 00 00</p></div>
    <p class="f-titre">Fiche de cave</p><p class="f-sous">${pluriel(n, "bouteille")}${n < 6 ? ` choisie${n > 1 ? "s" : ""} sur six` : ""}, ${dater(DATE, aujourdhui)}</p>
    <div class="f-haut"><div class="f-caisse">${dessinCaisse()}</div><div><p class="f-inter">Dans quel ordre les ouvrir</p><ol>${ordre.map((v) => `<li><b>${v.nom}</b> avant fin ${v.a}</li>`).join("")}</ol><p>Bouteilles couchées, à l’abri de la lumière, dans une cave fraîche, autour de 12${nb}°C.</p></div></div>
    <table><thead><tr><th>Vin</th><th>Service</th><th>À table</th><th class="f-garde">Garde<span class="f-axe">${annees.map((a) => `<i style="left:${surAxe(a)}%">${a}</i>`).join("")}</span></th></tr></thead><tbody>${choisis.map((v) => `<tr><td><b>${combien(v.id)} × ${v.nom} ${v.an}</b>${v.cepage}, ${v.format}</td><td><b>${v.service}${nb}°C</b>${v.avant}</td><td>${v.table}</td><td class="f-garde">${frise(v)}De ${v.de} à ${v.a}</td></tr>`).join("")}</tbody></table>
    <p class="f-inter">À noter au moment d’ouvrir</p><table class="f-notes"><thead><tr><th>Vin</th><th>Ouvert le</th><th>Avec</th><th>Goût, à racheter ou non</th></tr></thead><tbody>${carton.map((c) => vins.get(c)).sort((x, y) => x.a - y.a).map((v) => `<tr><td>${v.nom} ${v.an}</td><td></td><td></td><td></td></tr>`).join("")}</tbody></table>
    <p class="f-pied">${b > 1 ? `Fiche valable pour les ${b} cartons identiques. ` : ""}Le trait noir marque la date d’impression. Vin réservé aux personnes de 18${nb}ans et plus. L’abus d’alcool est dangereux pour la santé.<br>Site de démonstration, domaine fictif, réalisé par Wahl BI Consulting.</p>`;
}
$("#imprimer").addEventListener("click", () => { dresserFiche(); document.documentElement.classList.add("imprime"); print(); });
// La fiche reste prête jusqu'au geste suivant : certains téléphones annoncent la fin de l'impression trop tôt
for (const g of ["pointerdown", "keydown"]) addEventListener(g, () => document.documentElement.classList.remove("imprime"), true);
new IntersectionObserver(([e]) => $("#barre").classList.toggle("ici", e.isIntersecting)).observe($("#carton"));
majCarton(); lireLien(); addEventListener("hashchange", lireLien);
// Page retrouvée un autre jour : elle se recharge pour donner les bonnes dates, et le lien garde le carton
document.addEventListener("visibilitychange", () => { if (document.hidden || jourSuisse(Date.now()) === aujourdhui.getTime()) return; if (carton.length) history.replaceState(null, "", adresse()); location.reload(); });

/* ---------- L'année : une tranche du coteau par mois, et le travail du mois choisi ---------- */
{
  const section = $("#annee"), lignes = $$("#mois li"), choix = $("#choix-mois"), jourDe = (m) => minuit(Date.UTC(new Date(ZERO + 12 * 36e5).getUTCFullYear(), m, 15, 12)); // le 15 de chaque mois
  const montrer = (m) => lignes.forEach((li, i) => li.classList.toggle("choisi", i === m));
  lignes[MOIS].setAttribute("aria-current", "date");
  if (coteau) {
    const HEURE = 14.5 * 60, etroit = innerWidth < 700, rangs = etroit ? 2 : 1, toile = $("#saisons"), x = toile.getContext("2d");
    lignes.forEach((li, m) => {
      const { lever, coucher } = leverCoucher(minuit(jourDe(m) + 12 * 36e5)), midi = Math.round(soleil(minuit(jourDe(m) + 12 * 36e5) + ((lever + coucher) / 2) * 6e4).haut), nom = $("h3", li).textContent;
      $("p", li).after(el("p", { className: "lumiere", textContent: `Au milieu du mois, le soleil se lève vers ${hm(lever)}, monte jusqu’à ${midi}° au-dessus de l’horizon et se couche vers ${hm(coucher)}.` }));
      const b = el("input", { type: "radio", name: "mois", value: m, checked: m === MOIS }); b.setAttribute("aria-label", nom); choix.append(el("label", {}, b, el("span", { textContent: ["Janv.", "Févr.", "Mars", "Avril", "Mai", "Juin", "Juill.", "Août", "Sept.", "Oct.", "Nov.", "Déc."][m], ariaHidden: "true" })));
    });
    choix.addEventListener("change", (e) => montrer(+e.target.value)); $("#frise").hidden = false; section.classList.add("vivante"); montrer(MOIS);
    // Les tranches se dessinent une à une quand la section approche, sans figer la page
    const veille = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return; veille.disconnect(); const k = Math.min(devicePixelRatio || 1, 1.5) * finesse, pas = Math.round((toile.clientWidth * k * rangs) / 12), h = Math.round((toile.clientHeight * k) / rangs); toile.width = (pas * 12) / rangs; toile.height = h * rangs;
      const vue = coteau.ouvrirTranches(pas * 12, h); for (let n = 0; n < 12; n++) { const m = (MOIS + n) % 12, im = await vue.tranche(soleil(jourDe(m) + HEURE * 6e4), m, m * pas, (m + 1) * pas); if (im) x.putImageData(im, (m % (12 / rangs)) * pas, Math.floor((m * rangs) / 12) * h); }
      vue.fermer();
    }, { rootMargin: "700px" }); coteauPret.then((ok) => { if (ok) veille.observe(toile); else { $("#frise").hidden = true; section.classList.remove("vivante"); } });
  }
}

/* ---------- Les visites : heures d'ouverture, et retour de balade avant le coucher du soleil ---------- */
{
  const f = $("#visite"), dates = []; f.hidden = false; for (let i = 1; dates.length < 6; i++) if (ouvert(plus(i))) dates.push(plus(i));
  $("#jours").innerHTML = dates.map((d, i) => `<label><input type="radio" name="jour" value="${i}" ${i ? "" : "checked"} aria-label="${dater(LONG, d)}"><span aria-hidden="true">${COURT.format(d)}<b>${d.getUTCDate()}</b>${MC.format(d)}</span></label>`).join("");
  const choix = () => ({ balade: $("[name=formule]:checked").value === "balade", d: dates[+$("[name=jour]:checked").value] }), pers = $("#personnes");
  const complet = (d, h) => ((d.getUTCDate() * 7 + h * 5 + d.getUTCMonth()) % 5) === 0;
  const majHeures = () => {
    const { balade, d } = choix(), [de, a] = d.getUTCDay() === 6 ? [10, 17] : [16, 19], coucher = leverCoucher(minuit(d.getTime() + 12 * 36e5)).coucher; let premier = true, reste = 0;
    const h = Array.from({ length: a - de }, (_, k) => de + k).filter((x) => !balade || (x + 2 <= a && (x + 2) * 60 <= coucher));
    $("#heures").innerHTML = h.map((x) => { const c = complet(d, x), on = !c && premier; if (on) premier = false; if (!c) reste++; return `<label><input type="radio" name="heure" value="${x}" ${c ? "disabled" : ""} ${on ? "checked" : ""} aria-label="${x} h${c ? ", complet" : ""}"><span aria-hidden="true">${x} h</span></label>`; }).join("");
    $(".heures").hidden = !h.length; $("#etat-visite").textContent = h.length && !reste ? "Ce jour est complet." : balade ? (h.length ? `Le soleil se couche à ${hm(coucher)} : dernier départ à ${h.at(-1)} h.` : `Le soleil se couche à ${hm(coucher)}, trop tôt pour une balade ce jour-là. Le samedi convient mieux.`) : `${reste} ${reste > 1 ? "créneaux libres" : "créneau libre"} ce jour-là.`;
    $("button[type=submit]", f).disabled = !reste;
  };
  // Fichier d'agenda fabriqué dans la page, heures données en temps universel
  const agenda = (balade, d, h) => {
    const debut = minuit(d.getTime() + 12 * 36e5) + h * 36e5, z = (t) => `${new Date(t).toISOString().replace(/[-:]|\.\d+/g, "")}`, propre = (t) => t.replace(/[\\,;]/g, "\\$&"), titre = balade ? "Balade et dégustation au Clos du Vallon" : "Dégustation au Clos du Vallon", n = +pers.value;
    const lignes = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Clos du Vallon//Visites//FR", "BEGIN:VEVENT", `UID:${z(debut)}-${n}@clos-du-vallon.example`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(debut)}`, `DTEND:${z(debut + (balade ? 120 : 45) * 6e4)}`, `SUMMARY:${propre(titre)}`, `LOCATION:${propre("Route des Terrasses 12, 1099 Mont-sur-Vigne")}`, `DESCRIPTION:${propre(`${pluriel(n, "personne")}, ${franc(majPrix())} à régler au caveau. ${balade ? "Chaussures de marche conseillées. " : ""}Site de démonstration : aucune place n’est réservée.`)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${propre(titre)}`, "TRIGGER:-PT3H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
    const plier = (l) => l.replace(/.{60}(?=.)/gu, "$&\r\n "), lien = el("a", { className: "bouton clair fichier", textContent: "Ajouter à l’agenda", download: `clos-du-vallon-${d.toISOString().slice(0, 10)}.ics`, href: URL.createObjectURL(new Blob([lignes.map(plier).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" })) }); return lien;
  };
  const majPersonnes = () => { const { balade } = choix(), avant = +pers.value || 2; pers.replaceChildren(); for (let i = balade ? 4 : 1; i <= 12; i++) pers.append(new Option(`${i} ${i > 1 ? "personnes" : "personne"}`, i)); pers.value = Math.max(balade ? 4 : 1, avant); majPrix(); };
  const majPrix = () => { const { balade } = choix(), n = +pers.value, t = n * (balade ? 4500 : 2000); $("#prix-visite").textContent = `${franc(t)} pour ${n} ${n > 1 ? "personnes" : "personne"}`; return t; };
  const premierJourLibre = () => { for (const i of $$("[name=jour]")) { i.checked = true; majHeures(); if (!$("button[type=submit]", f).disabled) return; } };
  f.addEventListener("change", (e) => { $("#recap-visite").hidden = true; if (e.target.name === "formule") { majPersonnes(); premierJourLibre(); } if (e.target.name === "jour") majHeures(); if (e.target === pers) majPrix(); });
  const nom = $("#nom"), refuser = (t) => { $("#nom-e").textContent = t; if (t) nom.setAttribute("aria-invalid", "true"); else nom.removeAttribute("aria-invalid"); }; nom.addEventListener("input", () => nom.value.trim().length > 1 && refuser(""));
  f.addEventListener("submit", (e) => {
    e.preventDefault(); if (nom.value.trim().length < 2) { refuser("Indiquez le nom de la réservation."); nom.focus(); return; } const { balade, d } = choix(), r = $("#recap-visite");
    r.replaceChildren(el("h3", { textContent: "Réservation prête" }), el("p", { textContent: `${balade ? "Balade et dégustation" : "Dégustation"}, ${dater(LONG, d)} à ${$("[name=heure]:checked").value} h, ${pers.value} ${+pers.value > 1 ? "personnes" : "personne"}. À régler au caveau : ${franc(majPrix())}.` }), el("p", { textContent: `Nom : ${nom.value.trim()}` }), el("p", { textContent: "Démonstration : rien n’est envoyé." }), agenda(balade, d, +$("[name=heure]:checked").value)); r.hidden = false; r.focus();
  });
  majPersonnes(); premierJourLibre();
}
