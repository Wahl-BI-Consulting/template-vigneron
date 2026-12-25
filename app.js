// Clos du Vallon : soleil réel sur le coteau, conseil d'après le plat, carton de six, visites.
// Rien n'est envoyé ni enregistré.
import { creerCoteau, SAISONS } from "./coteau.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add("js");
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
const MAINTENANT = Date.now(), ZERO = minuit(MAINTENANT), CIEL = leverCoucher(ZERO), minuteReelle = Math.round((MAINTENANT - ZERO) / 6e4);
const MOIS = new Date(MAINTENANT + decalage(MAINTENANT)).getUTCMonth();
const SAISON = SAISONS[MOIS];

const etat = { minute: 0, soleil: null };
const abonnes = [];
function regler(minute) { etat.minute = minute; etat.soleil = soleil(ZERO + minute * 6e4); for (const f of abonnes) f(etat); }

/* ---------- Le coteau en volume ---------- */
let coteau = null;
{
  const toile = $("#coteau"), scene = $("#haut"), bouton = $("#figer"); let visible = true, fige = CALME, attente = 0, dernier = 0, t = 0, finesse = 1, lentes = 0, nouveau = true, perdu = false;
  try { coteau = creerCoteau(toile); } catch (e) { console.warn("Coteau sans relief :", e.message); }
  const taille = () => { const k = Math.min(devicePixelRatio || 1, innerWidth < 600 ? 1.75 : 1.25) * finesse, l = Math.round(toile.clientWidth * k), h = Math.round(toile.clientHeight * k); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; nouveau = true; } };
  // Une machine lente reçoit une image moins fine, puis une eau immobile
  const tourner = (ms) => {
    attente = 0; if (perdu) return; const pas = ms - dernier;
    if (pas > 32 || nouveau) { if (pas > 75 && pas < 900 && !nouveau) lentes++; else if (lentes) lentes--; if (lentes > 5) { lentes = 0; if (finesse > 0.5) finesse *= 0.7; else { fige = true; dire(); } } t += Math.min(0.1, pas / 1000); dernier = ms; taille(); coteau.peindre({ soleil: etat.soleil, mois: MOIS }, t, nouveau); nouveau = false; }
    if (visible && !fige && !document.hidden) attente = requestAnimationFrame(tourner);
  };
  const lancer = () => { if (!attente) attente = requestAnimationFrame(tourner); }, dire = () => { bouton.textContent = fige ? "Animer l’eau" : "Figer l’eau"; };
  if (coteau) {
    abonnes.push(() => { nouveau = true; lancer(); }); new ResizeObserver(() => { nouveau = true; lancer(); }).observe(toile); new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) lancer(); }).observe(toile); document.addEventListener("visibilitychange", lancer);
    toile.addEventListener("webglcontextlost", (e) => { e.preventDefault(); perdu = true; scene.classList.add("sans-relief"); }); toile.addEventListener("webglcontextrestored", () => { coteau.preparer(); perdu = false; nouveau = true; scene.classList.remove("sans-relief"); lancer(); });
    dire(); bouton.addEventListener("click", () => { fige = !fige; dire(); lancer(); });
    abonnes.push(({ soleil: s }) => { scene.dataset.ciel = s.haut > -2.4 ? "clair" : "sombre"; });
  } else { toile.remove(); bouton.remove(); scene.classList.add("sans-relief"); }
}

