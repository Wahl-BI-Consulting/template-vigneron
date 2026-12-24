// Clos du Vallon : soleil réel sur le coteau, conseil d'après le plat, carton de six, visites.
// Rien n'est envoyé ni enregistré.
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
const hm = (m) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, "0")}`;
const MAINTENANT = Date.now(), ZERO = minuit(MAINTENANT), CIEL = leverCoucher(ZERO), minuteReelle = Math.round((MAINTENANT - ZERO) / 6e4);
const MOIS = new Date(MAINTENANT + decalage(MAINTENANT)).getUTCMonth();
// Couleur et densité du feuillage au fil des mois
const FEUILLE = [[0.33, 0.24, 0.17, 0.1], [0.33, 0.24, 0.17, 0.1], [0.36, 0.3, 0.18, 0.14], [0.52, 0.62, 0.26, 0.32], [0.42, 0.58, 0.2, 0.6], [0.3, 0.5, 0.17, 0.85], [0.25, 0.44, 0.15, 1], [0.26, 0.42, 0.14, 1], [0.42, 0.47, 0.14, 0.96], [0.82, 0.58, 0.12, 0.9], [0.62, 0.36, 0.12, 0.42], [0.35, 0.25, 0.17, 0.12]][MOIS];

const etat = { minute: 0, soleil: null };
const abonnes = [];
function regler(minute) { etat.minute = minute; etat.soleil = soleil(ZERO + minute * 6e4); for (const f of abonnes) f(etat); }

/* ---------- Le coteau en WebGL ---------- */
const NUANCEUR = `precision highp float;
uniform vec2 R,S;uniform float A,T,D;uniform vec4 V;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
float crete(float x,float k,float g){float s=0.,a=.58;for(int i=0;i<5;i++){float v=1.-abs(2.*n2(vec2(x*k,g+float(i)*3.7))-1.);s+=a*v*v*(3.-2.*v);k*=2.07;a*=.40;}return s;}
float jour,ors;vec2 so;
vec3 ciel(vec2 p){
  float y=clamp((p.y-.42)/.58,0.,1.);float d=distance(p,so);
  vec3 haut=mix(vec3(.022,.04,.095),vec3(.50,.69,.83),jour),bas=mix(vec3(.07,.10,.19),vec3(.90,.93,.91),jour);
  bas=mix(bas,vec3(1.,.74,.46),ors*(.45+.55*exp(-d*1.6)));haut=mix(haut,vec3(.76,.72,.78),ors*.5);
  vec3 c=mix(bas,haut,pow(y,.62));
  float nu=fbm(vec2(p.x*1.5+T*.004,p.y*7.));nu=smoothstep(.5,.86,nu)*smoothstep(0.,.25,y);
  c=mix(c,mix(vec3(.12,.15,.24),mix(vec3(1.),vec3(1.,.80,.66),ors),jour),nu*.55);
  if(A>-1.5){float hl=(exp(-d*d*260.)*.52+exp(-d*7.)*.44)*smoothstep(-1.5,2.,A);c=mix(c,mix(vec3(1.,.955,.82),vec3(1.,.80,.50),ors),min(hl,.92));c=mix(c,vec3(1.,.995,.93),smoothstep(.028,.025,d));}
  c+=(1.-smoothstep(.0,.35,jour))*step(.9972,h1(floor(p*R.y/2.6)))*y*vec3(.8,.85,1.);
  return c;}
