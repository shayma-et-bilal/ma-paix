/* Le portrait en mots : LIGNES x PAR_LIGNE « je t'aime » sont écrits un par un.
   Chaque mot est vraiment dessiné ; la photo ne sert qu'à donner leur couleur aux lettres. */
(function () {
  "use strict";
  var P = (window.CADEAU || {}).portrait, Q = window.CADEAU.qamary; P.musique = Q.musique;
  function $(id) { return document.getElementById(id); }

  var LIGNES = 500, PAR_LIGNE = 68, TOTAL = LIGNES * PAR_LIGNE;
  var L = 2400, H = 2800, HL = H / LIGNES, CORPS = HL * 1.32;      // taille du dessin, hauteur de ligne, corps du texte
  var POLICE = '800 ' + CORPS + 'px "Nunito", system-ui, "Noto Sans", sans-serif';
  var FX = P.depart[0] * L, FY = P.depart[1] * H;                  // le point où l'écriture commence
  var ZOOM0 = 17, ZOOM_MAX = 40;
  var T_MOTS = 5.2, T_RECUL = 8.5, T_COULEUR = 3.2;                // durées en secondes
  var LOUPE = 3;                                                   // calque plus fin autour du point de départ
  var doux = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var toile = $("toile"), ctx = toile.getContext("2d");
  var langues = P.langues, nb = langues.length;
  var calque, cc, loupe, cl, gris, couleur, halo, ch;
  var mx = new Float32Array(TOTAL), ml = new Float32Array(TOTAL), me = new Float32Array(TOTAL), mt = new Uint8Array(TOTAL), ordre;
  var vw, vh, dpr, base, milieu;
  var ecrits = 0, temps = 0, avant = 0, fini = false, teinte = 0, eclosion = 0;
  var cam = { x: FX, y: FY, z: ZOOM0 };

  function nombre(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "\u202F"); }
  function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lisse(p) { p = borne(p, 0, 1); return p * p * (3 - 2 * p); }
  function faireToile(l, h) { var c = document.createElement("canvas"); c.width = l; c.height = h; return c; }

  $("titre").textContent = P.titre;
  if (Q.suite && Q.suite.texte) { $("suite").textContent = Q.suite.texte; $("suite").href = Q.suite.page; $("suite").hidden = false; }
  $("chute").textContent = P.chute;
  $("invite").textContent = P.invite;
  $("detail").textContent = "Écrit en " + nb + " langues, par " + P.signature;
  toile.setAttribute("aria-label", P.description);

  /* ---------- Mise en page des mots ---------- */
  function composer() {
    var graine = 1704, i, r, c, k;
    function hasard() { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; }
    cc.font = POLICE;
    var espace = CORPS * 0.24, larg = langues.map(function (t) { return cc.measureText(t).width; });

    // Les premiers mots, un par langue, sont rangés trois par ligne, centrés sur le point de départ
    var l0 = Math.round(FY / HL - nb / 6), debut = [];
    function ranger(r) {
      var total = 0, x = 0, c, i, e;
      for (c = 0; c < PAR_LIGNE; c++) total += larg[mt[r * PAR_LIGNE + c]] + espace;
      e = L / total;                                                  // chaque ligne remplit pile la largeur
      for (c = 0; c < PAR_LIGNE; c++) {
        i = r * PAR_LIGNE + c;
        mx[i] = x; me[i] = e; ml[i] = larg[mt[i]] * e; x += ml[i] + espace * e;
      }
    }
    for (r = 0; r < LIGNES; r++) {
      for (c = 0; c < PAR_LIGNE; c++) mt[r * PAR_LIGNE + c] = hasard() < 0.3 ? 0 : Math.floor(hasard() * nb);   // « Je t'aime » revient plus souvent
      ranger(r);
      k = (r - l0) * 3;
      if (k < 0 || k >= nb) continue;
      c = 1; while (mx[r * PAR_LIGNE + c + 1] < FX) c++;
      var g = r * PAR_LIGNE + c - 1, combien = Math.min(3, nb - k);
      for (i = 0; i < combien; i++) { mt[g + i] = k + i; debut[k + i] = g + i; }
      ranger(r);
      var ecartC = FX - (mx[g] + mx[g + combien - 1] + ml[g + combien - 1]) / 2;
      for (c = 0; c < PAR_LIGNE; c++) mx[r * PAR_LIGNE + c] += ecartC;
    }
    // Ensuite l'écriture s'étend en cercle, avec un bord irrégulier
    var dist = new Float32Array(TOTAL), pris = new Uint8Array(TOTAL), reste = [];
    debut.forEach(function (d) { pris[d] = 1; });
    for (i = 0; i < TOTAL; i++) {
      if (pris[i]) continue;
      var dx = mx[i] + ml[i] / 2 - FX, dy = (Math.floor(i / PAR_LIGNE) + 0.5) * HL - FY;
      dist[i] = Math.sqrt(dx * dx + dy * dy * 0.6) * (0.86 + hasard() * 0.28);
      reste.push(i);
    }
    reste.sort(function (a, b) { return dist[a] - dist[b]; });
    ordre = debut.concat(reste);
  }

  function mot(c, i, e, ox, oy) {
    c.setTransform(e * me[i], 0, 0, e, (mx[i] - ox) * e, ((Math.floor(i / PAR_LIGNE) + 0.8) * HL - oy) * e);
    c.fillText(langues[mt[i]], 0, 0);
  }
  function preparer(c) { c.font = POLICE; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.direction = "ltr"; c.fillStyle = "#fff"; }

  var lx = FX - L / LOUPE / 2, ly = FY - H / LOUPE / 2;
  function ecrireJusqua(n) {
    for (; ecrits < n; ecrits++) {
      var i = ordre[ecrits], y = Math.floor(i / PAR_LIGNE) * HL;
      mot(cc, i, 1, 0, 0);
      if (cl && mx[i] + ml[i] > lx && mx[i] < lx + L / LOUPE && y + HL > ly && y < ly + H / LOUPE) mot(cl, i, LOUPE, lx, ly);
    }
  }

  /* ---------- Photo ---------- */
  function preparerPhoto(img) {
    var l = 900, h = 1050, src = faireToile(l, h), c = src.getContext("2d", { willReadFrequently: true });
    c.drawImage(img, 0, 0, l, h);
    var d = c.getImageData(0, 0, l, h), g = c.createImageData(l, h), a = d.data, b = g.data, table = new Float32Array(256), i, v, f;
    for (i = 0; i < 256; i++) table[i] = 255 * Math.min(1, 1.12 * Math.pow(i / 255, 0.86));   // les vides entre les lettres assombrissent : on compense
    for (i = 0; i < a.length; i += 4) {
      var px = (i / 4 % l) / l - 0.5, py = Math.floor(i / 4 / l) / h - 0.5;
      f = 34 * borne(1.25 - 2.4 * Math.sqrt(px * px + py * py), 0, 1);                       // la lettre reste à peine visible dans le noir
      v = table[Math.round(0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2])];
      b[i] = Math.max(v, f); b[i + 1] = Math.max(v * 0.985, f * 0.9); b[i + 2] = Math.max(v, f); b[i + 3] = 255;
      var lum = Math.max(1, 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]), haut = Math.max(a[i], a[i + 1], a[i + 2], 1);
      var gain = Math.min(v / lum, 255 / haut);                                              // on éclaircit sans changer la teinte
      a[i] = Math.max(a[i] * gain, f); a[i + 1] = Math.max(a[i + 1] * gain, f * 0.9); a[i + 2] = Math.max(a[i + 2] * gain, f);
    }
    couleur = src; c.putImageData(d, 0, 0);
    gris = faireToile(l, h); gris.getContext("2d").putImageData(g, 0, 0);
    halo = faireToile(450, 525); ch = halo.getContext("2d");
  }

  /* ---------- Affichage ---------- */
  function mesurer() {
    vw = window.innerWidth; vh = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 3);
    toile.width = Math.round(vw * dpr); toile.height = Math.round(vh * dpr);
    var couche = vw > vh && vh <= 520;
    var pied = document.body.classList.contains("avec-musique") ? 80 : 0;    // le lecteur prend de la place en bas
    base = (couche ? vh : Math.min((vh - pied) * 0.72, vw * 1.5)) / H;
    milieu = couche ? vh * 0.5 : (vh - pied) * 0.495;
  }

  function dessiner(net) {
    var e = base * cam.z * dpr, ox = cam.x - vw / 2 / (base * cam.z), oy = cam.y - milieu / (base * cam.z);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, toile.width, toile.height);

    var r0 = Math.max(0, Math.floor(oy / HL) - 1), r1 = Math.min(LIGNES - 1, Math.ceil((oy + vh / (base * cam.z)) / HL) + 1);
    var x1 = ox + vw / (base * cam.z), part = borne((x1 - ox) / L, 0, 1), i, r;
    var visibles = Math.min(ecrits, (r1 - r0 + 1) * PAR_LIGNE * part);
    preparer(ctx);
    if (visibles < 700 || (net && cam.z > 1.4)) {
      if (ecrits < 1500) for (i = 0; i < ecrits; i++) mot(ctx, ordre[i], e, ox, oy);
      else for (r = r0; r <= r1; r++) for (i = r * PAR_LIGNE; i < (r + 1) * PAR_LIGNE; i++) {
        if (mx[i] > x1) break;
        if (mx[i] + ml[i] > ox) mot(ctx, i, e, ox, oy);
      }
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingQuality = "high";
      if (cl && cam.z > 2.7) ctx.drawImage(loupe, (lx - ox) * e, (ly - oy) * e, L / LOUPE * e, H / LOUPE * e);
      else {
        ctx.drawImage(calque, -ox * e, -oy * e, L * e, H * e);
        ctx.drawImage(calque, -ox * e, -oy * e, L * e, H * e);     // deux passes : des lettres si petites seraient trop pâles
      }
    }
    // La photo ne colorie que les lettres déjà écrites
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    if (teinte < 1) { ctx.fillStyle = "#f3dcdc"; ctx.fillRect(0, 0, toile.width, toile.height); }
    ctx.globalAlpha = teinte;
    ctx.drawImage(gris, -ox * e, -oy * e, L * e, H * e);
    ctx.globalAlpha = 1;
    if (eclosion >= 1) ctx.drawImage(couleur, -ox * e, -oy * e, L * e, H * e);
    else if (eclosion > 0) {
      var l = halo.width, h = halo.height, ray = eclosion * h * 1.25, g = ch.createRadialGradient(FX / L * l, FY / H * h, ray * 0.45, FX / L * l, FY / H * h, ray);
      g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      ch.globalCompositeOperation = "source-over"; ch.clearRect(0, 0, l, h); ch.drawImage(couleur, 0, 0, l, h);
      ch.globalCompositeOperation = "destination-in"; ch.fillStyle = g; ch.fillRect(0, 0, l, h);
      ctx.drawImage(halo, -ox * e, -oy * e, L * e, H * e);
    }
  }

  /* ---------- Le film ---------- */
  function etat(t) {
    var p = borne((t - T_MOTS) / T_RECUL, 0, 1), n;
    if (t < T_MOTS) n = 1 + Math.floor((nb - 1) * Math.pow(borne((t - 0.9) / (T_MOTS - 1.1), 0, 1), 1.7));
    else n = Math.round(nb * Math.pow(TOTAL / nb, p >= 1 ? 1 : Math.min(1, lisse(p) * 0.97 + p * 0.03)));
    var q = lisse(p);
    cam.z = Math.pow(ZOOM0, 1 - q);
    var k = (1 / cam.z - 1 / ZOOM0) / (1 - 1 / ZOOM0);
    cam.x = FX + (L / 2 - FX) * k; cam.y = FY + (H / 2 - FY) * k;
    teinte = lisse((p - 0.42) / 0.5);
    eclosion = lisse((t - T_MOTS - T_RECUL - 0.3) / T_COULEUR);
    ecrireJusqua(n);
    $("compte").textContent = nombre(ecrits);
  }
  function terminer() {
    fini = true; temps = 1e3; etat(temps);
    loupe = cl = null;                                             // libère la mémoire
    document.body.classList.add("fini"); $("action").textContent = "Revoir";
    demander();
  }
  function film(maintenant) {
    if (fini) return;
    temps += Math.min(0.08, (maintenant - avant) / 1000 || 0); avant = maintenant;
    etat(temps); dessiner(false);
    if (temps > T_MOTS + T_RECUL + 1.2) document.body.classList.add("fini");
    if (temps >= T_MOTS + T_RECUL + 0.3 + T_COULEUR) terminer(); else requestAnimationFrame(film);
  }
  function lancer() {
    fini = false; temps = 0; ecrits = 0; avant = performance.now();
    document.body.classList.remove("fini", "zoome"); $("action").textContent = "Passer";
    cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, L, H);
    loupe = faireToile(L, H); cl = loupe.getContext("2d"); preparer(cl); preparer(cc);
    requestAnimationFrame(film);
  }
  $("action").addEventListener("click", function () {
    if (!fini) return terminer();
    if (cam.z > 1.02) return glisser(L / 2, H / 2, 1);
    if (son) son.restart();
    lancer();
  });

  /* ---------- Zoom : pincer, glisser, molette, double appui, clavier ---------- */
  var prevu = false, repos, anim;
  function demander() {
    if (!fini) return;
    document.body.classList.toggle("zoome", cam.z > 1.15);
    $("action").textContent = cam.z > 1.02 ? "Revenir au portrait" : "Revoir";
    clearTimeout(repos); repos = setTimeout(function () { if (fini) dessiner(true); }, 140);
    if (!prevu) { prevu = true; requestAnimationFrame(function () { prevu = false; if (fini) dessiner(false); }); }
  }
  function cadrer() {
    cam.z = borne(cam.z, 1, ZOOM_MAX);
    var k = 1 - 1 / cam.z;                                         // plus on zoome, plus on peut se déplacer
    cam.x = borne(cam.x, L / 2 * (1 - k), L / 2 * (1 + k)); cam.y = borne(cam.y, H / 2 * (1 - k), H / 2 * (1 + k));
  }
  function zoomer(sx, sy, f) {
    var z = borne(cam.z * f, 1, ZOOM_MAX), a = 1 / (base * cam.z) - 1 / (base * z);
    cam.x += (sx - vw / 2) * a; cam.y += (sy - milieu) * a; cam.z = z; cadrer(); demander();
  }
  function glisser(x, y, z) {
    cancelAnimationFrame(anim);
    if (doux) { cam.x = x; cam.y = y; cam.z = z; cadrer(); return demander(); }
    var d = { x: cam.x, y: cam.y, z: cam.z }, t0 = performance.now();
    (function pas(t) {
      var p = lisse((t - t0) / 700), u = 1 / d.z, v = 1 / z;
      cam.z = d.z * Math.pow(z / d.z, p);
      var k = Math.abs(u - v) < 1e-6 ? p : (1 / cam.z - u) / (v - u);
      cam.x = d.x + (x - d.x) * k; cam.y = d.y + (y - d.y) * k; cadrer(); demander();
      if (p < 1) anim = requestAnimationFrame(pas);
    })(t0);
  }
  var doigts = new Map(), ecart = 0, bouge = 0, dernier = { t: 0, x: 0, y: 0 };
  function centre() { var x = 0, y = 0; doigts.forEach(function (d) { x += d.x; y += d.y; }); return { x: x / doigts.size, y: y / doigts.size }; }
  function distance() { var d = Array.from(doigts.values()); return d.length < 2 ? 0 : Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y); }
  toile.addEventListener("pointerdown", function (e) {
    if (!fini) return;
    cancelAnimationFrame(anim); toile.setPointerCapture(e.pointerId);
    if (!doigts.size) bouge = 0; else bouge = 99;
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); ecart = distance();
  });
  toile.addEventListener("pointermove", function (e) {
    if (!doigts.has(e.pointerId)) return;
    var a = centre(); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); var b = centre();
    bouge += Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    cam.x -= (b.x - a.x) / (base * cam.z); cam.y -= (b.y - a.y) / (base * cam.z);
    var d = distance(); zoomer(b.x, b.y, ecart && d ? d / ecart : 1); ecart = d;
  });
  function leve(e) {
    if (!doigts.delete(e.pointerId)) return;
    ecart = distance();
    if (doigts.size || bouge > 8 || e.type !== "pointerup") return;
    var t = performance.now();
    if (t - dernier.t < 350 && Math.hypot(e.clientX - dernier.x, e.clientY - dernier.y) < 40) {
      dernier.t = 0;
      if (cam.z > 1.5) glisser(L / 2, H / 2, 1);
      else glisser(cam.x + (e.clientX - vw / 2) / (base * cam.z), cam.y + (e.clientY - milieu) / (base * cam.z), 18);
    } else dernier = { t: t, x: e.clientX, y: e.clientY };
  }
  toile.addEventListener("pointerup", leve); toile.addEventListener("pointercancel", leve);
  toile.addEventListener("wheel", function (e) { e.preventDefault(); if (fini) zoomer(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0022)); }, { passive: false });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });   // Safari : pas de zoom de la page entière
  toile.addEventListener("keydown", function (e) {
    if (!fini) return;
    var pas = 70 / (base * cam.z), k = e.key;
    if (k === "+" || k === "=") zoomer(vw / 2, milieu, 1.5); else if (k === "-") zoomer(vw / 2, milieu, 1 / 1.5);
    else if (k === "0" || k === "Escape") glisser(L / 2, H / 2, 1);
    else if (k.indexOf("Arrow") === 0) { cam.x += k === "ArrowLeft" ? -pas : k === "ArrowRight" ? pas : 0; cam.y += k === "ArrowUp" ? -pas : k === "ArrowDown" ? pas : 0; cadrer(); demander(); }
    else return;
    e.preventDefault();
  });
  window.addEventListener("resize", function () { mesurer(); if (fini) demander(); });

  /* ---------- Musique : lecteur officiel Spotify ---------- */
  // L'écriture démarre avec la musique, qu'on touche « Commencer » ou le lecteur lui-même.
  var son = null, pret = false, joue = false, parti = false, sansAttendre = !P.musique;
  function ouvrir() { if (pret && (son || sansAttendre)) $("commencer").disabled = false; }
  function commencer() {
    if (parti || !pret) return;
    parti = true; document.body.classList.remove("attente");
    if (doux) terminer(); else lancer();
  }
  $("commencer").addEventListener("click", function () {
    this.disabled = true;
    if (!son || joue) return commencer();
    son.play();
    setTimeout(commencer, 2500);                                   // la musique tarde ou ne part pas : on commence quand même
  });
  if (P.musique) {
    document.body.classList.add("avec-musique"); $("musique").hidden = false;
    window.onSpotifyIframeApiReady = function (api) {
      api.createController($("lecteur"), { uri: P.musique, width: "100%", height: 80, theme: "dark" }, function (c) {
        c.addListener("ready", function () { son = c; ouvrir(); });
        c.addListener("playback_started", function () { joue = true; commencer(); });
      });
    };
    var sc = document.createElement("script"); sc.src = "https://open.spotify.com/embed/iframe-api/v1"; sc.async = true;
    sc.onerror = function () { document.body.classList.remove("avec-musique"); $("musique").hidden = true; sansAttendre = true; ouvrir(); if (pret) { mesurer(); demander(); } };
    document.body.appendChild(sc);
    setTimeout(function () { sansAttendre = true; ouvrir(); }, 4000);   // réseau lent : on ne bloque pas la page
  }

  /* ---------- Départ ---------- */
  var photo = new Image();
  var photoPrete = new Promise(function (ok, non) { photo.onload = ok; photo.onerror = non; });
  photo.src = P.photo;
  var police = document.fonts ? Promise.race([document.fonts.load('800 20px "Nunito"'), new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () {}) : null;
  Promise.all([photoPrete, police]).then(function () {
    mesurer(); preparerPhoto(photo);
    calque = faireToile(L, H); cc = calque.getContext("2d"); preparer(cc);
    composer();
    pret = true; ouvrir();
    if (!P.musique || joue) commencer();
  }).catch(function () {
    document.body.classList.remove("attente");
    $("chute").textContent = "La photo n’a pas pu se charger. Recharge la page.";
    document.body.classList.add("fini");
  });
})();