/* ---------- Trois soleils : lumière directe, réflexion de l'eau, chaleur des murs ---------- */
const direct = ({ haut }) => (haut <= 0 ? 0 : 1361 * 0.7 ** ((1 / (Math.sin(haut * RAD) + 0.50572 * (haut + 6.07995) ** -1.6364)) ** 0.678));
const face = (s, pente) => Math.max(0, Math.sin(s.haut * RAD) * Math.cos(pente * RAD) + Math.cos(s.haut * RAD) * Math.sin(pente * RAD) * Math.cos((s.azimut - 180) * RAD));
const eau = (haut) => { if (haut <= 0) return 0; const i = (90 - haut) * RAD, t = Math.asin(Math.sin(i) / 1.333), s = (Math.sin(i - t) / Math.sin(i + t)) ** 2, p = (Math.tan(i - t) / Math.tan(i + t)) ** 2; return (s + p) / 2; };
const MURS = []; { let t = 0; for (let tour = 0; tour < 3; tour++) for (let m = 0; m < 1440; m += 10) { const s = soleil(ZERO + m * 6e4); t += (10 / 300) * (0.03 * direct(s) * face(s, 90) - t); MURS[m / 10] = t; } }
{
  const svg = $("#coupe"), marches = Array.from({ length: 7 }, (_, i) => ({ x: 440 + i * 112, y: 436 - i * 52 })), couleur = `rgb(${SAISON.feuille.join()})`, HM = 40;
  let sol = `M0 520V436H440`; for (const { x, y } of marches) sol += `V${y - HM}L${x + 112} ${y - 52}`; sol += "V520z";
  const ceps = marches.map(({ x, y }) => [34, 62, 90].map((d) => { const bx = x + d, by = y - HM - (d / 112) * 12; return `<path d="M${bx} ${by}v-24" stroke="#3a2a1e" stroke-width="4"/>${SAISON.dens > 0.2 ? `<ellipse cx="${bx}" cy="${by - 26}" rx="${6 + 8 * SAISON.dens}" ry="${8 + 10 * SAISON.dens}" fill="${couleur}"/>` : `<path d="M${bx} ${by - 22}l-9-9M${bx} ${by - 22}l10-7" stroke="#3a2a1e" stroke-width="3"/>`}`; }).join("")).join("");
  const rayon = (x1, y1, x2, y2, c, o, l) => `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)}L${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="${c}" stroke-width="${l}" opacity="${o.toFixed(2)}" stroke-linecap="round"/>`;
  abonnes.push(({ minute, soleil: s }) => {
    const cote = Math.cos((s.azimut - 180) * RAD), profil = s.haut > 0 && cote > 0.02 ? Math.atan2(Math.sin(s.haut * RAD), Math.cos(s.haut * RAD) * cote) : 0, r = eau(s.haut), chaud = MURS[Math.min(143, Math.round(minute / 10))], j = borne((s.haut + 7) / 14, 0, 1), or = Math.exp(-(((s.haut - 1.5) / 7) ** 2)); let rayons = "";
    if (profil) for (const [k, { x, y }] of marches.entries()) { const cx = x + 62, cy = y - HM - 20, L = 1500; if (k % 2 === 0) rayons += rayon(cx - L * Math.cos(profil), cy - L * Math.sin(profil), cx, cy, "#E9A21A", 0.35 + 0.65 * borne(direct(s) / 800, 0, 1), 4); const my = y - 18, x0 = x - (436 - my) / Math.tan(profil); if (x0 < 436) rayons += rayon(x0, 436, x, my, "#2F7EA6", 0.18 + 0.82 * borne(r / 0.45, 0, 1), 1.5 + 5 * r) + rayon(x0 - L * Math.cos(profil), 436 - L * Math.sin(profil), x0, 436, "#E9A21A", 0.22, 2); }
    const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`, ciel = mix([26, 36, 58], or > 0.3 ? [247, 226, 200] : [214, 228, 234], j), pierre = mix([150, 154, 144], [214, 96, 38], borne(chaud / 13, 0, 1));
    svg.innerHTML = `<defs><radialGradient id="lueur" cx="1" cy=".5" r="1"><stop offset="0" stop-color="#E0662A" stop-opacity="${(0.75 * borne(chaud / 11, 0, 1)).toFixed(2)}"/><stop offset="1" stop-color="#E0662A" stop-opacity="0"/></radialGradient><clipPath id="cadre"><path d="M0 0H1200V520H0z"/></clipPath></defs><g clip-path="url(#cadre)"><path d="M0 0H1200V520H0z" fill="${ciel}"/>${rayons}<path d="M0 436H442V520H0z" fill="${mix([22, 42, 58], [96, 146, 170], j)}"/><path d="M0 437H440" stroke="#fff" stroke-width="3" opacity="${(0.15 + r).toFixed(2)}"/><path d="${sol}" fill="${mix([38, 38, 34], [128, 116, 88], 0.25 + 0.75 * j)}" transform="translate(0 0)"/><path d="M0 438H439V520H0z" fill="${mix([22, 42, 58], [96, 146, 170], j)}"/>${marches.map(({ x, y }) => `<path d="M${x - 52} ${y - HM - 14}h54v${HM + 14}h-54z" fill="url(#lueur)"/><path d="M${x} ${y - HM}h15v${HM + 3}h-15z" fill="${pierre}"/><path d="M${x} ${y - 27}h15M${x} ${y - 13}h15" stroke="#0004" stroke-width="2"/>`).join("")}${ceps}</g>`;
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
}

/* ---------- Les vins : garde, conseil et carton ---------- */
const vins = new Map($$(".vin").map((li) => [li.dataset.id, { ...li.dataset, prix: +li.dataset.prix, li }])), carton = [], ANNEE = new Date(MAINTENANT).getFullYear();
const franc = (c) => `CHF ${Math.floor(c / 100)}.${c % 100 ? String(c % 100).padStart(2, "0") : "–"}`;
for (const v of vins.values()) {
  const x = (a) => ((a - 2023) / 20) * 100; $(".garde", v.li).insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8H100" stroke="#aab2aa" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="M${x(+v.de)} 8H${x(+v.a)}" stroke="#6B1233" stroke-width="7" vector-effect="non-scaling-stroke"/><path d="M${x(ANNEE + 0.5)} 0V16" stroke="#17201B" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`);
  v.bouton = el("button", { type: "button", className: "bouton", textContent: "Mettre au carton" }); v.bouton.setAttribute("aria-label", `Mettre au carton : ${v.nom}`); v.bouton.addEventListener("click", () => { if (carton.length < 6) { carton.push(v.id); fermer(); majCarton(); } }); $("div", v.li).append(v.bouton);
}
$("#plats").hidden = false;
$("#plats").addEventListener("change", () => {
  const p = $("[name=plat]:checked"), ok = [...vins.values()].filter((v) => v.plats.split(" ").includes(p.value)); for (const v of vins.values()) { v.li.classList.toggle("hors", !!p.value && !ok.includes(v)); v.li.classList.toggle("avec", ok.includes(v)); }
  $("#conseil").textContent = p.value ? `${p.nextElementSibling.textContent} : ${ok.map((v) => `${v.nom} à ${v.service} °C`).join(", ou ")}.` : "";
});
function dessinerCaisse() {
  let b = ""; for (let i = 0; i < 6; i++) { const x = 38 + i * 139, id = carton[i]; b += `<path d="M${x} 38h124v424H${x}z" fill="#6f4b26"/><path d="M${x} 38h124v30H${x}z" fill="#0004"/><path d="M${x} 38h14v424H${x}z" fill="#0002"/>${id ? "" : `<g transform="translate(${x + 62} 250)${i % 2 ? " rotate(180)" : ""}"><path d="M-14 -186h28v72c0 40 27 50 27 100v178a14 14 0 0 1-14 14H-27a14 14 0 0 1-14-14V-14c0-50 27-60 27-100z" fill="none" stroke="#c99a5f" stroke-width="2.5" stroke-dasharray="7 8"/></g>`}`; if (id) { const s = id === "automne" ? 0.78 : 1; b += `<g transform="translate(${x + 62} 250)${i % 2 ? " rotate(180)" : ""} scale(${s})"><use href="#b-${id}" x="-61" y="-204" width="122" height="408"/></g>`; } }
  $("#caisse").innerHTML = `<svg viewBox="0 0 900 500" role="img" aria-label="${carton.length ? `Caisse en bois vue de dessus : ${resume()}` : "Caisse en bois vide, vue de dessus"}"><path d="M4 4h892v492H4z" fill="#c1935b"/><path d="M4 4h892v26H4zM4 470h892v26H4z" fill="#d3a76f"/><path d="M4 4h26v492H4zM870 4h26v492h-26z" fill="#b28248"/><path d="M4 30h892M4 470h892" stroke="#7d5628" stroke-width="2"/><g fill="#5a3b1a"><circle cx="17" cy="17" r="3.4"/><circle cx="883" cy="17" r="3.4"/><circle cx="17" cy="483" r="3.4"/><circle cx="883" cy="483" r="3.4"/></g>${b}<text x="450" y="489" text-anchor="middle" font-family="Source Serif,serif" font-weight="600" font-size="17" fill="#4a2f12">Clos du Vallon</text></svg>`;
}
const resume = () => [...vins.values()].map((v) => [carton.filter((c) => c === v.id).length, v.nom]).filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(", ");
const LONG = new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }), COURT = new Intl.DateTimeFormat("fr-CH", { weekday: "short", timeZone: "UTC" }), MC = new Intl.DateTimeFormat("fr-CH", { month: "short", timeZone: "UTC" });
const aujourdhui = new Date(ZERO + decalage(MAINTENANT)), plus = (n) => new Date(aujourdhui.getTime() + n * JOUR), cle = (d) => d.toISOString().slice(5, 10), FERMES = ["12-24", "12-25", "12-26", "01-01", "01-02"];
const ouvert = (d) => [4, 5, 6].includes(d.getUTCDay()) && !FERMES.includes(cle(d));
const prochain = (() => { let i = 1; while (!ouvert(plus(i))) i++; return plus(i); })(), livraison = (() => { let i = 0, n = 0; while (n < 3) { i++; const d = plus(i); if (d.getUTCDay() % 6 && !FERMES.includes(cle(d))) n++; } return plus(i); })();
$("#remise-caveau").textContent = `Retrait au caveau dès ${LONG.format(prochain)}, gratuit`; $("#remise-envoi").textContent = `Envoi en Suisse, chez vous ${LONG.format(livraison)}, CHF 12.–`;
const fermer = () => { $("#recap-carton").hidden = true; };
function majCarton() {
  const n = carton.length, plein = n === 6, somme = carton.reduce((s, c) => s + vins.get(c).prix, 0), envoi = $("[name=remise]:checked").value === "envoi", total = somme + (envoi ? 1200 : 0); dessinerCaisse();
  $("#etat-carton").textContent = n ? `${resume()}.${plein ? " Le carton est plein." : ` Encore ${6 - n} ${6 - n > 1 ? "bouteilles" : "bouteille"} pour le fermer.`}` : "Le carton attend ses six bouteilles.";
  $("#rapide").hidden = false; $("#vider").hidden = !n; $("#decouverte").hidden = plein; $("#suite").hidden = !plein; for (const v of vins.values()) { v.bouton.disabled = plein; const q = carton.filter((c) => c === v.id).length; v.bouton.textContent = plein ? (q ? `Carton plein, ${q} ici` : "Carton plein") : q ? `Encore une (${q} au carton)` : "Mettre au carton"; v.bouton.setAttribute("aria-label", `${v.bouton.textContent} : ${v.nom}`); }
  $("#barre").hidden = !n; $("#barre").replaceChildren(el("span", { textContent: `${n} sur 6 dans le carton` }), el("span", { textContent: "Voir le carton" }));
  $("#total").replaceChildren(franc(total), el("small", { textContent: `TVA de 8,1 % comprise, soit CHF ${((total * 8.1) / 108.1 / 100).toFixed(2)}` })); return total;
}
$("#decouverte").addEventListener("click", () => { carton.splice(0, 6, "echo", "echo", "aube", "vallon", "vieilles", "automne"); fermer(); majCarton(); });
$("#vider").addEventListener("click", () => { carton.length = 0; fermer(); majCarton(); $("#decouverte").focus(); });
$("#commande").addEventListener("change", majCarton); $("#majeur").addEventListener("change", () => { $("#majeur-e").textContent = ""; });
$("#commande").addEventListener("submit", (e) => {
  e.preventDefault(); if (carton.length < 6) return; if (!$("#majeur").checked) { $("#majeur-e").textContent = "La vente est réservée aux personnes de 18 ans et plus."; $("#majeur").focus(); return; }
  const r = $("#recap-carton"), envoi = $("[name=remise]:checked").value === "envoi"; r.replaceChildren(el("h3", { textContent: "Commande prête" }), el("p", { textContent: `${resume()}.` }), el("p", { textContent: `${envoi ? `Envoi, chez vous ${LONG.format(livraison)}` : `Retrait au caveau dès ${LONG.format(prochain)}`}. Total : ${franc(majCarton())}.` }), el("p", { textContent: "Démonstration : rien n’est envoyé." })); r.hidden = false; r.focus();
});
majCarton();