const float LO=.13,HI=.47;
float kE(float a){return 6.4/a;}
float bord(float x,float a){return LO+HI/(1.+exp(-kE(a)*(x-.13*a)))+.006*sin(x*7.);}
// Abscisse le long des murs : les pierres rapetissent avec la distance
float long_(float x,float a){float k=kE(a),b=LO+HI,z=x-.13*a;return z/b-(1.-LO/b)/(LO*k)*log(b+LO*exp(-k*z));}
float maison(vec2 p,vec2 c,float w,out float fen){vec2 q=(p-c)/w;fen=step(abs(abs(q.x)-.45),.14)*step(abs(q.y-.62),.2);float m=step(abs(q.x),1.)*step(0.,q.y)*step(q.y,1.1);float t=step(1.1,q.y)*step(q.y,1.1+.85*(1.-abs(q.x)/1.18));return max(m,t*2.);}
void main(){
  float a=R.x/R.y;vec2 u=gl_FragCoord.xy/R,p=vec2((u.x-.5)*a,u.y);
  jour=smoothstep(-9.,2.5,A);ors=exp(-pow((A-1.5)/6.5,2.));so=vec2((S.x-.5)*a,S.y);
  float H=.42;vec3 sun=mix(vec3(1.,.96,.88),vec3(1.,.62,.32),ors)*smoothstep(-3.,9.,A);vec3 amb=mix(vec3(.10,.14,.24),vec3(.62,.70,.76),jour);
  vec3 c=ciel(p),brume=mix(vec3(.10,.13,.22),mix(vec3(.80,.87,.89),vec3(.98,.76,.58),ors*.8),jour);
  for(int i=0;i<3;i++){float f=float(i);
    float forme=i==0?.075+.115*exp(-pow((p.x+.20*a)*2.1/a,2.)*3.):i==1?.035+.085*smoothstep(-.08*a,-.55*a,p.x):.012+.030*smoothstep(.0,.5*a,p.x);
    float k=1.9+f*1.3,g=f*9.+2.,x=p.x+f*3.7,y=H+forme*crete(x,k,g);
    float dedans=smoothstep(0.,1.5/R.y,y-p.y);
    if(dedans>0.&&p.y>H-.002){float r=(y-p.y)/forme,gl=(crete(x+.012,k,g)-crete(x-.012,k,g))*9.;
      float pli=fbm(vec2(p.x*17.+r*2.2*clamp(gl*2.,-1.,1.),r*2.6+f*8.)),arete=fbm(vec2(p.x*46.-r*5.,r*7.+f));
      float lum=clamp(.5+(gl*sign(so.x-p.x)*-.30+(pli-.5)*1.7+(arete-.5)*.7)*(1.-.35*f),0.,1.);
      vec3 roc=mix(vec3(.21,.27,.31),vec3(.24,.33,.26),f*.5);float neige=smoothstep(.36,.62,1.-r+(pli-.5)*.8+(arete-.5)*.35)*step(f,.5);roc=mix(roc,vec3(.95,.97,1.),neige);
      vec3 m=roc*(amb*.80+sun*lum*.72);m=mix(m,brume,(.52-f*.12)*(.5+.5*smoothstep(.13,.0,p.y-H)));c=mix(c,m,dedans);}}
  if(p.y<H){float z=H-p.y,l=1./(z+.012);vec2 w=vec2(p.x*l*2.2,l*5.);float o=n2(w*vec2(1.,3.)+vec2(T*.10,T*.5))-.5,o2=n2(w*vec2(3.1,8.)+vec2(-T*.16,T*.9))-.5;
    vec2 m=vec2(p.x+o*.02,H+z*.9+abs(o)*.05);vec3 r=ciel(m);float mont=smoothstep(.11,.0,z+o*.03)*.45;r=mix(r,vec3(.24,.32,.36)*(amb+sun*.4),mont);
    float fres=mix(.36,.86,smoothstep(.40,.0,z));vec3 fond=vec3(.05,.17,.23)*(amb*.9+.1);c=mix(fond,r,fres);
    float larg=.02+z*.34+max(0.,A)*.0022;float col=exp(-pow((p.x-so.x)/larg,2.));float ec=smoothstep(.10,.34,o+o2*.8)+.22;c+=sun*col*ec*1.15*smoothstep(-2.,3.,A);}
  float E=bord(p.x,a);
  if(p.y<E+.09){
    float fen;vec3 mur=vec3(.90,.87,.79);
    for(int i=0;i<4;i++){float f=float(i);vec2 q=i==0?vec2(.375,.027):i==1?vec2(.402,.018):i==2?vec2(.350,.015):vec2(.15,.012);float hx=q.x*a;
      float m=maison(p,vec2(hx,bord(hx,a)-.008),q.y,fen);if(m>0.){vec3 k=m>1.5?vec3(.42,.24,.19):mur;c=k*(amb*.72+sun*(p.x<hx+(so.x-hx)*.2?.62:.42));c=mix(c,mix(vec3(.16,.18,.2),vec3(1.,.77,.38),1.-smoothstep(.1,.6,jour)),fen*step(m,1.5));}}}
  if(p.y<E){
    float n=6.,v=p.y/E,rr=pow(v,.84)*n,i=floor(rr),f=fract(rr),px=n*.84*pow(max(v,.02),-.16)/(E*R.y);
    float L=long_(p.x,a),h=.40+.05*sin(i*2.3+L*.5);
    float vers=.45+.55*smoothstep(-1.1*a,.5*a,p.x-so.x);vec3 lm=amb*.52+sun*(.46+.62*vers)*(.8+.45*ors);
    vec2 b=vec2(L*26.+i*13.7,f/h*4.);float rang=floor(b.y);b.x+=h1(vec2(rang,i))*7.;b.x+=.42*sin(b.x*1.9+rang*2.)+.2*sin(b.x*4.3);vec2 g=floor(b),t=fract(b);t.y+=(n2(vec2(b.x*1.3,rang+i*5.))-.5)*.22;
    float net=smoothstep(.34,.12,px*4./h),joint=smoothstep(.02,.16,min(t.x,1.-t.x))*smoothstep(.0,.20,min(t.y,1.-t.y));joint=mix(.78,joint,net);
    vec3 pierre=mix(vec3(.50,.49,.44),vec3(.84,.81,.72),mix(.5,h1(g+i*7.),.35+.65*net));pierre*=mix(.30,1.,joint)*(.80+.40*fbm(b*vec2(2.,2.5)));pierre*=1.+.18*net*(t.y-.5);
    pierre=mix(pierre,vec3(.40,.46,.27),smoothstep(.62,.80,fbm(vec2(L*5.+i*3.,f*5.)))*.5);
    vec3 mur_=pierre*lm*mix(.72,1.,smoothstep(0.,.22,f/h));
    float y=clamp((f-h)/(1.-h),0.,1.),dens=V.a;
    vec3 terre=mix(vec3(.37,.30,.21),vec3(.52,.46,.31),fbm(vec2(L*22.,y*5.+i*5.)));terre=mix(terre,vec3(.34,.41,.17),smoothstep(.40,.72,fbm(vec2(L*9.+i,y*3.)))*.62);
    float rx=L*15.+i*3.1+(y-.5)*(.5+.25*sin(i)),cx=fract(rx)-.5,id=floor(rx),br=fbm(vec2(rx*8.,y*7.+i*11.)),cote=so.x>p.x?1.:-1.;
    vec3 col=terre*(amb*.55+sun*.64);col*=1.-.42*smoothstep(.30,.02,abs(cx+.17*cote))*(.45+.55*dens)*smoothstep(-2.,4.,A);
    float ry=y*3.+h1(vec2(id,i))*.7,cy=fract(ry),jet=h1(vec2(id,floor(ry)+i*9.));float cep=smoothstep(.075,.03,abs(cx+(jet-.5)*.16+(cy-.4)*(jet-.5)*.35))*smoothstep(.02,.10,cy)*smoothstep(.74,.62,cy);cep=max(cep,smoothstep(.10,.03,abs(cy-.62-abs(cx)*.55))*smoothstep(.30,.20,abs(cx))*.75);cep=mix(cep*.0,cep,smoothstep(.36,.14,px*3.));col=mix(col,vec3(.16,.11,.085)*(amb+sun*.6),cep*(1.-.6*dens));
    float haie=smoothstep(.40*(.4+.6*dens)+.10,.16*dens,abs(cx)+(br-.5)*.55)*smoothstep(.13,.42,dens+br*.45)*smoothstep(1.03,.86,y+(br-.5)*.3);
    vec3 fe=V.rgb*mix(.5,1.4,br)*(amb*.60+sun*(.5+.6*smoothstep(-.4,.4,cx*cote)));fe+=V.rgb*sun*ors*.25;col=mix(col,fe,haie*step(.13,dens));
    col*=mix(.62,1.,smoothstep(1.,.86,y));
    col=mix(mur_,col,smoothstep(-px,px,f-h));col*=1.-.30*smoothstep(px*2.4,0.,abs(f-h))*net;
    col=mix(col,brume,smoothstep(.58,.13,E)*.40*(v*.6+.4));
    col*=mix(.80,1.,smoothstep(0.,.22,p.y));
    c=mix(c,col,smoothstep(0.,1.6/R.y,E-p.y));
  }
  c*=1.-.10*pow(abs(u.x-.5)*1.8,3.);c+=(h1(gl_FragCoord.xy+D)-.5)/200.;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.97)),1.);
}`;
{
  const toile = $("#coteau"), scene = $("#haut"), bouton = $("#figer"), gl = toile.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  let u, visible = true, fige = CALME, attente = 0, dernier = 0, t0 = 0, finesse = 1, lentes = 0, dire = () => {};
  const preparer = () => {
    if (!gl) return false; const pr = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, NUANCEUR]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(["R", "S", "A", "T", "D", "V"].map((n) => [n, gl.getUniformLocation(pr, n)])); return true;
  };
  const peindre = (t) => {
    if (!u || !etat.soleil) return; const k = Math.min(devicePixelRatio || 1, innerWidth < 600 ? 1.75 : 1.25) * finesse, l = Math.round(toile.clientWidth * k), h = Math.round(toile.clientHeight * k); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
    const { haut, azimut } = etat.soleil; gl.viewport(0, 0, l, h); gl.uniform2f(u.R, l, h); gl.uniform2f(u.S, 0.5 + (azimut - 180) / 168, 0.42 + haut / (92 + haut * 0.95)); gl.uniform1f(u.A, haut); gl.uniform1f(u.T, t); gl.uniform1f(u.D, 0); gl.uniform4f(u.V, ...FEUILLE); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tourner = (ms) => { attente = 0; const pas = ms - dernier; if (pas > 32) { if (pas > 75 && pas < 900) lentes++; else if (lentes) lentes--; if (lentes > 5) { lentes = 0; if (finesse > 0.5) finesse *= 0.7; else { fige = true; dire(); } } t0 += Math.min(0.1, (ms - dernier) / 1000); dernier = ms; peindre(t0); } if (visible && !fige && !document.hidden) attente = requestAnimationFrame(tourner); };
  const lancer = () => { if (!attente) attente = requestAnimationFrame(tourner); };
  if (preparer()) {
    abonnes.push(lancer); new ResizeObserver(lancer).observe(toile); new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) lancer(); }).observe(toile); document.addEventListener("visibilitychange", lancer);
    toile.addEventListener("webglcontextlost", (e) => { e.preventDefault(); u = null; }); toile.addEventListener("webglcontextrestored", () => { if (preparer()) lancer(); });
    dire = () => { bouton.textContent = fige ? "Animer l’eau" : "Figer l’eau"; }; bouton.removeAttribute("aria-pressed"); dire(); bouton.addEventListener("click", () => { fige = !fige; dire(); lancer(); });
  } else { toile.remove(); bouton.remove(); }
  abonnes.push(({ soleil: s }) => { scene.dataset.ciel = s.haut > -2.4 ? "clair" : "sombre"; });
}

/* ---------- Trois soleils : lumière directe, réflexion de l'eau, chaleur des murs ---------- */
const direct = ({ haut }) => (haut <= 0 ? 0 : 1361 * 0.7 ** ((1 / (Math.sin(haut * RAD) + 0.50572 * (haut + 6.07995) ** -1.6364)) ** 0.678));
const face = (s, pente) => Math.max(0, Math.sin(s.haut * RAD) * Math.cos(pente * RAD) + Math.cos(s.haut * RAD) * Math.sin(pente * RAD) * Math.cos((s.azimut - 180) * RAD));
const eau = (haut) => { if (haut <= 0) return 0; const i = (90 - haut) * RAD, t = Math.asin(Math.sin(i) / 1.333), s = (Math.sin(i - t) / Math.sin(i + t)) ** 2, p = (Math.tan(i - t) / Math.tan(i + t)) ** 2; return (s + p) / 2; };
const MURS = []; { let t = 0; for (let tour = 0; tour < 3; tour++) for (let m = 0; m < 1440; m += 10) { const s = soleil(ZERO + m * 6e4); t += (10 / 300) * (0.03 * direct(s) * face(s, 90) - t); MURS[m / 10] = t; } }
{
  const svg = $("#coupe"), marches = Array.from({ length: 7 }, (_, i) => ({ x: 440 + i * 112, y: 436 - i * 52 })), couleur = `rgb(${FEUILLE.slice(0, 3).map((v) => Math.round(v * 255)).join()})`, HM = 40;
  let sol = `M0 520V436H440`; for (const { x, y } of marches) sol += `V${y - HM}L${x + 112} ${y - 52}`; sol += "V520z";
  const ceps = marches.map(({ x, y }) => [34, 62, 90].map((d) => { const bx = x + d, by = y - HM - (d / 112) * 12; return `<path d="M${bx} ${by}v-24" stroke="#3a2a1e" stroke-width="4"/>${FEUILLE[3] > 0.2 ? `<ellipse cx="${bx}" cy="${by - 26}" rx="${6 + 8 * FEUILLE[3]}" ry="${8 + 10 * FEUILLE[3]}" fill="${couleur}"/>` : `<path d="M${bx} ${by - 22}l-9-9M${bx} ${by - 22}l10-7" stroke="#3a2a1e" stroke-width="3"/>`}`; }).join("")).join("");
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

/* ---------- L'année ---------- */
{ const li = $$("#mois li")[MOIS]; li.classList.add("present"); li.setAttribute("aria-current", "date"); $("#titre-annee").textContent = `En ce mois ${/^[ao]/.test($("h3", li).textContent.toLowerCase()) ? "d’" : "de "}${$("h3", li).textContent.toLowerCase()}, au domaine`; }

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
