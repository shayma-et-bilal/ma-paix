/* Qamary : une lune écrite avec 34 000 « je t'aime », qui éclate et devient son visage.
   Chaque mot est un objet 3D à part entière. La carte de la Lune et la photo ne servent qu'à colorier les lettres.
   Les textes se règlent dans contenu.js. Pour figer le film à un instant : index.html#t=20 */
(function () {
  "use strict";
  var C = window.CADEAU || {}, Q = C.qamary, LANGUES = C.portrait.langues, NL = LANGUES.length;
  function $(id) { return document.getElementById(id); }

  var toile = $("ciel");
  var gl = toile.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) { location.replace("portrait.html"); return; }            // très vieux téléphone : version simple

  /* ---------- Réglages ---------- */
  var N = 34000;
  var RAYON = 0.62, RAYON_FOND = 0.8, CENTRE_FOND = [0.03, 0.2, -0.55];
  var DENSITE = 1.32, ESPACE = 0.24;                                 // corps / interligne, blanc entre deux mots (en em)
  var LP = 12 / 7;                                                   // largeur de la photo dans la scène (hauteur : 2)
  var SOURIRE = [-0.108, -0.232], LON0 = 0.12, LAT0 = 0.05;          // son sourire ; le premier mot sur la lune
  var ETALE = 2.2;                                                   // secondes entre son sourire et le bord du portrait
  var Z0 = 0.1;                                                      // profondeur moyenne de son visage
  var NOM_BOITE = [0, -0.765, 1.5, 0.65625];                         // « Qamary » en or : centre, largeur, hauteur
  // Les moments du film tombent sur les basses du son (107,35 à la minute)
  var T = { envol: 1.31, premier: 5.78, vague: 10.26, pleine: 14.73, boum: 19.2, sourire: 21.43, couleur: 23.67, derriere: 25.91, nom: 28.14, fin: 29.4 };
  var PHRASES = [[1.55, 5.2], [6.3, 9.9], [15.25, 18.95], [21.9, 26.7]];
  var doux = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fige = /#t=([\d.]+)/.exec(location.hash); fige = fige ? +fige[1] : null;

  function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function lisse(p) { p = borne(p, 0, 1); return p * p * (3 - 2 * p); }
  function soyeux(p) { p = borne(p, 0, 1); return p * p * p * (p * (p * 6 - 15) + 10); }
  function part(t, a, b) { return borne((t - a) / (b - a), 0, 1); }
  function nombre(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "\u202F"); }
  function toile2d(l, h) { var c = document.createElement("canvas"); c.width = l; c.height = h; return c; }
  function hasardDe(g) { return function () { g = (g + 0x6D2B79F5) | 0; var t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- Shaders ---------- */
  var ENTETE = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n";
  // Tout ce qui la concerne : sa silhouette, ses couleurs, et le moment où chaque zone de son visage apparaît
  var ELLE = `
uniform sampler2D tRelief, tPhoto; uniform vec2 uSourire; uniform float uBoum, uCouleur, uLustre, uRim;
vec2 surPhoto(vec2 p) { return vec2(p.x / ${LP.toFixed(6)} + .5, .5 - p.y * .5); }
float silhouette(vec2 p) {
  vec2 uv = surPhoto(p); if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  return textureLod(tRelief, vec2(uv.x, clamp(uv.y, .002, .996) * .5), 0.).r;
}
float fondu(vec2 p) { vec2 uv = surPhoto(p); return smoothstep(.0, .22, uv.x) * (1. - smoothstep(.70, .97, uv.y)); }
float presence(vec2 p) {
  float d = min(1., length((p - uSourire) * vec2(1., 1.15)) / 1.35);
  return silhouette(p) * fondu(p) * smoothstep(1.35, 2.2, uBoum - ${ETALE.toFixed(2)} * pow(d, .8));
}
vec3 teint(vec2 p) {
  float neuf = uBoum - ${ETALE.toFixed(2)} * pow(min(1., length((p - uSourire) * vec2(1., 1.15)) / 1.35), .8) - 1.7;
  vec3 ph = textureLod(tPhoto, surPhoto(p), 0.).rgb; float l = dot(ph, vec3(.3, .59, .11)), ray = distance(p, uSourire);
  ph *= .84 + .22 * l; l = dot(ph, vec3(.3, .59, .11));
  vec3 c = mix(l * vec3(1.02, 1.12, 1.30) * (1. + .22 * exp(-max(0., neuf) * 1.3)), max(vec3(0.), mix(vec3(l), ph, 1.12)) * 1.06, 1. - smoothstep(uCouleur - .4, uCouleur, ray));
  float an = (ray - uCouleur + .1) / .09; c += vec3(1., .72, .38) * exp(-an * an) * .55 * (.3 + l) * step(.01, uCouleur) * step(uCouleur, 2.4);
  float li = (dot(p, vec2(.8, .6)) - uLustre) / .13; c *= 1. + .22 * exp(-li * li);
  vec2 g = vec2(silhouette(p + vec2(.014, 0.)) - silhouette(p - vec2(.014, 0.)), silhouette(p + vec2(0., .014)) - silhouette(p - vec2(0., .014)));
  return c + vec3(.78, .84, 1.) * min(1., length(g)) * uRim * smoothstep(-.7, .2, p.y);   // la lune éclaire le contour du voile
}
`;
  var LUNE = `
uniform sampler2D tLune;
vec3 carte(vec3 n, float lod) { return textureLod(tLune, vec2(atan(n.x, n.z) / 6.2831853 + .5, .5 - asin(clamp(n.y, -1., 1.)) / 3.1415927), lod).rgb; }
vec3 disque(vec2 p, float rot) {
  float z = sqrt(max(0., 1. - dot(p, p))), c = cos(rot), s = sin(rot);
  vec3 l = carte(vec3(p.x * c - z * s, p.y, z * c + p.x * s), .4); l = mix(vec3(dot(l, vec3(.33))), l, .4);
  return (l * vec3(.93, .98, 1.07) * 1.22 + vec3(.13, .15, .20)) * (.78 + .22 * z);
}
`;
  var VS_MOTS = ENTETE + `
layout(location=0) in vec2 aCoin;
layout(location=1) in vec4 aImage;   // sa place dans l'image : x, y, étirement, corps
layout(location=2) in vec4 aLune;    // sa place sur la lune : longitude, latitude, étirement, instant où il s'allume
layout(location=3) in vec4 aVol;     // départ vers l'image, durée du vol, relief
layout(location=4) in vec4 aHasard;
layout(location=5) in vec2 aInfo;    // langue, famille (0 elle, 1 lune derrière elle, 2 son nom, 3 étoiles)
uniform mat4 uVP; uniform vec3 uOeil, uSoleil, uCentre;
uniform vec4 uMots[${NL}]; uniform vec2 uAtlas;
uniform float uFondA, uRm, uT, uAmb, uBoum, uRot, uRayon, uEch, uCorps, uDist, uJour, uTerre;
uniform vec4 uTouches[5], uDoigt;
out vec2 vUV, vLL, vCoin; out vec3 vPlan, vOcc; out vec4 vEtat, vLum, vH; flat out int vFam;
vec3 tourne(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
void main() {
  int lg = int(aInfo.x + .5), fam = int(aInfo.y + .5);
  vec4 m = uMots[lg]; vec2 em = (m.zw - m.xy) * uAtlas;
  vUV = vec2(mix(m.x, m.z, aCoin.x + .5), mix(m.w, m.y, aCoin.y + .5)); vCoin = aCoin;
  // 1. Posé sur la lune
  float lon = aLune.x + uRot, lat = aLune.y, cla = cos(lat), R = uRayon * uEch;
  vec3 n = vec3(cla * sin(lon), sin(lat), cla * cos(lon));
  vec3 est = vec3(cos(lon), 0., -sin(lon)), nord = cross(n, est);
  vec2 tL = em * uCorps * vec2(aLune.z, 1.);
  vLL = vec2((aLune.x + aCoin.x * tL.x / (uRayon * cla)) / 6.2831853 + .5, .5 - (lat + aCoin.y * tL.y / uRayon) / 3.1415927);
  tL *= uEch;
  // 2. L'explosion, puis une galaxie de mots
  float s = max(0., uBoum - aHasard.y * .14), parti = smoothstep(0., .2, s);
  vec3 pX = n * R + normalize(n + (aHasard.xzw - .5) * .8) * mix(.2, 2.1, aHasard.w) * (1. - exp(-3. * s));
  float rg = .08 + 1.7 * pow(aHasard.w, .8), ec = aHasard.z - .5;
  float ag = floor(aHasard.x * 2.) * 3.1415927 + 2.5 * log(rg + .14) + ec * abs(ec) * 4.6 / (.55 + rg) - 1.15 * s / (.7 + rg);
  vec3 axeG = vec3(-.70, .42, .58), g1 = normalize(vec3(.42, .70, 0.)), g2 = cross(axeG, g1);
  vec3 pG = rg * (cos(ag) * g1 + sin(ag) * g2) + axeG * (aHasard.y - .5) * (.06 + .42 * exp(-rg * 3.));
  if (fam > 0) pG.z -= .75;                                          // la galaxie reste derrière elle
  vec3 pE = mix(pX, pG, smoothstep(.12, 1.2, s));
  // 3. Sa place dans l'image
  float q = clamp((uBoum - aVol.x) / aVol.y, 0., 1.), e = q * q * q * (q * (q * 6. - 15.) + 10.);
  vec3 pT = vec3(aImage.xy, aVol.z); vec2 tI = em * aImage.w * vec2(aImage.z, 1.);
  vPlan = vec3(aImage.xy + aCoin * tI, aVol.z);
  if (fam == 0 || fam == 2) { float k = 1. - aVol.z / uDist; pT.xy *= k; tI *= k; }   // vu de face, le relief ne déforme pas la photo
  if (fam == 1) pT += uCentre;
  if (fam == 3) pT.xy += .03 * sin(vec2(.13, .11) * uAmb + aHasard.xy * 6.28);
  vec3 d = pT - pE; float arc = sin(3.1415927 * e) * parti;
  vec3 p = mix(pE, pT, e) + arc * (vec3(-d.y, d.x, 0.) * (aHasard.x - .3) * .45 + vec3(0., 0., (fam == 0 || fam == 2) ? aHasard.z * .4 : 0.));
  float vol = parti * (1. - e);
  vec2 t = mix(tL, tI, e) * (1. - vol * .42 * smoothstep(.2, 1., s) + vol * 3.4 * pow(aHasard.z, 18.));
  vec3 dx = normalize(mix(est, vec3(1., 0., 0.), e) + vec3(0., 0., 1e-3)), dy = normalize(mix(nord, vec3(0., 1., 0.), e) + vec3(1e-3, 0., 0.));
  vec3 axe = normalize(aHasard.zxy - .5 + vec3(1e-3)); float an = (aHasard.y - .5) * 11. * (1. - exp(-s * .8)) * (1. - e);
  // 4. Sous son doigt
  float dore = 0.;
  if (e > .99 && fam != 3) {
    for (int j = 0; j < 5; j++) {
      vec4 u = uTouches[j]; if (u.w <= 0.) continue;
      vec2 v = aImage.xy - u.xy; float l = length(v) + 1e-4, f = (l - u.z * .8) / (.05 + u.z * .05), g = exp(-f * f - u.z * 2.) * u.w;
      p.xy += v / l * g * .035; p.z += g * .20; dore += g * 1.5;
    }
    vec2 v = aImage.xy - uDoigt.xy; float l = length(v) + 1e-4, g = exp(-l * l / (uDoigt.w * uDoigt.w)) * uDoigt.z;
    dore += g * (.12 + .35 * pow(aHasard.w, 7.));                    // une lumière d'or sous le doigt, son visage reste intact
  }
  dx = tourne(dx, axe, an); dy = tourne(dy, axe, an);
  vec3 P = p + dx * (aCoin.x * t.x) + dy * (aCoin.y * t.y);
  // Lumière sur la lune
  float jour = smoothstep(-.03, .36, dot(n, uSoleil)) * uJour;
  float age = uT - aLune.w, allume = smoothstep(0., .16, age), eclair = age > 0. ? exp(-age * 2.3) : 0.;
  float face = dot(n, normalize(uOeil - n * R));
  float bord = mix(smoothstep(0., .15, face), 1., parti) * mix(1., smoothstep(.12, .75, distance(P, uOeil)), parti);
  if (fam == 3) { vec2 f = uOeil.xy + (P.xy - uOeil.xy) * (uOeil.z - uCentre.z) / max(.05, uOeil.z - P.z) - uCentre.xy; bord *= 1. - uFondA * e * (1. - smoothstep(uRm * .98, uRm * 1.01, length(f))); }
  vLum = vec4(max(uTerre, max(jour, allume)), eclair, bord, dore);
  vEtat = vec4(parti, e, vol, s); vH = aHasard; vFam = fam;
  // Ce qu'il y a d'elle devant ce mot, vu de la caméra
  float k0 = 1. - ${Z0.toFixed(3)} / uDist;
  vOcc.xy = (uOeil.xy + (P.xy - uOeil.xy) * (uOeil.z - ${Z0.toFixed(3)}) / max(.05, uOeil.z - P.z)) / k0;
  vOcc.z = parti * (1. - smoothstep(-.02, .14, P.z)) * (fam == 0 ? 1. - smoothstep(.5, .9, e) : 1.);
  gl_Position = bord < .004 ? vec4(2., 2., 2., 1.) : uVP * vec4(P, 1.);
}`;
  var FS_MOTS = ENTETE + ELLE + LUNE + `
in vec2 vUV, vLL, vCoin; in vec3 vPlan, vOcc; in vec4 vEtat, vLum, vH; flat in int vFam;
uniform sampler2D tMots, tNom; uniform vec2 uAtlasPx; uniform vec4 uNomBoite;
uniform float uAmb, uNom, uRotFond, uRm, uFlash, uGain, uPx;
out vec4 o;
void main() {
  vec2 fw = fwidth(vUV) * uAtlasPx, dp = vCoin / max(fwidth(vCoin), vec2(1e-5)); float tx = max(fw.x, fw.y), petit = smoothstep(2., 16., tx);
  float a = texture(tMots, vUV, mix(-.4, -1.1, petit)).r;
  a = mix(smoothstep(.26, .74, a), min(1., a * 1.75), petit);
  float parti = vEtat.x, e = vEtat.y, s = vEtat.w, vi = smoothstep(.72, 1., e);
  if (vFam == 3) {                                                   // de loin une étoile, de près un « je t'aime »
    float pe = smoothstep(2.5, 7., tx), r = min(uPx * (.55 + 1.2 * pow(vH.w, 4.)), .26 / max(fwidth(vCoin.y), 1e-5));
    a = mix(a, max(a * (1. - pe * mix(.965, 1., smoothstep(6., 12., tx))), exp(-dot(dp, dp) / (r * r)) * pe), vi);
  }
  vec3 alb = texture(tLune, vLL).rgb;
  if (a < .006) discard;
  // Sur la lune : argent, bleu nuit dans l'ombre, or à l'instant où le mot s'écrit
  vec3 c = mix(alb * vec3(.36, .52, 1.), alb * vec3(1.05, 1.02, .98) + .05, smoothstep(.05, .6, vLum.x)) * vLum.x * uGain * (1. + 1.1 * step(.5, vLum.x) * pow(.501 + .499 * sin(uAmb * (.8 + vH.y) + vH.w * 90.), 24.));
  c += vec3(1.9, 1.32, .62) * vLum.y * (.5 + alb * .8) + vec3(1.2, .95, .6) * uFlash;
  // En vol : cœur d'or, bras d'argent
  float rg = .08 + 1.7 * pow(vH.w, .8);
  vec3 cv = mix(vec3(1., .74, .40), vec3(.58, .73, 1.), smoothstep(.2, 1.0, rg)); cv = mix(vec3(1.05, .74, .42), cv, smoothstep(.15, 1.1, s));
  cv *= (.34 + .95 * pow(.501 + .499 * sin(uAmb * (3. + vH.z * 5.) + vH.w * 50.), 3.)) * (1. + .5 * exp(-s * 4.));
  c = mix(c, cv, parti); float al = vLum.z, plein = mix(1., .4, parti);
  if (vOcc.z > 0.) al *= 1. - presence(vOcc.xy) * vOcc.z;
  // Dans l'image
  if (e > .5) {
    vec3 ci; float mi = 1.;
    if (vFam == 0) { ci = teint(vPlan.xy) * 1.10; mi = silhouette(vPlan.xy) * fondu(vPlan.xy); }
    else if (vFam == 1) { vec2 p = vPlan.xy / uRm; ci = disque(p, uRotFond); mi = 1. - smoothstep(.975, 1., dot(p, p)); }
    else if (vFam == 2) {
      vec2 uv = (vPlan.xy - uNomBoite.xy) / uNomBoite.zw + .5; uv.y = 1. - uv.y; mi = textureLod(tNom, uv, 0.).r;
      float li = (vPlan.x - uLustre * .9) / .10;
      ci = mix(vec3(1., .94, .74), vec3(1., .75, .37), smoothstep(.25, .8, uv.y)) * (1.10 + 1.1 * exp(-li * li) + 1.6 * uNom);
    } else {
      float sc = pow(.501 + .499 * sin(uAmb * (.5 + vH.y * 1.6) + vH.x * 60.), 2.);
      ci = mix(vec3(1., .86, .62), vec3(.78, .87, 1.), vH.z) * (.45 + 1.1 * sc) * (.10 + 1.9 * pow(vH.w, 6.));
    }
    ci += vec3(1.25, 1., .62) * vLum.w;
    c = mix(c, ci, vi); al *= mix(1., mi, vi); plein = mix(plein, vFam == 3 ? 0. : 1., vi);   // une étoile éclaire, elle n'assombrit jamais le ciel
  }
  a *= al; if (a < .004) discard;
  o = vec4(c * a, a * plein);
}`;
  var VS_PLEIN = ENTETE + `out vec2 vN; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vN = p * 2. - 1.; gl_Position = vec4(vN, 0., 1.); }`;
  var FS_NEBULEUSE = ENTETE + `
in vec2 vN; out vec4 o;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * b(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
void main() {
  vec2 p = vN * 2.4; float w = fb(p * 1.1 + 7.), v = fb(p * 1.6 + w * 2.4);
  float bande = exp(-pow((vN.x * .62 + vN.y * .78 + (w - .5) * .55) / .38, 2.));
  o = vec4(pow(v, 2.2) * (.35 + bande), pow(fb(p * 2.3 + v * 1.7 + 20.), 3.) * bande * 1.6, bande * fb(p * 7.) , 1.);
}`;
  var FS_CIEL = ENTETE + ELLE + LUNE + `
in vec2 vN; out vec4 o;
uniform sampler2D tNeb; uniform vec3 uOeil, uDroite, uHaut, uAvant, uSoleil, uPremier; uniform vec2 uTan, uDecale; uniform mat3 uPlan;
uniform vec4 uHalo, uOnde, uMet[2], uFond, uGal; uniform float uAspect, uRayon, uEch, uCorpsLune, uGraine, uRot, uJour, uTerre, uVague, uSous, uFlash, uFondA, uRotFond, uSousElle;
float grain(vec2 p) { p = fract(p * vec2(443.897, 441.423) + uGraine); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 q = vN - uDecale; vec3 dir = normalize(uAvant + uDroite * q.x * uTan.x + uHaut * q.y * uTan.y);
  vec3 neb = texture(tNeb, dir.xy / (1. + abs(dir.z)) * .5 + .5).rgb;
  vec3 c = mix(vec3(.010, .013, .040), vec3(.020, .027, .082), smoothstep(-1., 1., -vN.y));
  c += neb.r * vec3(.046, .064, .165) + neb.g * vec3(.165, .085, .150) + neb.b * vec3(.020, .022, .040);
  vec2 asp = vec2(uAspect, 1.);
  // Étoiles filantes
  for (int i = 0; i < 2; i++) {
    vec4 m = uMet[i]; if (m.w <= 0.) continue;
    vec2 v = (vN - m.xy) * asp, u = vec2(cos(m.z), sin(m.z)); float x = dot(v, u), y = dot(v, vec2(-u.y, u.x));
    float queue = x < 0. ? exp(x * 5.) * step(-.9, x) : exp(-x * x * 9000.);
    c += vec3(.85, .92, 1.) * queue * exp(-y * y * 60000. * (1. - .6 * clamp(-x, 0., 1.))) * m.w * 1.5;
  }
  // Halo de lune
  float d = length((vN - uHalo.xy) * asp), h = max(0., d - uHalo.z);
  c += uHalo.w * (vec3(.60, .68, .92) * exp(-h * 9.) * .30 + vec3(.23, .29, .56) * exp(-h * 2.6) * .24);
  // Cœur de la galaxie
  float dg = length((vN - uGal.xy) * asp) / uGal.z; c += uGal.w * (vec3(1., .70, .38) * exp(-dg * dg * 22.) * .42 + vec3(.95, .55, .45) * exp(-dg * dg * 5.) * .12 + vec3(.30, .40, .85) * exp(-dg * dg * 1.2) * .13);
  // La lune, sous les mots
  float R = uRayon * uEch, b = dot(uOeil, dir), dis = b * b - dot(uOeil, uOeil) + R * R, bord = max(.0008, fwidth(dis) * 1.5);
  float corps = b < 0. ? smoothstep(-bord, bord, dis) * uCorpsLune : 0.;
  if (corps > 0.) {
    vec3 n = normalize(uOeil + dir * (-b - sqrt(max(0., dis)))); float cr = cos(uRot), sr = sin(uRot);
    vec3 m = vec3(n.x * cr - n.z * sr, n.y, n.z * cr + n.x * sr), alb = carte(m, .8);
    float jour = smoothstep(-.03, .36, dot(n, uSoleil)) * uJour, allume = 1. - smoothstep(uVague - .16, uVague + .02, acos(clamp(dot(m, uPremier), -1., 1.)));
    vec3 sol = vec3(.010, .013, .034) + alb * uSous * (vec3(.42, .54, 1.) * uTerre + vec3(1.05, 1.02, .98) * max(jour, allume)) + vec3(1.1, .85, .5) * uFlash * .5;
    c = mix(c, sol, corps);
  }
  if (uFondA > 0. && dir.z < 0.) {
    vec2 f = (uOeil.xy + dir.xy * (uFond.z - uOeil.z) / dir.z - uFond.xy) / uFond.w; float r = length(f);
    if (r < 1.) c = mix(c, disque(f, uRotFond) * .54, (1. - smoothstep(.985, 1., r)) * uFondA);
  }
  // Onde de choc
  float r = (d - uOnde.x) / uOnde.y; c += vec3(1., .86, .66) * exp(-r * r) * uOnde.z + vec3(1., .78, .50) * uOnde.w * exp(-d * 2.6);
  // Elle, sous les mots : la même photo, en veilleuse
  vec3 pl = uPlan * vec3(vN, 1.); vec2 p = pl.xy / pl.z; float mq = presence(p);
  if (mq > 0.) c = mix(c, teint(p) * uSousElle, mq);
  o = vec4(max(vec3(0.), c + (grain(gl_FragCoord.xy) - .5) / 190.), 1.);
}`;
  var VS_ETOILES = ENTETE + ELLE + `
layout(location=0) in vec4 aEtoile; layout(location=1) in vec4 aEclat;
uniform mat4 uVP; uniform vec3 uOeil; uniform vec4 uFond; uniform float uAmb, uPx, uRayon, uCorpsLune, uFondA, uFile; out vec3 vC;
void main() {
  vec3 dir = aEtoile.xyz; gl_Position = uVP * vec4(uOeil + dir * 50., 1.);
  float b = dot(uOeil, dir), dis = b * b - dot(uOeil, uOeil) + uRayon * uRayon, vu = 1.;
  if (b < 0. && dis > 0.) vu = 1. - uCorpsLune;
  if (dir.z < 0.) {
    vu *= 1. - presence(uOeil.xy - dir.xy * uOeil.z / dir.z);
    vec2 f = uOeil.xy + dir.xy * (uFond.z - uOeil.z) / dir.z - uFond.xy; if (length(f) < uFond.w) vu *= 1. - uFondA;
  }
  float sc = .62 + .38 * sin(uAmb * aEclat.y + aEclat.x * 6.28);
  vC = mix(vec3(1., .85, .68), vec3(.74, .85, 1.), aEclat.z) * aEtoile.w * sc * vu * (1. + uFile);
  gl_PointSize = max(1.6, (1.1 + aEtoile.w * 2.4) * uPx);
}`;
  var FS_ETOILES = ENTETE + `in vec3 vC; out vec4 o; void main() { vec2 p = gl_PointCoord * 2. - 1.; float d = dot(p, p); o = vec4(vC * max(0., exp(-d * 4.5) - .011), 0.); }`;
  var FS_BAISSE = ENTETE + `
in vec2 vN; out vec4 o; uniform sampler2D tSrc; uniform vec2 uPas; uniform float uSeuil;
void main() {
  vec2 u = vN * .5 + .5; vec3 c = texture(tSrc, u).rgb * 4.;
  c += texture(tSrc, u + uPas).rgb + texture(tSrc, u - uPas).rgb + texture(tSrc, u + vec2(uPas.x, -uPas.y)).rgb + texture(tSrc, u + vec2(-uPas.x, uPas.y)).rgb;
  c /= 8.; if (uSeuil > 0.) { float m = max(c.r, max(c.g, c.b)); c = min(c, vec3(4.)) * smoothstep(uSeuil, uSeuil + .55, m); }
  o = vec4(c, 1.);
}`;
  var FS_MONTE = ENTETE + `
in vec2 vN; out vec4 o; uniform sampler2D tSrc; uniform vec2 uPas; uniform float uForce;
void main() {
  vec2 u = vN * .5 + .5, p = uPas; vec3 c = (texture(tSrc, u + vec2(-p.x * 2., 0.)).rgb + texture(tSrc, u + vec2(p.x * 2., 0.)).rgb + texture(tSrc, u + vec2(0., p.y * 2.)).rgb + texture(tSrc, u + vec2(0., -p.y * 2.)).rgb);
  c += 2. * (texture(tSrc, u + p).rgb + texture(tSrc, u - p).rgb + texture(tSrc, u + vec2(p.x, -p.y)).rgb + texture(tSrc, u + vec2(-p.x, p.y)).rgb);
  o = vec4(c / 12. * uForce, 1.);
}`;
  var FS_FINAL = ENTETE + `
in vec2 vN; out vec4 o; uniform sampler2D tSrc, tEclat; uniform float uEclat, uGraine, uNoir, uAspect;
float grain(vec2 p) { p = fract(p * vec2(443.897, 441.423) + uGraine); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 u = vN * .5 + .5; vec3 c = texture(tSrc, u).rgb + texture(tEclat, u).rgb * uEclat;
  vec3 x = max(c - .72, 0.); c = min(c, .72) + .28 * (1. - exp(-x / .28));
  c *= 1. - .30 * smoothstep(.55, 1.45, length(vN * vec2(min(1., uAspect * 1.25), 1.)));
  o = vec4(c * uNoir + (grain(gl_FragCoord.xy) - .5) / 90., 1.);
}`;

  /* ---------- Outils WebGL ---------- */
  function programme(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
      var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i), nom = a.name.replace("[0]", ""); u[nom] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
    return { p: p, u: u };
  }
  function regler(pr, vals) {
    for (var k in vals) {
      var u = pr.u[k], v = vals[k]; if (!u) continue;
      switch (u.t) {
        case gl.FLOAT: gl.uniform1f(u.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.l, false, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + v[0]); gl.bindTexture(gl.TEXTURE_2D, v[1]); gl.uniform1i(u.l, v[0]); break;
      }
    }
  }
  function texture(o) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (o.img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, o.img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, o.f || gl.RGBA8, o.l, o.h, 0, o.ff || gl.RGBA, o.ty || gl.UNSIGNED_BYTE, o.d || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.boucle ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (o.mip) {
      gl.generateMipmap(gl.TEXTURE_2D);
      var x = gl.getExtension("EXT_texture_filter_anisotropic");
      if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    return t;
  }
  function cible(l, h) {
    var t = texture({ l: l, h: h, f: flottant ? gl.RGBA16F : gl.RGBA8, ty: flottant ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE }), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, l: l, h: h, ok: gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE };
  }

  /* ---------- Les lettres : une grande planche avec les 52 « je t'aime » ---------- */
  var F = 110, CEL = 168, BASE = 118, MARGE = 16, larg = [], planche;
  function dessinerPlanche() {
    var LA = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), c = toile2d(LA, 8), x = c.getContext("2d");
    var police = "800 " + F + 'px "Nunito", system-ui, "Noto Sans", sans-serif'; x.font = police;
    var px = 0, py = 0, cases = [], i;
    larg = LANGUES.map(function (t) { return x.measureText(t).width / F; });
    for (i = 0; i < NL; i++) {
      var w = Math.ceil(larg[i] * F) + 2 * MARGE; if (px + w > LA) { px = 0; py += CEL; }
      cases.push([px, py, w]); px += w;
    }
    var ha = py + CEL; c.height = ha; x = c.getContext("2d", { willReadFrequently: true });
    x.font = police; x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.textAlign = "left"; x.direction = "ltr";
    LANGUES.forEach(function (t, k) { x.fillText(t, cases[k][0] + MARGE, cases[k][1] + BASE); });
    var d = x.getImageData(0, 0, LA, ha).data, r = new Uint8Array(LA * ha);
    for (i = 0; i < r.length; i++) r[i] = d[i * 4 + 3];
    var u = new Float32Array(NL * 4);
    cases.forEach(function (q, k) { u.set([q[0] / LA, q[1] / ha, (q[0] + q[2]) / LA, (q[1] + CEL) / ha], k * 4); });
    planche = { l: LA, h: ha, d: r, u: u, em: [LA / F, ha / F] };
  }

  /* ---------- Son nom, en lettres d'or ---------- */
  var nomToile;
  function dessinerNom() {
    var l = 1024, h = 448, c = toile2d(l, h), x = c.getContext("2d", { willReadFrequently: true }), t = 300;
    function police() { x.font = "400 " + t + 'px "Great Vibes", "Snell Roundhand", cursive'; }
    police(); var m = x.measureText(Q.nom); t *= Math.min(940 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), 400 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)); police(); m = x.measureText(Q.nom);
    x.fillStyle = "#000"; x.fillRect(0, 0, l, h); x.fillStyle = x.strokeStyle = "#fff"; x.lineWidth = 5; x.lineJoin = "round";
    var px = (l - (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)) / 2 + m.actualBoundingBoxLeft, py = (h - (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)) / 2 + m.actualBoundingBoxAscent;
    x.fillText(Q.nom, px, py); x.strokeText(Q.nom, px, py);
    nomToile = { c: c, d: x.getImageData(0, 0, l, h).data, l: l, h: h };
  }

  /* ---------- La place de chaque mot ---------- */
  var tampons, corpsLune, allumages, premier;
  function composer(relief) {
    var rnd = hasardDe(1704), i, r, c, k;
    var langue = new Uint8Array(N), lune = new Float32Array(N * 4), image = new Float32Array(N * 4), vol = new Float32Array(N * 4), fam = new Uint8Array(N).fill(3);

    // -- Sur la lune : des lignes de texte qui suivent les parallèles
    var som = 0; for (i = 0; i < N; i++) { langue[i] = rnd() < 0.26 ? 0 : 1 + Math.floor(rnd() * (NL - 1)); som += larg[langue[i]] + ESPACE; }
    var LM = 84 * Math.PI / 180; corpsLune = Math.sqrt(4 * Math.PI * RAYON * RAYON * Math.sin(LM) * DENSITE / som);
    var nl = Math.round(2 * LM * RAYON / (corpsLune / DENSITE)), lignes = [], sc = 0, reste = N, cum = 0;
    for (r = 0; r < nl; r++) sc += Math.cos(LM - (r + 0.5) * 2 * LM / nl);
    for (r = 0, i = 0; r < nl; r++) {
      var la = LM - (r + 0.5) * 2 * LM / nl; cum += Math.cos(la);
      var fin = r === nl - 1 ? N : Math.round(N * cum / sc);
      lignes.push({ lat: la, a: i, n: fin - i, ancre: i + ((fin - i) >> 1), lon: LON0 + (rnd() - 0.5) * 0.06 }); i = fin;
    }
    function poser(L) {
      var s = 0, i, cl = Math.cos(L.lat); for (i = L.a; i < L.a + L.n; i++) s += larg[langue[i]] + ESPACE;
      var e = 2 * Math.PI * RAYON * cl / (s * corpsLune), x = 0;
      for (i = L.a; i < L.a + L.n; i++) { var w = (larg[langue[i]] + ESPACE) * corpsLune * e / (RAYON * cl); lune[i * 4] = x + w / 2; lune[i * 4 + 1] = L.lat; lune[i * 4 + 2] = e; x += w; }
      var dec = L.lon - lune[L.ancre * 4]; for (i = L.a; i < L.a + L.n; i++) { var v = lune[i * 4] + dec; lune[i * 4] = v > Math.PI ? v - 2 * Math.PI : v < -Math.PI ? v + 2 * Math.PI : v; }
    }
    lignes.forEach(poser);
    var centrale = lignes.reduce(function (a, b) { return Math.abs(b.lat - LAT0) < Math.abs(a.lat - LAT0) ? b : a; }); centrale.lon = LON0; poser(centrale);
    var X0 = Math.cos(centrale.lat) * Math.sin(LON0), Y0 = Math.sin(centrale.lat), Zp = Math.cos(centrale.lat) * Math.cos(LON0);
    premier = [X0, Y0, Zp];
    function angle(i) { var lo = lune[i * 4], a = lune[i * 4 + 1]; return Math.acos(borne(Math.cos(a) * Math.sin(lo) * X0 + Math.sin(a) * Y0 + Math.cos(a) * Math.cos(lo) * Zp, -1, 1)); }
    // Autour du premier mot, une langue différente à chaque fois
    var proches = []; for (i = 0; i < N; i++) if (Math.abs(lune[i * 4 + 1] - centrale.lat) < 0.12 && Math.abs(lune[i * 4] - LON0) < 0.2) proches.push(i);
    proches.sort(function (a, b) { return angle(a) - angle(b); }).slice(0, NL).forEach(function (i, k) { langue[i] = k; });
    lignes.forEach(function (L) { if (Math.abs(L.lat - centrale.lat) < 0.12) poser(L); });
    var cle = new Float32Array(N), ordre = new Uint32Array(N); for (i = 0; i < N; i++) { ordre[i] = i; cle[i] = angle(i); if (cle[i] > 0.05) cle[i] *= 0.9 + rnd() * 0.2; }
    ordre.sort(function (a, b) { return cle[a] - cle[b]; });
    allumages = new Float32Array(N);
    for (k = 0; k < N; k++) {
      var tl = k < NL ? T.premier + (T.vague - 0.25 - T.premier) * Math.pow(k / NL, 0.72) : T.vague - 0.25 + (T.pleine + 0.15 - T.vague) * Math.pow(Math.log(k / NL) / Math.log(N / NL), 1.06);
      allumages[k] = tl; lune[ordre[k] * 4 + 3] = tl;
    }

    // -- Dans l'image : des lignes de texte qui remplissent son visage, la lune et son nom
    var ML = relief.l, MH = relief.h;                                 // silhouette (0) et relief (1)
    function lire(plan, x, y) { var u = (x / LP + 0.5) * ML | 0, v = (0.5 - y / 2) * MH | 0; return u < 0 || v < 0 || u >= ML || v >= MH ? 0 : relief.d[((v + plan * MH) * ML + u) * 4] / 255; }
    function elle(x, y) { return lire(0, x, y) > 0.3 && 0.5 - y / 2 < 0.965 && x / LP + 0.5 > 0.02; }
    function disque(x, y) { return x * x + y * y < RAYON_FOND * RAYON_FOND; }
    function dansNom(x, y) {
      for (var d = 0; d < 5; d++) {
        var u = Math.round(((x + (d === 1 ? 0.007 : d === 2 ? -0.007 : 0) - NOM_BOITE[0]) / NOM_BOITE[2] + 0.5) * nomToile.l), v = Math.round((0.5 - (y + (d === 3 ? 0.005 : d === 4 ? -0.005 : 0) - NOM_BOITE[1]) / NOM_BOITE[3]) * nomToile.h);
        if (u >= 0 && v >= 0 && u < nomToile.l && v < nomToile.h && nomToile.d[(v * nomToile.l + u) * 4] > 60) return true;
      }
      return false;
    }
    var pool = new Uint32Array(N); for (i = 0; i < N; i++) pool[i] = i;
    for (i = N - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), tm = pool[i]; pool[i] = pool[j]; pool[j] = tm; }
    function remplir(p, corps, xm, y0, y1, actif, famille, pasX) {
      var h = corps / DENSITE, y, x;
      for (y = y0 - h / 2; y > y1; y -= h) for (x = -xm; x < xm;) {
        while (x < xm && !actif(x, y)) x += pasX; if (x >= xm) break;
        var xe = x; while (xe < xm && actif(xe, y)) xe += pasX;
        var L = xe - x, s = 0, a = p;
        while (p < N) { var w = (larg[langue[pool[p]]] + ESPACE) * corps; if (p > a && s + w * 0.5 > L) break; s += w; p++; if (s >= L) break; }
        if (famille >= 0) { var e = borne(L / s, 0.8, 1.2), q = x + (L - s * e) / 2; for (var g = a; g < p; g++) { var id = pool[g], lw = (larg[langue[id]] + ESPACE) * corps * e; image.set([q + lw / 2, y, e, corps], id * 4); fam[id] = famille; q += lw; } }
        x = xe;
      }
      return p;
    }
    function toutRemplir(corps, vrai) {
      var p = remplir(0, corps, LP / 2, 1, -1, elle, vrai ? 0 : -1, 0.006);
      p = remplir(p, corps * 1.28, RAYON_FOND, RAYON_FOND, -RAYON_FOND, disque, vrai ? 1 : -1, 0.006);
      return remplir(p, corps * 0.8, NOM_BOITE[2] / 2, NOM_BOITE[1] + NOM_BOITE[3] / 2, NOM_BOITE[1] - NOM_BOITE[3] / 2, dansNom, vrai ? 2 : -1, 0.0025);
    }
    var but = N - 3200, corps = 0.0052;                              // il reste environ 3 200 mots pour les étoiles
    for (k = 0; k < 6; k++) { var u = toutRemplir(corps, false); if (Math.abs(u - but) < 120) break; corps *= u >= N ? 1.12 : Math.sqrt(u / but); }
    toutRemplir(corps, true);

    // -- Relief, étoiles, et l'ordre d'arrivée : son sourire d'abord
    var ratio = Math.max(0.75, innerWidth / innerHeight);
    for (i = 0; i < N; i++) {
      var o = i * 4, x = image[o], y = image[o + 1], f = fam[i], h1 = rnd(), h2 = rnd();
      if (f === 0) {
        var ds = Math.hypot(x - SOURIRE[0], (y - SOURIRE[1]) * 1.15);
        vol.set([0.17 + ETALE * Math.pow(borne(ds / 1.35, 0, 1), 0.8) + h1 * 0.25, 1.3 + h2 * 0.4, Math.max(0, lire(1, x, y) - 0.05) * 0.38], o);
      } else if (f === 1) vol.set([0.9 + 0.9 * h1, 1.5 + h2 * 0.7, 0.22 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (RAYON_FOND * RAYON_FOND)))], o);
      else if (f === 2) vol.set([T.nom - T.boum - 2.7 + (x / NOM_BOITE[2] + 0.5) * 0.7 + h1 * 0.2, 1.7 + h2 * 0.1, 0.34], o);
      else {
        var z = -0.9 - Math.pow(rnd(), 1.4) * 4.6, et = (6.2 - z) * 0.27;
        image.set([(rnd() - 0.5) * 2 * et * ratio * 1.1, (rnd() - 0.5) * 2 * et * 1.1, 1, corps * (3.4 + rnd() * rnd() * 3)], o);
        vol.set([0.8 + rnd() * 3.2, 2 + rnd() * 2.2, z], o);
      }
    }
    // -- Les étoiles d'abord, puis la lune, elle, et son nom par-dessus
    var place = []; [3, 1, 0, 2].forEach(function (f) { for (i = 0; i < N; i++) if (fam[i] === f) place.push(i); });
    var B = { image: new Float32Array(N * 4), lune: new Float32Array(N * 4), vol: new Float32Array(N * 4), hasard: new Float32Array(N * 4), info: new Float32Array(N * 2) };
    place.forEach(function (i, k) {
      for (var j = 0; j < 4; j++) { B.image[k * 4 + j] = image[i * 4 + j]; B.lune[k * 4 + j] = lune[i * 4 + j]; B.vol[k * 4 + j] = vol[i * 4 + j]; B.hasard[k * 4 + j] = rnd(); }
      B.info[k * 2] = langue[i]; B.info[k * 2 + 1] = fam[i];
    });
    tampons = B; window.__compte = [0, 1, 2, 3].map(function (f) { return place.filter(function (i) { return fam[i] === f; }).length; });
  }

  /* ---------- Mise en place de la carte graphique ---------- */
  var prog = {}, tex = {}, vao, vaoEtoiles, vaoVide, flottant, cibles, images = {}, NE = 7000, echelle = 1;
  function installer() {
    flottant = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    prog.mots = programme(VS_MOTS, FS_MOTS); prog.ciel = programme(VS_PLEIN, FS_CIEL); prog.etoiles = programme(VS_ETOILES, FS_ETOILES);
    prog.baisse = programme(VS_PLEIN, FS_BAISSE); prog.monte = programme(VS_PLEIN, FS_MONTE); prog.final = programme(VS_PLEIN, FS_FINAL);
    tex.mots = texture({ l: planche.l, h: planche.h, d: planche.d, f: gl.R8, ff: gl.RED, mip: true });
    tex.lune = texture({ img: images.lune, mip: true, boucle: true });
    tex.photo = texture({ img: images.photo }); tex.relief = texture({ img: images.relief }); tex.nom = texture({ img: nomToile.c });
    vaoVide = gl.createVertexArray();
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    function attribut(l, d, n, div) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(l, div); }
    attribut(0, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), 2, 0);
    attribut(1, tampons.image, 4, 1); attribut(2, tampons.lune, 4, 1); attribut(3, tampons.vol, 4, 1); attribut(4, tampons.hasard, 4, 1); attribut(5, tampons.info, 2, 1);
    var rnd = hasardDe(78), e = new Float32Array(NE * 4), c = new Float32Array(NE * 4);
    for (var i = 0; i < NE; i++) {
      var z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z);
      e.set([r * Math.cos(a), r * Math.sin(a), z, 0.05 + Math.pow(rnd(), 14) * 1.7 + Math.pow(rnd(), 3) * 0.3], i * 4); c.set([rnd(), 0.6 + rnd() * 3, rnd(), 0], i * 4);
    }
    vaoEtoiles = gl.createVertexArray(); gl.bindVertexArray(vaoEtoiles); attribut(0, e, 4, 0); attribut(1, c, 4, 0); gl.bindVertexArray(null);
    // La nébuleuse est peinte une seule fois
    var p = programme(VS_PLEIN, FS_NEBULEUSE), f8 = flottant; flottant = false; var n = cible(512, 512); flottant = f8;
    gl.bindVertexArray(vaoVide); gl.viewport(0, 0, 512, 512); gl.disable(gl.BLEND); gl.useProgram(p.p); gl.drawArrays(gl.TRIANGLES, 0, 3); tex.neb = n.t; gl.deleteProgram(p.p);
    cibles = null; tailler();
  }

  /* ---------- Cadrage selon l'écran ---------- */
  var vw, vh, Z = {};
  function mesurer() {
    vw = innerWidth; vh = innerHeight;
    var couche = vw > vh && vh <= 520, pied = couche ? 8 : vh - $("fin").getBoundingClientRect().bottom, utile = vh - pied, large = couche ? vw * 0.58 : vw;
    var finH = couche ? 0 : $("fin").offsetHeight + 2;                 // place des textes de la fin
    Z.cx = large / 2; Z.accueilD = Math.min(large * 0.58, utile * (couche ? 0.62 : 0.38)); Z.accueilY = couche ? vh / 2 : utile * 0.27;
    Z.luneD = Math.min(large * 0.8, utile * (couche ? 0.8 : 0.56)); Z.luneY = couche ? vh / 2 : utile * 0.45;
    Z.finE = Math.min((utile - finH - 10) / 2.04, large / 1.6); Z.finY = Math.max(8 + Z.finE * 0.96, (utile - finH) / 2 - Z.finE * 0.055);   // la lune monte à 0,95 ; son nom descend à 1,07
    var b = $("lune").style; b.left = Z.cx + "px"; b.top = Z.accueilY + "px"; b.width = b.height = Z.accueilD * 1.16 + "px";
    document.querySelector(".bienvenue").style.top = (couche ? vh * 0.42 : (Z.accueilY + Z.accueilD * 0.5 + utile) / 2 + 4) + "px";
    tailler();
  }
  function tailler() {
    if (!prog.final) return;
    var px = borne(window.devicePixelRatio || 1, 1.5, 3) * echelle, l = Math.max(2, Math.round(vw * px)), h = Math.max(2, Math.round(vh * px));
    if (cibles && cibles.l === l && cibles.h === h) return;
    if (cibles) cibles.tout.forEach(function (c) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); });
    toile.width = l; toile.height = h;
    var s = cible(l, h); if (!s.ok && flottant) { flottant = false; s = cible(l, h); }
    cibles = { l: l, h: h, px: px, scene: s, flous: [], tout: [s] };
    for (var i = 0, a = l, b = h; i < 5; i++) { a = Math.max(2, a >> (i ? 1 : 2)); b = Math.max(2, b >> (i ? 1 : 2)); var c = cible(a, b); cibles.flous.push(c); cibles.tout.push(c); }
  }

  /* ---------- Caméra ---------- */
  function distance(ech, fov) { return vh / (2 * Math.tan(fov * Math.PI / 360) * ech); }
  function norme(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function pt(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function matrices(cam, vue) {
    var av = norme([cam.cible[0] - cam.oeil[0], cam.cible[1] - cam.oeil[1], cam.cible[2] - cam.oeil[2]]), dr = norme(croix(av, [Math.sin(cam.roulis || 0), Math.cos(cam.roulis || 0), 0])), ha = croix(dr, av);
    var ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * vw / vh, np = 0.01, fp = 120, sx = cam.cx / vw * 2 - 1, sy = 1 - cam.cy / vh * 2, z = vue.z;
    var A = (fp + np) / (np - fp), B = 2 * fp * np / (np - fp);
    // lignes de projection x vue ; le zoom de lecture est un simple agrandissement de l'image
    var ox = sx * (1 - z) - vue.x * z * Z.finE * 2 / vw, oy = sy * (1 - z) - vue.y * z * Z.finE * 2 / vh;
    function ligne(v, d) { return [v[0], v[1], v[2], d]; }
    var Vx = ligne(dr, -pt(dr, cam.oeil)), Vy = ligne(ha, -pt(ha, cam.oeil)), Vz = ligne([-av[0], -av[1], -av[2]], pt(av, cam.oeil)), W = Vz.map(function (v) { return -v; });
    var X = Vx.map(function (v, i) { return v / tx * z + (sx * z + ox) * W[i]; }), Y = Vy.map(function (v, i) { return v / ty * z + (sy * z + oy) * W[i]; }), Zz = Vz.map(function (v, i) { return A * v + (i === 3 ? B : 0); });
    var m = new Float32Array(16); for (var i = 0; i < 4; i++) { m[i * 4] = X[i]; m[i * 4 + 1] = Y[i]; m[i * 4 + 2] = Zz[i]; m[i * 4 + 3] = W[i]; }
    // de l'écran vers la photo, posée à la profondeur moyenne de son visage
    var k0 = 1 - Z0 / Z.distFin, a = X[0] * k0, b = X[1] * k0, c = X[2] * Z0 + X[3], d = Y[0] * k0, e = Y[1] * k0, f = Y[2] * Z0 + Y[3], g = W[0] * k0, h = W[1] * k0, k = W[2] * Z0 + W[3];
    var inv = new Float32Array([e * k - f * h, f * g - d * k, d * h - e * g, c * h - b * k, a * k - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d]);
    return { vp: m, plan: inv, droite: dr, haut: ha, avant: av, tan: [tx / z, ty / z], decale: [sx * z + ox, sy * z + oy] };
  }
  function projeter(vp, p) { var w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]; return [(vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w, (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w, w]; }
  // Courbe douce qui passe par toutes les étapes sans dépasser (cubique monotone)
  function courbe(ts, vs) {
    var n = ts.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]));
    for (i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
    return function (t) {
      if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
      var i = 0; while (t > ts[i + 1]) i++;
      var h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * vs[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * vs[i + 1] + (s3 - s2) * h * m[i + 1];
    };
  }
  var voies;
  function tracerCamera() {
    Z.distFin = distance(Z.finE, 28);
    var ts = [0.9, 3.5, T.premier, 8.2, T.vague, T.pleine, T.boum, T.sourire, T.couleur, T.derriere, T.nom];
    var eA = Z.accueilD / (2 * RAYON), eP = Z.luneD / (2 * RAYON), eB = Math.min(vw * 0.98, vh * 0.9) / (2 * RAYON);
    function alt(e, f) { return distance(e, f) - RAYON; }
    var fov = [38, 44, 50, 52, 52, 36, 34, 32, 30, 28, 28], v = {
      fov: fov,
      alt: [alt(eA, 38), alt(eB, 44), 0.058, 0.105, 0.155, alt(eP, 36), alt(eP * 1.1, 34), alt(Z.finE * 0.88, 32), alt(Z.finE * 0.94, 30), alt(Z.finE * 0.985, 28), alt(Z.finE, 28)].map(Math.log),
      lat: [0, 0, LAT0 - 0.045, -0.11, -0.08, 0, 0.02, 0, 0, 0, 0], tau: [0, 0.4, 1, 1, 1, 0, 0, 0, 0, 0, 0], latT: [0, LAT0, LAT0 + 0.004, LAT0 + 0.035, LAT0 + 0.13, 0, 0, 0, 0, 0, 0],
      cy: [Z.accueilY, vh * 0.42, vh * 0.42, vh * 0.42, vh * 0.42, Z.luneY, Z.luneY, Z.finY, Z.finY, Z.finY, Z.finY], rot: [-0.55, -0.4, -LON0, -LON0, -LON0, -0.16, 0.12, 0.12, 0.12, 0.12, 0.12],
      sol: [-0.62, 0.45, -1.3, -1.3, -1.3, -1.3, -1.3, -1.3, -1.3, -1.3, -1.3], cx: ts.map(function () { return Z.cx; })
    };
    voies = {}; for (var k in v) voies[k] = courbe(ts, v[k]);
  }

  /* ---------- Le film : tout dépend du seul temps t ---------- */
  var vue = { z: 1, x: 0, y: 0 }, incl = { x: 0, y: 0, vx: 0, vy: 0 };
  function battement(t) {
    var a = 0, k, u; if (t < 0 || t > 30) return 0;
    for (k = 0; k < 13; k++) { u = t - (1.31 + 2.2355 * k); if (u > 0 && u < 2.4) a += Math.exp(-u * 3.2) * (k % 2 ? 0.5 : 1); }
    return a;
  }
  function bosse(t, a, m, b) { return t <= a || t >= b ? 0 : t < m ? soyeux((t - a) / (m - a)) : 1 - soyeux((t - m) / (b - m)); }
  function compter(t) { var n = 0, b = N; while (n < b) { var m = (n + b) >> 1; if (allumages[m] <= t) n = m + 1; else b = m; } return n; }
  // Tant que le code n'est pas tapé, c'est la nouvelle lune : chaque chiffre l'allume un peu plus
  var V = window.VERROU, lueur = V && V.ferme ? 0 : 1, eveil = -99;
  function scene(t, amb) {
    var v = {}, k; for (k in voies) v[k] = voies[k](t);
    v.sol = mix(-1.52, v.sol, lueur);
    var alt = Math.exp(v.alt), d = RAYON + alt, sB = t - T.boum, calme = lisse(part(t, T.derriere, T.nom + 1)) / Math.pow(vue.z, 1.5);
    // La caméra tourne un peu autour d'elle quand elle apparaît ; à la fin, elle se balance doucement et suit le doigt
    var lac = -0.40 * bosse(t, T.boum, 20.2, 21.7) - 0.17 * bosse(t, 21.9, 23.8, 26.8), tang = v.lat + 0.12 * bosse(t, T.boum + 0.2, 21, 24.5);
    if (!doux) { lac += calme * (0.10 * Math.sin(amb * 0.42) + incl.x); tang += calme * (0.04 * Math.sin(amb * 0.31 + 1) + incl.y); }
    var secousse = sB > 0 && sB < 1.2 ? Math.exp(-sB * 5) * 0.012 : t > T.boum - 0.8 && sB <= 0 ? 0.0035 * part(t, T.boum - 0.8, T.boum) : 0;
    lac += Math.sin(t * 61) * secousse; tang += Math.cos(t * 53) * secousse;
    var cam = { fov: v.fov, cx: v.cx, cy: v.cy, oeil: [d * Math.sin(lac) * Math.cos(tang), d * Math.sin(tang), d * Math.cos(lac) * Math.cos(tang)], cible: [0, RAYON * v.tau * Math.sin(v.latT), RAYON * v.tau * Math.cos(v.latT)], roulis: 0.10 * bosse(t, T.envol, 4.4, 6.6) - 0.06 * Math.sin(Math.PI * part(t, T.vague, T.pleine)) };
    var M = matrices(cam, vue), b = battement(t), n = compter(t);
    // La lune passe derrière elle
    var pa = soyeux(part(t, T.sourire - 0.5, T.derriere)), fond = [mix(1.75, CENTRE_FOND[0], pa), mix(0.98, CENTRE_FOND[1], pa) + 0.10 * Math.sin(Math.PI * pa), mix(-0.95, CENTRE_FOND[2], pa)];
    var ech = 1 - 0.09 * Math.pow(part(t, T.boum - 0.8, T.boum), 2), loin = lisse(part(Math.log(alt), Math.log(0.35), Math.log(1.6)));
    var tg = Math.tan(v.fov * Math.PI / 360), hL = projeter(M.vp, sB < 1.6 ? [0, 0, 0] : fond), rL = (sB < 1.6 ? RAYON * ech : RAYON_FOND) / Math.max(0.05, hL[2]) / tg * vue.z, hG = projeter(M.vp, [0, 0, -0.4]);
    var pleine = lisse(part(t, T.vague + 0.6, T.pleine + 0.2)), croissant = 1 - lisse(part(t, T.envol, 3.4)), halo, hx = hL[0], hr = rL;
    if (sB < 0) {
      halo = mix(0.75 * (1 - lisse(part(t, 4, T.premier))), 1.05 + 0.4 * b, pleine) * (1 + 1.1 * Math.pow(part(t, T.boum - 0.55, T.boum), 3));
      hx += croissant * rL * 0.42 * vh / vw; hr *= 1 - 0.40 * croissant;                                       // la lueur vient du côté éclairé
      halo *= mix(0.1, 1, lueur) * (1 + 1.5 * Math.exp((eveil - amb) * 1.7));
    } else halo = sB < 1.6 ? 1.6 * Math.exp(-sB * 9) : (0.80 + 0.22 * b + 0.06 * Math.sin(amb * 0.7)) * lisse(part(sB, 1.8, 5));
    return {
      t: t, amb: amb, cam: cam, M: M, boum: sB, rot: v.rot + (t < T.envol ? 0.02 * Math.sin(amb * 0.25) : 0), fond: fond, ech: ech, corps: sB <= 0 ? 1 : 0, b: b,
      soleil: norme([Math.cos(v.sol), 0.16, Math.sin(v.sol)]), jour: (1 + 0.45 * croissant) * (1 - lisse(part(t, 4.4, 5.6))), terre: mix(0.15, 0.11, lisse(part(t, 3.4, T.premier))) + 0.13 * bosse(t, 3.9, 5.0, 6.3),
      sous: 0.50 * loin, gain: mix(1.2, 1.32, loin), vague: n ? Math.acos(1 - 2 * n / N) : -1,
      halo: [hx, hL[1], hr, halo], onde: sB > 0 && sB < 1.6 ? [rL * 0.9 + sB * 2.2, 0.02 + sB * 0.12, 0.42 * Math.exp(-sB * 3), 0.8 * Math.exp(-sB * 10)] : [0, 1, 0, 0],
      gal: [hG[0], hG[1], 1.6 / hG[2] / tg, sB > 0 ? bosse(sB, 0.15, 1.2, 3.2) : 0],
      flash: sB < 0 ? Math.pow(part(t, T.boum - 0.5, T.boum), 3) : Math.exp(-sB * 5), fondA: lisse(part(sB, 1.9, 3.4)), sousElle: mix(0.62, 0.10, lisse(part(vue.z, 1.3, 7))),
      couleur: t < T.couleur ? 0 : 0.1 + 2.6 * lisse(part(t, T.couleur, T.couleur + 2.6)), nom: t > T.nom ? Math.exp(-(t - T.nom) * 1.5) : 0,
      lustre: t < T.nom ? -9 : -1.7 + ((t - T.nom) % 7) * 1.05, rim: 0.34 * lisse(part(t, T.sourire + 1.2, T.derriere)),
      eclat: 0.62 + 0.20 * b * (t < 29 ? 1 : 0) + (sB > 0 ? 0.2 * Math.exp(-sB * 1.6) : 0), file: sB > 0 ? Math.exp(-sB) : 0
    };
  }
  function meteores(amb) {
    var r = new Float32Array(8); if (doux) return r;
    for (var i = 0; i < 2; i++) {
      var per = i ? 8.3 : 5.7, n = Math.floor(amb / per + i * 0.37), u = (amb / per + i * 0.37 - n) * per / 0.95, h = hasardDe(n * 31 + i * 977);
      if (u > 1) continue; var a = -0.5 - h() * 0.5, sens = h() < 0.5; if (sens) a = -Math.PI - a; var x = (h() - 0.5) * 1.6, y = 0.95 - h() * 0.7, l = 0.75 + h() * 0.5;
      r.set([x + Math.cos(a) * u * l * vh / vw, y + Math.sin(a) * u * l, a, Math.sin(Math.PI * Math.min(1, u)) * 0.85], i * 4);
    }
    return r;
  }

  var touches = new Float32Array(20), doigt = [0, 0, 0, 0.15], noir = 1;
  function dessiner(S) {
    var c = cibles, M = S.M, g = (S.amb * 7.13) % 1; if (gl.isContextLost()) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.scene.f); gl.viewport(0, 0, c.l, c.h); gl.disable(gl.BLEND); gl.bindVertexArray(vaoVide);
    gl.useProgram(prog.ciel.p);
    var elle = { tRelief: [2, tex.relief], tPhoto: [1, tex.photo], tLune: [3, tex.lune], uSourire: SOURIRE, uBoum: S.boum, uCouleur: S.couleur, uLustre: S.lustre, uRim: S.rim, uOeil: S.cam.oeil, uVP: M.vp, uAmb: S.amb, uRayon: RAYON, uEch: S.ech, uRot: S.rot, uSoleil: S.soleil, uJour: S.jour, uTerre: S.terre, uCorpsLune: S.corps, uFlash: S.flash, uFond: [S.fond[0], S.fond[1], S.fond[2], RAYON_FOND], uFondA: S.fondA, uRotFond: -0.1 + 0.05 * Math.sin(S.amb * 0.05), uPx: c.px };
    regler(prog.ciel, elle);
    regler(prog.ciel, { tNeb: [0, tex.neb], uDroite: M.droite, uHaut: M.haut, uAvant: M.avant, uTan: M.tan, uDecale: M.decale, uPlan: M.plan, uHalo: S.halo, uOnde: S.onde, uGal: S.gal, uMet: meteores(S.amb), uAspect: vw / vh, uGraine: g, uPremier: premier, uVague: S.vague, uSous: S.sous, uSousElle: S.sousElle });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog.etoiles.p); gl.bindVertexArray(vaoEtoiles);
    regler(prog.etoiles, elle); regler(prog.etoiles, { uFile: S.file });
    gl.drawArrays(gl.POINTS, 0, NE);
    gl.useProgram(prog.mots.p); gl.bindVertexArray(vao);
    regler(prog.mots, elle);
    regler(prog.mots, {
      tMots: [0, tex.mots], tNom: [4, tex.nom], uCentre: S.fond, uMots: planche.u, uAtlas: planche.em, uAtlasPx: [planche.l, planche.h],
      uT: S.t, uCorps: corpsLune, uDist: Z.distFin, uTouches: touches, uDoigt: doigt, uNomBoite: NOM_BOITE, uNom: S.nom, uRm: RAYON_FOND, uGain: S.gain
    });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    // Halo lumineux : on réduit l'image, on la floute, on l'ajoute
    gl.disable(gl.BLEND); gl.bindVertexArray(vaoVide); gl.useProgram(prog.baisse.p); var src = c.scene, i, f;
    for (i = 0; i < c.flous.length; i++) { f = c.flous[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.l, f.h); regler(prog.baisse, { tSrc: [0, src.t], uPas: [(i ? 1 : 1.5) / src.l, (i ? 1 : 1.5) / src.h], uSeuil: i ? 0 : 0.62 }); gl.drawArrays(gl.TRIANGLES, 0, 3); src = f; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(prog.monte.p);
    for (i = c.flous.length - 1; i > 0; i--) { f = c.flous[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.l, f.h); regler(prog.monte, { tSrc: [0, c.flous[i].t], uPas: [0.5 / c.flous[i].l, 0.5 / c.flous[i].h], uForce: 0.85 }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.l, c.h); gl.useProgram(prog.final.p);
    regler(prog.final, { tSrc: [0, c.scene.t], tEclat: [1, c.flous[0].t], uEclat: S.eclat * 0.36, uGraine: g, uNoir: noir, uAspect: vw / vh }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- Textes ---------- */
  function decouper(el, t) {
    var i = 0; el.textContent = "";
    t.split("/").forEach(function (l, n) { if (n) el.appendChild(document.createElement("br")); l.trim().split(/ (?![?!:;»])/).forEach(function (m, j, a) { var s = document.createElement("span"); s.style.setProperty("--i", i++); s.textContent = m + (j < a.length - 1 ? " " : ""); el.appendChild(s); }); });
  }
  var elPhrases = Q.phrases.map(function (t) { var p = document.createElement("p"); p.className = "phrase"; decouper(p, t); p.hidden = true; $("phrases").appendChild(p); return p; });
  $("nom").textContent = Q.nom; $("arabe").textContent = Q.arabe; $("sens").textContent = Q.sens; $("invite").textContent = Q.invite;
  $("aide").textContent = Q.aide; $("unite").textContent = "« je t’aime »"; toile.setAttribute("aria-label", Q.description);
  var phraseVue = -1, compteVu = -1;
  function textes(t) {
    var i, a = -1; for (i = 0; i < PHRASES.length; i++) if (t >= PHRASES[i][0] && t < PHRASES[i][1]) a = i;
    if (a !== phraseVue) {
      if (phraseVue >= 0 && elPhrases[phraseVue]) { elPhrases[phraseVue].classList.remove("visible"); elPhrases[phraseVue].classList.add("partie"); }
      if (a >= 0 && elPhrases[a]) { var p = elPhrases[a]; p.hidden = false; p.classList.remove("partie"); void p.offsetWidth; p.classList.add("visible"); }
      $("phrases").classList.toggle("visible", a >= 0); phraseVue = a;
    }
    var n = compter(t);
    if (n !== compteVu) { $("compte").textContent = nombre(Math.max(1, n)); compteVu = n; }
    $("compteur").classList.toggle("visible", t >= T.premier && t < T.boum - 0.35);
  }

  /* ---------- Son ---------- */
  // Le fichier a la même horloge que le film : 5 secondes de silence, puis la première basse sur le premier « Je t'aime ».
  // Il part donc dès l'appui sur la lune, le seul moment où un téléphone accepte de lancer un son.
  var son = null, repere = { s: 0, a: 0 }, saut = 0, reprise = false;
  if (Q.son && fige === null) {
    son = $("son") || new Audio(); son.src = Q.son;
    son.addEventListener("playing", function () { document.body.classList.add("sonne"); });
    ["pause", "ended", "error"].forEach(function (n) { son.addEventListener(n, function () { document.body.classList.remove("sonne"); }); });
    if ($("muet")) $("muet").addEventListener("click", function () { son.muted = !son.muted; this.setAttribute("aria-pressed", son.muted); });
  }
  function relancer() { var p = son.play(); if (p) p.catch(function () { /* son refusé : le film continue en silence */ }); }
  function jouer(t) { if (!son) return; if (son.currentTime !== t) try { son.currentTime = t; } catch (e) { /* pas encore chargé */ } relancer(); }
  function entendu() {                                                // où en est le son, sans les à-coups de l'horloge du navigateur
    if (!son || son.paused || son.seeking || son.readyState < 3) return null;
    var m = performance.now(), s = son.currentTime; if (s !== repere.s) repere = { s: s, a: m };
    return s > 0 && m - repere.a < 600 ? s + (m - repere.a) / 1000 : null;
  }

  /* ---------- Déroulé ---------- */
  var etat = "charge", temps = 0, ambiance = 0, avant = 0, charge = false;
  function touchee() { if (etat !== "accueil" || !charge || (V && V.ferme)) return; jouer(doux ? T.nom - 0.8 : 0); commencer(); }
  function commencer() {
    document.body.classList.remove("accueil", "fini", "zoome"); vue = { z: 1, x: 0, y: 0 }; incl.x = incl.y = 0;
    if (doux) { temps = 60; return finir(); }
    etat = "film"; temps = 0; document.body.classList.add("film");
  }
  function finir() {
    etat = "fini"; textes(99); document.body.classList.remove("film"); document.body.classList.add("fini"); toile.tabIndex = 0;
    $("lire").textContent = "Zoomer"; prochain = 0; geste = performance.now(); dire(Q.chute); $("aide").textContent = Q.aide;
  }
  function voile(suite) { toile.style.transition = "opacity .35s"; toile.style.opacity = 0; setTimeout(function () { suite(); toile.style.opacity = 1; setTimeout(function () { toile.style.transition = toile.style.opacity = ""; }, 400); }, 360); }
  $("accueil").addEventListener("click", touchee);                    // la lune, ou n'importe où autour
  $("passer").addEventListener("click", function () { if (etat === "film") voile(function () { temps = Math.max(temps, T.fin + 1); finir(); if (son && !son.paused) son.currentTime = temps; }); });
  $("revoir").addEventListener("click", function () { if (etat !== "fini") return; jouer(0); voile(commencer); });

  // Téléphone qui peine : on baisse la définition. Si ça ne change rien (économie d'énergie), on la remet et on n'y touche plus.
  var mesures = [], cumul = 0, essai = null, verrou = fige !== null, geste = 0, pair = 0;
  function surveiller(reel) {
    if (verrou || !reel) return;
    var n = mesures.push(reel); cumul += reel; if (n < 24 && (n < 5 || cumul < 1.2)) return;   // 24 images, ou un peu plus d'une seconde si ça rame vraiment
    var md = mesures.sort(function (a, b) { return a - b; })[n >> 1]; mesures = []; cumul = 0;
    if (essai && md > essai.md * 0.85 && md < 0.045) { echelle = essai.e; verrou = true; tailler(); }
    else if (md > 0.027 && echelle > 0.34) { essai = { e: echelle, md: md }; echelle = Math.max(0.34, echelle * (md > 0.15 ? 0.45 : md > 0.05 ? 0.62 : 0.8)); tailler(); }
    else essai = null;
  }
  document.addEventListener("visibilitychange", function () {         // elle change d'appli : le son attend son retour
    mesures = []; cumul = 0; if (!son) return;
    if (document.hidden) { if (!son.paused) { reprise = true; son.pause(); } } else if (reprise) { reprise = false; relancer(); }
  });
  function boucle(m) {
    requestAnimationFrame(boucle);
    var repos = etat === "fini" && !doigts.size && m - geste > 9000 && vue.z === 1; if (repos && (pair ^= 1)) return;   // au repos, une image sur deux : moins de batterie
    var reel = (m - avant) / 1000 || 0, dt = Math.min(0.1, reel); avant = m; ambiance += dt;
    if (etat === "film") {
      var r = 1, e = entendu(), ec = e === null ? 0 : e - temps;
      if (ec > 0.7) temps += ec;                                      // l'image a pris du retard : elle rejoint le son
      else if (ec > -0.7) r = 1 + borne(ec * 1.2, -0.35, 0.35);       // le film se cale sur le son
      else if (m - saut > 2500) { saut = m; son.currentTime = temps + 0.1; }   // réseau lent, le son est parti en retard : il rejoint l'image
      temps += Math.min(0.25, reel) * r; textes(temps); if (temps >= T.fin) finir();
    } else if (etat === "fini") { temps += dt; interaction(dt); }
    if (lueur < 1) {
      lueur += ((V.ferme ? 0.8 * V.part : 1.02) - lueur) * Math.min(1, dt * 5); if (lueur > 1) lueur = 1;
      if (!V.ferme && eveil < 0 && !doux) eveil = ambiance;
    }
    if (!repos) surveiller(reel);                                     // avant le dessin : changer la définition efface l'image
    dessiner(scene(temps, ambiance));
  }

  /* ---------- Toucher, glisser, zoomer ---------- */
  var doigts = new Map(), ecart = 0, bouge = 0, vol = 0, prochain = 0, sillage = 0;
  var doucesParoles = ((C.intro || {}).mots || []).slice();
  function plan(sx, sy) { return [vue.x + (sx - Z.cx) / (Z.finE * vue.z), vue.y - (sy - Z.finY) / (Z.finE * vue.z)]; }
  function cadrer() { vue.z = borne(vue.z, 1, 40); var k = 1 - 1 / vue.z; vue.x = borne(vue.x, -0.86 * k, 0.86 * k); vue.y = borne(vue.y, -k, k); var z = vue.z > 1.15; document.body.classList.toggle("zoome", z); $("lire").textContent = z ? "Revenir" : "Zoomer"; }
  function zoomer(sx, sy, f) { var p = plan(sx, sy); vue.z = borne(vue.z * f, 1, 40); var q = plan(sx, sy); vue.x += p[0] - q[0]; vue.y += p[1] - q[1]; cadrer(); }
  function voler(x, y, z) {
    var d = { x: vue.x, y: vue.y, z: vue.z }, t0 = performance.now(), id = ++vol, duree = doux ? 1 : 1900;
    (function pas() {
      if (id !== vol) return; var p = soyeux((performance.now() - t0) / duree), u = 1 / d.z, v = 1 / z;
      vue.z = d.z * Math.pow(z / d.z, p); var k = Math.abs(u - v) < 1e-6 ? p : (1 / vue.z - u) / (v - u); vue.x = mix(d.x, x, k); vue.y = mix(d.y, y, k); cadrer(); if (p < 1) requestAnimationFrame(pas);
    })();
  }
  $("lire").addEventListener("click", function () { if (vue.z > 1.15) voler(0, 0, 1); else voler(SOURIRE[0] + 0.02, SOURIRE[1] + 0.02, 24); });
  function onde(x, y, force) { var i, v = 0, j = 0; for (i = 0; i < 5; i++) { if (touches[i * 4 + 3] <= 0) { j = i; break; } if (touches[i * 4 + 2] > v) { v = touches[i * 4 + 2]; j = i; } } touches.set([x, y, 0, force || 1], j * 4); }
  function dire(t) {                                                  // la phrase du bas change, mot après mot, toujours sur une ligne
    var el = $("chute"); el.className = "chute phrase"; decouper(el, t); el.style.fontSize = "";
    var l = el.scrollWidth, d = document.createRange(); d.selectNodeContents(el); l = d.getBoundingClientRect().width; var k = (el.clientWidth - 8) / l;
    if (k < 1) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * k + "px";
    void el.offsetWidth; el.classList.add("visible");
  }
  function motDoux() {
    if (!doucesParoles.length) return;
    var n = doucesParoles.length - prochain; dire(n ? doucesParoles[prochain].replace(/'/g, "’") : Q.apresLesMots);
    $("aide").textContent = n > 1 ? Q.reste.replace("{n}", n - 1) : n ? Q.encore : Q.aide; prochain = n ? prochain + 1 : 0;
  }
  function centre() { var x = 0, y = 0; doigts.forEach(function (d) { x += d.x; y += d.y; }); return { x: x / doigts.size, y: y / doigts.size }; }
  function entre() { var d = Array.from(doigts.values()); return d.length < 2 ? 0 : Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y); }
  toile.addEventListener("pointerdown", function (e) {
    if (etat !== "fini") return; vol++; geste = performance.now(); try { toile.setPointerCapture(e.pointerId); } catch (x) { /* souris synthétique */ }
    bouge = doigts.size ? 99 : 0; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); ecart = entre();
    if (doigts.size === 1 && vue.z < 1.15) { var p = plan(e.clientX, e.clientY); doigt[0] = p[0]; doigt[1] = p[1]; }
  });
  toile.addEventListener("pointermove", function (e) {
    if (!doigts.has(e.pointerId)) return;
    var a = centre(); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); var b = centre(), dx = b.x - a.x, dy = b.y - a.y; bouge += Math.abs(dx) + Math.abs(dy);
    if (doigts.size === 1 && vue.z < 1.15) {                          // un doigt : un sillage d'or, et le visage tourne
      var p = plan(b.x, b.y); doigt[0] = p[0]; doigt[1] = p[1]; incl.vx -= dx * 0.0035; incl.vy += dy * 0.0025;
      if (bouge > 14 && performance.now() - sillage > 320) { sillage = performance.now(); onde(p[0], p[1], 0.35); }
    } else { vue.x -= dx / (Z.finE * vue.z); vue.y += dy / (Z.finE * vue.z); var d = entre(); if (ecart && d) zoomer(b.x, b.y, d / ecart); else cadrer(); ecart = d; }
  });
  function leve(e) {
    if (!doigts.delete(e.pointerId)) return; ecart = entre();
    if (!doigts.size && vue.z > 1 && vue.z < 1.15) voler(0, 0, 1);
    if (!doigts.size && bouge < 10 && e.type === "pointerup" && vue.z < 1.15) { var p = plan(e.clientX, e.clientY); onde(p[0], p[1]); motDoux(); if (navigator.vibrate) navigator.vibrate(12); }
  }
  toile.addEventListener("pointerup", leve); toile.addEventListener("pointercancel", leve);
  toile.addEventListener("wheel", function (e) { e.preventDefault(); if (etat === "fini") { vol++; zoomer(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0022)); } }, { passive: false });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  toile.addEventListener("keydown", function (e) {
    if (etat !== "fini") return; var k = e.key, s = 70 / (Z.finE * vue.z); vol++;
    if (k === "+" || k === "=") zoomer(Z.cx, Z.finY, 1.5); else if (k === "-") zoomer(Z.cx, Z.finY, 1 / 1.5); else if (k === "0" || k === "Escape") voler(0, 0, 1);
    else if (k === "Enter" || k === " ") { onde(SOURIRE[0], SOURIRE[1]); motDoux(); }
    else if (k.indexOf("Arrow") === 0) { vue.x += k === "ArrowLeft" ? -s : k === "ArrowRight" ? s : 0; vue.y += k === "ArrowUp" ? s : k === "ArrowDown" ? -s : 0; cadrer(); } else return;
    e.preventDefault();
  });
  function interaction(dt) {
    for (var i = 0; i < 5; i++) if (touches[i * 4 + 3] > 0) { touches[i * 4 + 2] += dt; if (touches[i * 4 + 2] > 3) touches[i * 4 + 3] = 0; }
    var actif = doigts.size === 1 && vue.z < 1.15 && !doux ? 1 : 0; doigt[2] += (actif - doigt[2]) * Math.min(1, dt * 7);
    incl.vx -= incl.x * dt * 9; incl.vy -= incl.y * dt * 9; var a = Math.exp(-dt * 4.2); incl.vx *= a; incl.vy *= a;
    incl.x = borne(incl.x + incl.vx * dt * 5, -0.24, 0.24); incl.y = borne(incl.y + incl.vy * dt * 5, -0.15, 0.15);
  }

  /* ---------- Chargement ---------- */
  function image(src) { return new Promise(function (ok, non) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { non(new Error(src)); }; i.src = src; }); }
  function avantDelai(p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(r, ms); })]).catch(function () {}); }
  var polices = document.fonts ? avantDelai(Promise.all([document.fonts.load('800 40px "Nunito"'), document.fonts.load('400 40px "Great Vibes"'), document.fonts.load('italic 600 40px "Cormorant Garamond"'), document.fonts.load('400 40px "Aref Ruqaa"', Q.arabe), document.fonts.load('800 40px "Nunito"', LANGUES.join(""))]), 3500) : null;
  function souffler() {                                               // entre deux étapes, la page répond ; et on ne gêne pas le code en train d'être tapé
    return new Promise(function (ok) { (function voir() { if (V && V.ferme && performance.now() - V.touche < 450) setTimeout(voir, 100); else setTimeout(ok, 20); })(); });
  }
  Promise.all([image("photos/lune.jpg"), image("photos/qamary.jpg"), image("photos/qamary-relief.jpg"), polices]).then(function (r) {
    images = { lune: r[0], photo: r[1], relief: r[2] };
    var c = toile2d(270, 630), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(images.relief, 0, 0, 270, 630);
    return [dessinerPlanche, dessinerNom, function () { composer({ l: 270, h: 315, d: x.getImageData(0, 0, 270, 630).data }); }, function () { mesurer(); installer(); tracerCamera(); }]
      .reduce(function (p, etape) { return p.then(souffler).then(etape); }, Promise.resolve());
  }).then(function () {
    charge = true;
    toile.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
    toile.addEventListener("webglcontextrestored", function () { prog = {}; tex = {}; installer(); });
    addEventListener("resize", function () { mesurer(); tracerCamera(); });
    window.Qamary = { figer: function (t, amb, sansImage) { temps = t; if (t < T.fin) { etat = "fige"; textes(t); } else if (etat !== "fini") finir(); if (!sansImage) dessiner(scene(t, amb === undefined ? t : amb)); }, etat: function () { return { etat: etat, t: temps, echelle: echelle, flottant: flottant, familles: window.__compte }; } };
    function montrer() { document.body.classList.remove("accueil"); document.body.classList.add("pret"); lueur = 1; if (fige >= T.fin) { temps = fige; finir(); avant = performance.now(); requestAnimationFrame(boucle); } else window.Qamary.figer(fige); }
    if (fige !== null && !(V && V.ferme)) return montrer();
    etat = "accueil"; dessiner(scene(0, 0)); document.body.classList.add("pret"); $("lune").disabled = false; avant = performance.now();
    if (fige !== null) document.addEventListener("ouvert", montrer); else requestAnimationFrame(boucle);
  }).catch(function (e) { if (window.console) console.error(e); location.replace("portrait.html"); });
})();