/* ---------- L'année : une tranche du coteau par mois, et le travail du mois choisi ---------- */
{
  const section = $("#annee"), lignes = $$("#mois li"), choix = $("#choix-mois"), jourDe = (m) => ZERO + Math.round((m - MOIS) * 30.44) * JOUR;
  const montrer = (m) => lignes.forEach((li, i) => li.classList.toggle("choisi", i === m));
  lignes[MOIS].setAttribute("aria-current", "date");
  if (coteau) {
    const HEURE = 14.5 * 60, etroit = innerWidth < 700, rangs = etroit ? 2 : 1, toile = $("#saisons"), x = toile.getContext("2d");
    lignes.forEach((li, m) => {
      const { lever, coucher } = leverCoucher(minuit(jourDe(m) + 12 * 36e5)), midi = Math.round(soleil(minuit(jourDe(m) + 12 * 36e5) + ((lever + coucher) / 2) * 6e4).haut), nom = $("h3", li).textContent;
      $("p", li).after(el("p", { className: "lumiere", textContent: `Au milieu du mois, le soleil se lève vers ${hm(lever)}, monte à ${midi}° et se couche vers ${hm(coucher)}.` }));
      const b = el("input", { type: "radio", name: "mois", value: m, checked: m === MOIS }); b.setAttribute("aria-label", nom); choix.append(el("label", {}, b, el("span", { textContent: ["Janv.", "Févr.", "Mars", "Avril", "Mai", "Juin", "Juill.", "Août", "Sept.", "Oct.", "Nov.", "Déc."][m], ariaHidden: "true" })));
    });
    choix.addEventListener("change", (e) => montrer(+e.target.value)); $("#frise").hidden = false; section.classList.add("vivante"); montrer(MOIS);
    // Les tranches se dessinent une à une quand la section approche, sans figer la page
    const veille = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; veille.disconnect(); const k = Math.min(devicePixelRatio || 1, 1.5), pas = Math.round((toile.clientWidth * k * rangs) / 12), h = Math.round((toile.clientHeight * k) / rangs); toile.width = (pas * 12) / rangs; toile.height = h * rangs;
      const vue = coteau.ouvrirTranches(pas * 12, h); let n = 0; const suite = () => { const m = (MOIS + n) % 12, im = vue.tranche(soleil(jourDe(m) + HEURE * 6e4), m, m * pas, (m + 1) * pas); if (im) x.putImageData(im, (m % (12 / rangs)) * pas, Math.floor((m * rangs) / 12) * h); if (++n < 12) setTimeout(suite, 30); else vue.fermer(); }; suite();
    }, { rootMargin: "700px" }); veille.observe(toile);
  }
}

