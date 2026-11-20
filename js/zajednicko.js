/* =====================================================================
   zajednicko.js — pomoćne funkcije za svih 5 izgleda statičkog demo-a
   Podaci (window.GALERIJA) dolaze iz js/podaci.js, koji pravi scripts/demo/staticki-demo.ts.
   ===================================================================== */
(function () {
  var G = window.GALERIJA;

  /* Ako je stranica u okviru telefona (telefon.html), sakrij traku demo-a: okvir ima svoja dugmad. */
  if (window.self !== window.top) document.documentElement.classList.add('u-okviru');

  /* ---------- podaci ---------- */
  /** Cena kao na sajtu (isto kao formatEur u src/lib/money.ts): 1.200 € — tačka za hiljade. */
  function cena(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
  }
  /** "100 × 80 cm" */
  function mere(s) { return s.sirina + ' × ' + s.visina + ' cm'; }
  /** Putanja fotografije: 'v' = velika (do 1000 px), 'm' = mala (do 360 px). */
  function foto(s, vel) { return 'slike/' + (vel || 'v') + '/' + s.slug + '.jpg'; }
  function zbirka(slug) { return G.zbirke.filter(function (z) { return z.slug === slug; })[0]; }
  function uZbirci(slug) { return G.slike.filter(function (s) { return s.zbirka === slug; }); }
  /** Dostupne prvo, prodate na kraju (kao na pravoj početnoj strani). */
  function dostupnePrvo(niz) {
    return niz.slice().sort(function (a, b) { return (a.prodato ? 1 : 0) - (b.prodato ? 1 : 0); });
  }

  /* ---------- boje (za Paletu) ----------
     Poređenje "sličnih boja" radi u prostoru CIELAB (kako ih vidi oko), ne u RGB — isto kao src/lib/color/lab.ts. */
  function hexRgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function rgbHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(''); }
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lab(hex) {
    var c = hexRgb(hex).map(lin);
    var x = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047;
    var y = (c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722);
    var z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
    var f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  }
  function deltaE(a, b) { var A = lab(a), B = lab(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); }
  /** Relativna osvetljenost i kontrast po WCAG pravilu (tekst mora imati bar 4,5 : 1). */
  function svetlina(hex) { var c = hexRgb(hex).map(lin); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function kontrast(a, b) { var x = svetlina(a), y = svetlina(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /** Meša dve boje: t = 0 -> a, t = 1 -> b. */
  function mesaj(a, b, t) { var A = hexRgb(a), B = hexRgb(b); return rgbHex(A.map(function (v, i) { return v + (B[i] - v) * t; })); }
  /** Zasićenost (hroma) u CIELAB: mala = siva boja. */
  function hroma(hex) { var L = lab(hex); return Math.hypot(L[1], L[2]); }

  /* ---------- soba u pravoj razmeri (prepis src/lib/room/layout.ts iz M1) ----------
     Vraća kutije u % širine scene; CSS ih crta u cqw, pa scena raste sa ekranom, a razmera ostaje prava. */
  var SOBE = {
    dnevna: { w: 210, h: 85, razmak: 25 },       // sofa
    spavaca: { w: 300, h: 110, razmak: 25 },     // krevet + 2 noćna stočića
    trpezarija: { w: 160, h: 90, razmak: 40 }    // komoda; vaza do 125 cm, pa slika visi više
  };
  var ZID_CM = { siroko: 618, usko: 340 };       // koliko cm zida staje u širinu scene
  var ODNOS = { siroko: 10 / 16, usko: 5 / 4 };  // visina scene / širina
  var SIDRO = { siroko: 44, usko: 50 };          // sredina nameštaja u % širine
  var POD_CM = 55, VRH_CM = 50, IVICA_CM = 20;
  function rasporedSobe(soba, s, ekran) {
    var f = SOBE[soba], zid = ZID_CM[ekran], odnos = ODNOS[ekran];
    var dno = POD_CM + f.h + f.razmak, vrh = dno + s.visina;
    var k = Math.min(1, (odnos * zid) / (vrh + VRH_CM), zid / (s.sirina + 2 * IVICA_CM));
    var zidCm = zid / k, pct = function (cm) { return cm / zidCm * 100; }, sidro = SIDRO[ekran];
    var sw = pct(s.sirina), ivica = pct(IVICA_CM);
    return {
      zidCm: zidCm, visinaScene: odnos * 100,
      slika: { l: Math.min(Math.max(sidro - sw / 2, ivica), 100 - ivica - sw), b: pct(dno), w: sw, h: pct(s.visina) },
      namestaj: { l: sidro - pct(f.w) / 2, b: pct(POD_CM), w: pct(f.w), h: pct(f.h) }
    };
  }

  /* ---------- crtanje sobe ----------
     Napravi sobu u elementu el i vrati {postavi(slika, soba)}. Mere idu u CSS promenljive za
     širok i uzak ekran, a css/soba.css (@container) bira koje važe — kao komponenta RoomScene u M1. */
  var PROZOR = { l: 25, b: 70, w: 105, h: 205 }; // cm; prozor se završava ispod štukature
  function soba(el) {
    el.classList.add('soba-okvir');
    el.innerHTML = '<div class="soba" data-soba="dnevna">' +
      '<div class="s-stuk"></div><div class="s-prozor"></div><div class="s-zrak"></div><div class="s-pod"><i></i></div><div class="s-lajsna"></div>' +
      '<div class="s-nam s-sofa"><span class="back"></span><span class="seat"></span><span class="arm l"></span><span class="arm r"></span><span class="leg l"></span><span class="leg r"></span></div>' +
      '<div class="s-nam s-krevet"><span class="ns l"></span><span class="ns r"></span><span class="head"></span><span class="pil l"></span><span class="pil r"></span><span class="duvet"></span></div>' +
      '<div class="s-nam s-komoda"><span class="body"></span><span class="vase"></span><span class="leg l"></span><span class="leg r"></span></div>' +
      '<div class="s-slika"><img alt=""><div class="s-kota"><span></span></div></div></div>';
    var sc = el.firstChild, okvir = sc.querySelector('.s-slika'), img = okvir.querySelector('img');
    function kutija(ime, k, suf) {
      sc.style.setProperty('--' + ime + '-l' + suf, k.l + 'cqw'); sc.style.setProperty('--' + ime + '-b' + suf, k.b + 'cqw');
      sc.style.setProperty('--' + ime + '-w' + suf, k.w + 'cqw'); sc.style.setProperty('--' + ime + '-h' + suf, k.h + 'cqw');
    }
    return {
      postavi: function (s, imeSobe) {
        var w = rasporedSobe(imeSobe, s, 'siroko'), n = rasporedSobe(imeSobe, s, 'usko');
        var cmW = function (cm) { return cm / w.zidCm * 100 + 'cqw'; }, cmN = function (cm) { return cm / n.zidCm * 100 + 'cqw'; };
        kutija('art', w.slika, ''); kutija('art', n.slika, '-n'); kutija('f', w.namestaj, ''); kutija('f', n.namestaj, '-n');
        sc.style.setProperty('--scene-h', w.visinaScene + 'cqw'); sc.style.setProperty('--scene-h-n', n.visinaScene + 'cqw');
        sc.style.setProperty('--floor', cmW(POD_CM)); sc.style.setProperty('--floor-n', cmN(POD_CM));
        sc.style.setProperty('--cornice', cmW(40)); sc.style.setProperty('--cornice-n', cmN(40));
        sc.style.setProperty('--win-l', cmW(PROZOR.l)); sc.style.setProperty('--win-b', cmW(PROZOR.b + POD_CM));
        sc.style.setProperty('--win-w', cmW(PROZOR.w)); sc.style.setProperty('--win-h', cmW(PROZOR.h));
        sc.dataset.soba = imeSobe;
        if (img.getAttribute('src') !== foto(s, 'v')) img.src = foto(s, 'v');
        img.alt = s.naziv;
        okvir.classList.toggle('uramljena', !!s.ram);
        okvir.querySelector('.s-kota span').textContent = s.sirina + ' cm';
      }
    };
  }
  var IMENA_SOBA = { dnevna: 'Dnevna soba', spavaca: 'Spavaća soba', trpezarija: 'Trpezarija' };
  /** Dugmad za izbor sobe; onChange(ime) se zove na klik. */
  function izborSobe(el, pocetna, onChange) {
    el.classList.add('sobe-izbor'); el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Izaberi sobu');
    el.innerHTML = Object.keys(IMENA_SOBA).map(function (k) {
      return '<button type="button" data-soba="' + k + '" aria-pressed="' + (k === pocetna) + '">' + IMENA_SOBA[k] + '</button>';
    }).join('');
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      el.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      onChange(b.dataset.soba);
    });
  }

  /* ---------- prozor sa slikom ----------
     Otvara se klikom na sliku u bilo kom izgledu: velika fotografija ILI „Pogledaj u sobi“
     (ista soba kao u Bečkom stanu, spec 6.1), podaci, cena sa PDV-om i dostava. */
  var dlg, dlgSoba, dlgSlika, dlgImeSobe = 'dnevna';
  function napraviProzor() {
    dlg = document.createElement('dialog');
    dlg.className = 'dlg';
    dlg.innerHTML = '<button class="dlg-x" type="button" aria-label="Zatvori">×</button><div class="dlg-mreza">' +
      '<div class="dlg-vis"><img class="foto" alt=""><div class="dlg-soba" hidden></div></div>' +
      '<div class="dlg-info"><p class="zb"></p><h2></h2><p class="meta"></p><p class="opis"></p><div class="kup"></div>' +
      '<div class="dlg-pogled"><button type="button" data-p="foto" aria-pressed="true">Fotografija</button><button type="button" data-p="soba" aria-pressed="false">Pogledaj u sobi</button></div>' +
      '<div class="dlg-sobe"></div></div></div>';
    // prozor ide UNUTAR izgleda (element sa data-tema), da nasledi njegove boje i slova (--d-bg, --d-font...)
    (document.querySelector('[data-tema]') || document.body).appendChild(dlg);
    dlg.querySelector('.dlg-x').onclick = function () { dlg.close(); };
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); }); // klik pored prozora zatvara
    dlgSoba = soba(dlg.querySelector('.dlg-soba'));
    izborSobe(dlg.querySelector('.dlg-sobe'), dlgImeSobe, function (k) { dlgImeSobe = k; dlgSoba.postavi(dlgSlika, k); });
    dlg.querySelector('.dlg-pogled').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; pogled(b.dataset.p);
    });
  }
  function pogled(p) {
    var uSobi = p === 'soba';
    dlg.classList.toggle('u-sobi', uSobi);
    dlg.querySelector('.foto').hidden = uSobi;
    dlg.querySelector('.dlg-soba').hidden = !uSobi;
    dlg.querySelectorAll('.dlg-pogled button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.p === p); });
    if (uSobi) dlgSoba.postavi(dlgSlika, dlgImeSobe);
  }
  function otvoriSliku(s, opcije) {
    if (!dlg) napraviProzor();
    dlgSlika = s;
    var z = zbirka(s.zbirka);
    dlg.querySelector('.foto').src = foto(s, 'v');
    dlg.querySelector('.foto').alt = s.naziv;
    dlg.querySelector('.zb').textContent = z ? z.naziv : '';
    dlg.querySelector('h2').textContent = s.naziv;
    dlg.querySelector('.meta').innerHTML = s.tehnika + '<br>' + mere(s) + ', ' + s.godina + (s.ram ? '<br>' + s.ram : '');
    dlg.querySelector('.opis').textContent = s.opis;
    dlg.querySelector('.kup').innerHTML = s.prodato
      ? '<p class="prodato"><span class="tacka"></span>Prodato. Slična slika može da se naruči.</p>'
      : '<p class="cena">' + cena(s.cena) + '</p><p class="mala">sa PDV-om · dostava ' + cena(s.dostava) + ' ili lično preuzimanje u Beču</p>' +
        '<button type="button" class="dlg-kupi">Kupi sliku</button><p class="dlg-poruka">U ovom pregledu kupovina ne radi. U živoj verziji sajta kupuje se probnom karticom, a novac se ne skida.</p>';
    var kupi = dlg.querySelector('.dlg-kupi');
    if (kupi) kupi.onclick = function () { dlg.querySelector('.dlg-poruka').classList.add('vidi'); };
    pogled(opcije && opcije.uSobi ? 'soba' : 'foto');
    if (!dlg.open) dlg.showModal();
  }

  window.Z = {
    G: G, cena: cena, mere: mere, foto: foto, zbirka: zbirka, uZbirci: uZbirci, dostupnePrvo: dostupnePrvo,
    deltaE: deltaE, kontrast: kontrast, mesaj: mesaj, hroma: hroma, svetlina: svetlina,
    rasporedSobe: rasporedSobe, POD_CM: POD_CM, soba: soba, izborSobe: izborSobe, otvoriSliku: otvoriSliku
  };
})();