/* ---------- Les visites : heures d'ouverture, et retour de balade avant le coucher du soleil ---------- */
{
  const f = $("#visite"), dates = []; f.hidden = false; for (let i = 1; dates.length < 6; i++) if (ouvert(plus(i))) dates.push(plus(i));
  $("#jours").innerHTML = dates.map((d, i) => `<label><input type="radio" name="jour" value="${i}" ${i ? "" : "checked"} aria-label="${LONG.format(d)}"><span aria-hidden="true">${COURT.format(d)}<b>${d.getUTCDate()}</b>${MC.format(d)}</span></label>`).join("");
  const choix = () => ({ balade: $("[name=formule]:checked").value === "balade", d: dates[+$("[name=jour]:checked").value] }), pers = $("#personnes");
  const complet = (d, h) => ((d.getUTCDate() * 7 + h * 5 + d.getUTCMonth()) % 5) === 0;
  const majHeures = () => {
    const { balade, d } = choix(), [de, a] = d.getUTCDay() === 6 ? [10, 17] : [16, 19], coucher = leverCoucher(minuit(d.getTime() + 12 * 36e5)).coucher; let premier = true, reste = 0;
    const h = Array.from({ length: a - de }, (_, k) => de + k).filter((x) => !balade || (x + 2 <= a && (x + 2) * 60 <= coucher));
    $("#heures").innerHTML = h.map((x) => { const c = complet(d, x), on = !c && premier; if (on) premier = false; if (!c) reste++; return `<label><input type="radio" name="heure" value="${x}" ${c ? "disabled" : ""} ${on ? "checked" : ""} aria-label="${x} h${c ? ", complet" : ""}"><span aria-hidden="true">${x} h</span></label>`; }).join("");
    $(".heures").hidden = !h.length; $("#etat-visite").textContent = balade ? (h.length ? `Le soleil se couche à ${hm(coucher)} : dernier départ à ${h.at(-1)} h.` : `Le soleil se couche à ${hm(coucher)}, trop tôt pour une balade ce jour-là. Le samedi convient mieux.`) : reste ? `${reste} ${reste > 1 ? "créneaux libres" : "créneau libre"} ce jour-là.` : "Ce jour est complet.";
    $("button[type=submit]", f).disabled = !reste;
  };
  const majPersonnes = () => { const { balade } = choix(), avant = +pers.value || 2; pers.replaceChildren(); for (let i = balade ? 4 : 1; i <= 12; i++) pers.append(new Option(`${i} ${i > 1 ? "personnes" : "personne"}`, i)); pers.value = Math.max(balade ? 4 : 1, avant); majPrix(); };
  const majPrix = () => { const { balade } = choix(), n = +pers.value, t = n * (balade ? 4500 : 2000); $("#prix-visite").textContent = `${franc(t)} pour ${n} ${n > 1 ? "personnes" : "personne"}`; return t; };
  const premierJourLibre = () => { for (const i of $$("[name=jour]")) { i.checked = true; majHeures(); if (!$("button[type=submit]", f).disabled) return; } };
  f.addEventListener("change", (e) => { $("#recap-visite").hidden = true; if (e.target.name === "formule") { majPersonnes(); premierJourLibre(); } if (e.target.name === "jour") majHeures(); if (e.target === pers) majPrix(); });
  const nom = $("#nom"), refuser = (t) => { $("#nom-e").textContent = t; if (t) nom.setAttribute("aria-invalid", "true"); else nom.removeAttribute("aria-invalid"); }; nom.addEventListener("input", () => nom.value.trim().length > 1 && refuser(""));
  f.addEventListener("submit", (e) => {
    e.preventDefault(); if (nom.value.trim().length < 2) { refuser("Indiquez le nom de la réservation."); nom.focus(); return; } const { balade, d } = choix(), r = $("#recap-visite");
    r.replaceChildren(el("h3", { textContent: "Réservation prête" }), el("p", { textContent: `${balade ? "Balade et dégustation" : "Dégustation"}, ${LONG.format(d)} à ${$("[name=heure]:checked").value} h, ${pers.value} ${+pers.value > 1 ? "personnes" : "personne"}. À régler au caveau : ${franc(majPrix())}.` }), el("p", { textContent: `Nom : ${nom.value.trim()}` }), el("p", { textContent: "Démonstration : rien n’est envoyé." })); r.hidden = false; r.focus();
  });
  majPersonnes(); premierJourLibre();
}
