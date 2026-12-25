/* T238 "Rak Bersegel" dan T239 (rak hari ini, cocokkan dengan Accurate): tampilan baru stock opname. Modul OPB, dipasang dari index.html hanya di tampilan baru (CBR.baru).
   Hitungan, antrean, dan pengiriman tetap di index.html; di sini hanya cara menggambar layar sesi, layar rak, lembar hitung, dan pencocokan. */
var OPB = (function () {
  'use strict';
  var A = null, el = null, hari = {}, cocok = null, segelBaru = '', KN = 'sctk_rak_hari';
  function nHari() { try { return Math.min(Math.max(parseInt(localStorage.getItem(KN), 10) || 5, 1), 20); } catch (e) { return 5; } }
  function teksRak(t) { return A.bersihAwalan(t, 'rak'); }
  function jam(w) { var t = String(w || ''); if (t.length < 16) { return ''; } var h = A.waktuLokal().substr(0, 10); return t.substr(0, 10) === h ? t.substr(11, 5).replace(':', '.') : t.substr(8, 2) + '/' + t.substr(5, 2); }
  function panggil(n) { return String(n || '').trim().split(/\s+/)[0].substr(0, 10); }
  function keSesi() { A.opTampil = { nama: 'sesi', q: '' }; A.opRender(); window.scrollTo(0, 0); }
  function keRak(k) { A.opTampil = { nama: 'rak', rak: k }; A.opRender(); window.scrollTo(0, 0); }

  /** Keadaan satu rak: sudah, total, selisih, siapa dan kapan terakhir. */
  function keadaan(r, peta) {
    var o = { total: r.items.length, sudah: 0, sel: 0, oleh: '', waktu: '', olehs: {} };
    r.items.forEach(function (it) {
      var x = peta[A.kunciKode(it.kode)]; if (!A.sudahHitung(x)) { return; }
      o.sudah++;
      var j = x.status === 'Tidak ditemukan' ? 0 : A.efektif(x), w = String(x.waktuUlang && x.ulang !== null && x.ulang !== undefined ? x.waktuUlang : x.waktu || '') || (x.menunggu ? A.waktuLokal() : ''), n = (x.ulang !== null && x.ulang !== undefined && x.olehUlang) || x.oleh || '';
      if (Math.abs(j - A.stokSistem(it, x)) > 1e-9) { o.sel++; }
      if (n) { o.olehs[n] = 1; } if (w >= o.waktu) { o.waktu = w; o.oleh = n; }
    });
    o.segel = o.total > 0 && o.sudah === o.total; return o;
  }
  function ketSegel(k) { return k.segel ? [k.sel ? k.sel + ' selisih' : panggil(k.oleh), jam(k.waktu)].filter(Boolean).join(' ') : k.sudah + '/' + k.total; }
  /** Tulisan lakban di kotak dinding: sempit, jadi hanya jumlah selisih atau jam. */
  function ketDinding(k) { return k.segel ? (k.sel ? k.sel + ' selisih' : jam(k.waktu) || 'selesai') : k.sudah + '/' + k.total; }
  /** Isian kotak rak untuk CBR.gambarRak. */
  function kotak(k, kunci) {
    if (!k) { return { kls: 'luar', ket: 'tidak dihitung', aria: 'tidak dihitung' }; }
    return { kls: (k.segel ? 'segel' + (k.sel ? ' beda' : '') : k.sudah ? 'separuh' : 'buka') + (segelBaru === kunci ? ' barusegel' : ''), ket: ketDinding(k),
      aria: k.segel ? 'tersegel, ' + k.total + ' barang, ' + (k.sel ? k.sel + ' selisih, ' : '') + 'oleh ' + k.oleh : k.sudah + ' dari ' + k.total + ' barang sudah dihitung', isi: k.segel || !k.sudah ? [] : [el('u', { style: 'width:' + Math.round(k.sudah * 100 / k.total) + '%' })] };
  }
  function semuaRak(peta) { return A.rakBerlingkup().map(function (r) { return { r: r, k: keadaan(r, peta) }; }); }
  function berikutnya(R, kunci) {
    var h = (hari.rak || []).map(function (x) { return A.norm(teksRak(x.rak)); }), i = -1, n;
    R.forEach(function (x, j) { if (x.r.kunci === kunci) { i = j; } });
    if (h.indexOf(kunci) >= 0) { for (n = 0; n < h.length; n++) { var c = R.filter(function (x) { return x.r.kunci === h[n] && !x.k.segel && x.r.kunci !== kunci; })[0]; if (c) { return c.r; } } }
    for (n = 1; n < R.length; n++) { var y = R[(i + n) % R.length]; if (!y.k.segel && !y.r.tanpa) { return y.r; } }
    return null;
  }

  /* ---------- pencarian barang untuk dihitung ---------- */
  function kotakCari(box, berjalan) {
    var inp = el('input', { type: 'search', placeholder: 'Hitung barang apa?', 'aria-label': 'Cari barang untuk dihitung', autocomplete: 'off', autocapitalize: 'none', enterkeyhint: 'search' }), hasil = el('div', { class: 'tingkat' }), L = [], T = A.opTampil;
    inp.value = T.q || '';
    var x = el('button', { type: 'button', class: 'hapus-q', 'aria-label': 'Hapus teks pencarian', text: '×' });
    function gambar() {
      T.q = inp.value; x.hidden = !inp.value; hasil.innerHTML = ''; L = []; hasil.style.display = A.norm(inp.value) ? '' : 'none'; H('mencari', !!A.norm(inp.value));
      if (!A.norm(inp.value)) { return; }
      var bukan = function (z) { return z.jenis !== 'Jasa'; }; L = A.cari(inp.value).filter(bukan); if (!L.length) { L = A.cariKira(inp.value, []).filter(bukan); } L = L.slice(0, 30); A.opKonteks = L;
      if (!L.length) { hasil.appendChild(el('p', { class: 'ktr', style: 'padding:12px 0', text: 'Tidak ada barang yang cocok.' })); }
      var p = A.hasilPeta(); L.forEach(function (it) { hasil.appendChild(A.barisOp(it, p, L, 'cari')); });
    }
    inp.addEventListener('input', function () { T.catatan = null; var e = A.$('opCatatan'); if (e) { e.style.display = 'none'; } gambar(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (L.length) { A.bukaHitung(L[0], L, 'cari'); } } });
    x.addEventListener('mousedown', function (e) { e.preventDefault(); });
    x.addEventListener('click', function () { inp.value = ''; gambar(); inp.focus(); });
    var sc = el('button', { type: 'button', class: 'tb2 utm', id: 'opScan', text: 'Scan', onclick: A.mulaiScan }); if (!berjalan) { sc.disabled = true; inp.disabled = true; }
    box.appendChild(el('div', { class: 'opcr' }, [el('div', { class: 'op-cari' }, [el('div', { class: 'kotak-input' }, [inp, x])]), sc]));
    if (!A.norm(T.q) && T.tadi && T.tadi.q) { box.appendChild(el('button', { type: 'button', class: 'taut', id: 'opTadi', text: 'Hasil tadi: ' + T.tadi.q + ' (' + T.tadi.n + ')', onclick: function () { inp.value = T.tadi.q; gambar(); inp.focus(); } })); }
    box.appendChild(hasil); gambar();
    return inp;
  }
  function H(k, v) { var e = A.$('hasil').querySelector('.ops'); if (e) { e.classList.toggle(k, v); } }

  /* ---------- layar sesi ---------- */
  function sesi() {
    var s = A.opData.sesi, peta = A.hasilPeta(), admin = A.modeAdmin(), jalan = s.status === 'Berjalan', R = semuaRak(peta), nyata = R.filter(function (x) { return !x.r.tanpa; }), segel = nyata.filter(function (x) { return x.k.segel; }).length, P = A.progres(peta, A.lingkup());
    var box = A.opAwal(s.nama, { teks: 'Daftar sesi', aksi: A.opDaftar }), w = el('div', { class: 'ops' }); box.appendChild(w); box.querySelector('.rak-judul').classList.add('jds');
    w.appendChild(el('p', { class: 'ktr rd', text: s.tipe + ', ' + A.statusSesiTeks(s) + '. Dibuat ' + String(s.dibuat).substr(0, 10) + ' oleh ' + s.oleh + '.' }));
    if (!jalan) { w.appendChild(el('p', { class: 'info peringatan', text: s.status === 'Diterapkan' ? 'Sesi ini sudah selesai.' : 'Sesi ini sudah ditutup. Hitungan baru tidak diterima.' })); }
    var inp = kotakCari(w, jalan), cat = A.opCatatanEl(); if (cat) { w.appendChild(cat); }
    w.appendChild(A.opBarSinkron());
    var isi = el('div', { class: 'opi' }); w.appendChild(isi);
    isi.appendChild(el('div', { class: 'mj2' }, [el('p', { class: 'mjb' }, [String(segel), el('span', { text: ' dari ' + nyata.length + ' rak tersegel' })]), el('div', { class: 'bsg', role: 'progressbar', 'aria-label': 'Barang yang sudah dihitung', 'aria-valuenow': String(P.total ? Math.round(P.sudah * 100 / P.total) : 0), 'aria-valuemin': '0', 'aria-valuemax': '100' }, [el('i', { style: 'width:' + (P.total ? P.sudah * 100 / P.total : 0) + '%' })]),
      el('p', { class: 'ktr' }, [A.ribu(P.sudah) + ' dari ' + A.ribu(P.total) + ' barang sudah dihitung. ', el('span', { id: 'opUmur', class: 'rd', text: A.umurTeks() })])]));
    if (jalan) { isi.appendChild(rakHari(R)); }
    /* yang perlu ditindaklanjuti */
    var ulang = 0, tak = 0, tm = 0, buf = 0; A.lingkup().forEach(function (it) { var r = peta[A.kunciKode(it.kode)]; if (A.butuhUlang(it, r)) { ulang++; } if (it.buf > 0 && !A.sudahHitung(r)) { buf++; } });
    Object.keys(peta).forEach(function (k) { if (peta[k].status === 'Temuan') { tm++; } if (peta[k].status === 'Belum diketahui') { tak++; } });
    function ke(t) { return function () { A.opTampil = t; A.opRender(); window.scrollTo(0, 0); }; }
    function bt(n, t, f, mati) { var b = el('button', { type: 'button', class: 'tl' + (n ? '' : ' nol'), onclick: f }, [n === null ? null : el('b', { text: A.ribu(n) }), el('span', { text: t })]); if (mati) { b.disabled = true; } return b; }
    isi.appendChild(el('div', { class: 'tls' }, [bt(P.total - P.sudah, 'Belum dihitung', ke({ nama: 'belum', q: '', rakF: '', sembunyiNol: false })), buf ? bt(buf, 'Buffer paket belum dihitung', ke({ nama: 'belum', q: '', rakF: '', sembunyiNol: false, bufOnly: true })) : null, bt(ulang, 'Perlu hitung ulang', ke({ nama: 'ulang' })), bt(tak, 'Belum diketahui', ke({ nama: 'tinjau', saring: 'tak' })), bt(tm, 'Barang temuan', ke({ nama: 'temuan' }))]));
    isi.appendChild(el('div', { class: 'aks2', style: 'margin:0 0 34px' }, [tombol('Tambah barang temuan', A.formTemuan, !jalan), tombol('Segarkan data', function () { A.opMuat(s.id).then(A.opRender).catch(function (e) { A.setInfo(A.galatOp(e), 'galat'); }); })]));
    /* semua rak */
    var D = CBR.dinding(), KM = {}; R.forEach(function (x) { KM[x.r.kunci] = x.k; });
    var d = el('div', { class: 'dnd opn' });
    D.grup.forEach(function (gr) {
      var a = gr.isi.filter(function (o) { return KM[o.k]; }), sg = a.filter(function (o) { return KM[o.k].segel; }).length;
      d.appendChild(el('section', { class: 'grp' + (gr.g ? '' : ' lbr') }, [el('h2', {}, [gr.g ? 'Rak ' + gr.g : 'Tempat lain', el('small', { text: sg === a.length && a.length ? 'semua tersegel' : sg + ' dari ' + a.length + ' tersegel' })]), CBR.gambarRak(gr, function (o) { return kotak(KM[o.k], o.k); }, function (o) { if (KM[o.k]) { keRak(o.k); } })]));
    });
    isi.appendChild(d);
    var tp = R.filter(function (x) { return x.r.tanpa; })[0]; if (tp) { isi.appendChild(el('div', { class: 'aks2' }, [tombol('Tanpa rak (' + tp.k.sudah + '/' + tp.k.total + ')', function () { keRak(tp.r.kunci); })])); isi.appendChild(el('p', { class: 'ktr rd', text: tp.k.total + ' barang belum punya rak.' + (admin ? ' Isi raknya lewat lembar hitung, tombol "Isi / pindah rak".' : ' Beri tahu admin agar raknya diisi.') })); }
    if (admin) {
      isi.appendChild(el('h3', { class: 'jdk', text: 'Khusus admin' }));
      var L = [tombol('Tinjau selisih', ke({ nama: 'tinjau', saring: 'selisih' })), tombol('Cocokkan dengan Accurate', ke({ nama: 'cocok' })), tombol('Unduh Excel', function () { A.opUnduh('xlsx'); }), tombol('Unduh PDF', function () { A.opUnduh('pdf'); }),
        jalan ? tombol('Tutup sesi', function () { A.opTutup(); }) : tombol('Selesaikan sesi', function () { A.opTerapkan(false); }, s.status === 'Diterapkan')];
      if (!jalan) { L.push(tombol('Hapus sesi', A.opHapusSesi)); }
      isi.appendChild(el('div', { class: 'aks2' }, L));
    }
    segelBaru = ''; H('mencari', !!A.norm(A.opTampil.q));
    if (A.opTampil.fokusCari) { A.opTampil.fokusCari = false; if (!sentuh() || A.norm(A.opTampil.q)) { inp.focus(); } }
  }
  function tombol(t, f, mati) { var b = el('button', { type: 'button', class: 'tb2', text: t, onclick: f }); if (mati) { b.disabled = true; } return b; }
  function sentuh() { return window.matchMedia && matchMedia('(pointer:coarse)').matches; }

  /* ---------- T239: rak hari ini ---------- */
  function alasan(x) {
    var a = [];
    a.push(x.belumPernah === x.n ? 'belum pernah dihitung' : x.hari >= 60 ? 'lebih dari 60 hari tidak dihitung' : x.hari > 0 ? 'rata-rata ' + x.hari + ' hari sejak dihitung' : 'baru dihitung');
    if (x.sel) { a.push(x.sel + ' barang pernah selisih'); } if (x.buf) { a.push('ada barang buffer'); } if (x.sering) { a.push('sering keluar masuk'); }
    return a.join(', ');
  }
  function rakHari(R) {
    var id = A.opData.sesi.id, w = el('section', { class: 'rhr', id: 'rakHari' }), n = nHari();
    if (hari.id !== id || hari.n !== n || hari.hari !== A.waktuLokal().substr(0, 10)) {
      if (hari.minta !== id + n) { hari = { minta: id + n }; A.postOp('rak_hari', { sesi: id, n: n }).then(function (d) { hari = { id: id, n: n, hari: A.waktuLokal().substr(0, 10), rak: d.rak, sisa: d.sisaRak }; var e = A.$('rakHari'); if (e && A.opTampil.nama === 'sesi') { e.replaceWith(rakHari(semuaRak(A.hasilPeta()))); } }, function () { hari = { id: id, n: n, hari: A.waktuLokal().substr(0, 10), rak: null }; }); }
      return w;
    }
    if (!hari.rak || !hari.rak.length) { return w; }
    var KM = {}; R.forEach(function (x) { KM[x.r.kunci] = x; });
    var L = hari.rak.map(function (x) { return { x: x, m: KM[A.norm(teksRak(x.rak))] }; }).filter(function (z) { return z.m; }), sg = L.filter(function (z) { return z.m.k.segel; }).length;
    var pil = el('select', { 'aria-label': 'Jumlah rak per hari' }, [3, 5, 8, 10, 15].map(function (v) { return el('option', { value: String(v), text: v + ' rak' }); })); pil.value = String(n); if (!pil.value) { pil.value = '5'; }
    pil.addEventListener('change', function () { try { localStorage.setItem(KN, pil.value); } catch (e) { /* abaikan */ } A.opRender(); });
    w.appendChild(el('div', { class: 'jdl2' }, [el('h3', { text: sg === L.length ? 'Rak hari ini sudah selesai' : 'Rak hari ini, ' + sg + ' dari ' + L.length + ' tersegel' }), pil]));
    w.appendChild(el('div', { class: 'rhl' }, L.map(function (z) {
      var k = z.m.k, t = teksRak(z.x.rak);
      return el('button', { type: 'button', class: 'rh1 ' + kotak(k, z.m.r.kunci).kls, onclick: function () { keRak(z.m.r.kunci); } }, [el('b', { class: t.length > 7 ? 'pj' : '', text: t }), el('span', { class: 'tp3', text: ketSegel(k) + (k.segel ? '' : ' barang') }), el('small', { text: alasan(z.x) })]);
    })));
    return w;
  }

  /* ---------- layar satu rak ---------- */
  function rak(kunci) {
    var R = semuaRak(A.hasilPeta()), x = R.filter(function (z) { return z.r.kunci === kunci; })[0], nm = x ? (x.r.tanpa ? 'Tanpa rak' : teksRak(x.r.nama)) : 'Rak';
    var box = A.opAwal(nm, { teks: A.opData.sesi.nama, aksi: keSesi }); if (!x) { box.appendChild(el('p', { class: 'info peringatan', text: 'Rak tidak ditemukan.' })); return; }
    var k = x.k, peta = A.hasilPeta(), w = el('div', { class: 'ops' }); box.appendChild(w); box.querySelector('.rak-judul').classList.add('jdr');
    var nx = berikutnya(R, kunci), bn = nx ? el('button', { type: 'button', class: 'tb2' + (k.segel ? ' utm' : ''), id: 'rakNext', text: 'Rak berikutnya, ' + teksRak(nx.nama), onclick: function () { keRak(nx.kunci); } }) : null;
    if (k.segel) {
      w.appendChild(el('div', { class: 'sgl' + (k.sel ? ' beda' : '') + (segelBaru === kunci ? ' barusegel' : ''), role: 'status' }, [el('div', { class: 'lkb' }, [el('b', { text: 'Tersegel' }), el('span', { text: Object.keys(k.olehs).join(', ') + (jam(k.waktu) ? ', ' + jam(k.waktu) : '') })]), el('p', { text: k.total + ' barang dihitung, ' + (k.total - k.sel) + ' cocok' + (k.sel ? ', ' + k.sel + ' selisih' : '') + '.' })]));
      segelBaru = '';
    } else { w.appendChild(el('div', { class: 'mj2' }, [el('p', { class: 'mjb kc3' }, [String(k.sudah), el('span', { text: ' dari ' + k.total + ' barang' })]), el('div', { class: 'bsg' }, [el('i', { style: 'width:' + k.sudah * 100 / k.total + '%' })])])); }
    var urut = x.r.items.slice().sort(A.urutLetak), belum = urut.filter(function (it) { return !peta[A.kunciKode(it.kode)]; });
    w.appendChild(el('div', { class: 'aks2', style: 'margin:0 0 14px' }, [belum.length && A.opData.sesi.status === 'Berjalan' ? el('button', { type: 'button', class: 'tb2 utm', id: 'mulaiHitung', text: (k.sudah ? 'Lanjut hitung, ' : 'Mulai hitung, ') + belum.length + ' barang', onclick: function () { A.bukaHitung(belum[0], urut, 'rak'); } }) : null, bn]));
    var cat = A.opCatatanEl(); if (cat) { w.appendChild(cat); }
    w.appendChild(A.opBarSinkron()); A.opKonteks = urut; A.kelompokTingkat(w, x.r.items, peta);
    var h4 = w.querySelectorAll('.tingkat>h4'); if (h4.length === 1 && /belum diisi/.test(h4[0].textContent)) { h4[0].remove(); }
  }

  /* ---------- lembar hitung: angka besar, papan angka sendiri di HP ---------- */
  function hias(it, konteks, asal, sebelumSegel) {
    var m = A.$('formModal'), f = m.querySelector('.form-kotak'); if (!f || !m.classList.contains('buka')) { return; }
    f.classList.add('hb'); var inp = f.querySelector('.op-jumlah input'), kaki = f.querySelector('.form-tombol'), isi = f.querySelector('.form-isi');
    /* urutan di rak ini */
    var r = A.rakBerlingkup().filter(function (z) { return z.kunci === A.norm(teksRak(it.rak || '')); })[0];
    if (r) { var k = keadaan(r, A.hasilPeta()); f.querySelector('.sheet-kepala h3').textContent = teksRak(r.nama); f.querySelector('.sheet-kepala h3').insertAdjacentElement('afterend', el('span', { class: 'hbp', text: 'sudah ' + k.sudah + ' dari ' + k.total })); }
    var ctt = isi.querySelector('input[aria-label="Catatan"]'), cp = isi.querySelectorAll('.op-cepat');
    if (cp[1]) { var j = cp[1].previousElementSibling, dt = el('details', { class: 'lipat' }, [el('summary', { text: 'Lengkapi data barang ini' })]); isi.appendChild(dt); dt.appendChild(cp[1]); if (j && j.classList.contains('meta')) { j.remove(); } }
    if (cp[0]) { isi.insertBefore(cp[0], ctt); }
    var ny = kaki.querySelector('.lagi'); if (ny) { kaki.querySelector('[type=submit]').classList.add('kd2'); }
    if (sentuh()) {
      inp.setAttribute('inputmode', 'none');
      var pd = el('div', { class: 'pad', role: 'group', 'aria-label': 'Papan angka' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'Hapus'].map(function (t) {
        var b = el('button', { type: 'button', class: t === 'Hapus' ? 'hps' : null, text: t, 'aria-label': t === 'Hapus' ? 'Hapus satu angka' : t === ',' ? 'Koma' : t }); b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () {
          var a = inp.selectionStart, z = inp.selectionEnd, v = inp.value; if (a === null || a === undefined || document.activeElement !== inp) { a = z = v.length; }
          if (t === 'Hapus') { if (a === z && a > 0) { a--; } v = v.slice(0, a) + v.slice(z); } else { if (t === ',' && (v.slice(0, a) + v.slice(z)).indexOf(',') >= 0) { return; } v = v.slice(0, a) + t + v.slice(z); a++; }
          inp.value = v; inp.focus(); try { inp.setSelectionRange(a, a); } catch (e) { /* abaikan */ } inp.dispatchEvent(new Event('input'));
        }); return b;
      }));
      isi.insertBefore(pd, isi.querySelector('.op-selisih').nextSibling);
      inp.focus(); inp.select();
    }
    f._rak = r ? r.kunci : ''; f._belum = r ? !keadaan(r, A.hasilPeta()).segel : false; terakhirRak = { k: f._rak, belum: f._belum };
  }
  var terakhirRak = null;
  /** Dipanggil sesudah satu hitungan disimpan: bila raknya baru saja penuh, tampilkan layar rak yang tersegel. true = lembar berikutnya tidak perlu dibuka. */
  function sesudahSimpan(asal) {
    var t = terakhirRak; if (!t || !t.k || !t.belum) { return false; }
    var r = A.rakBerlingkup().filter(function (z) { return z.kunci === t.k; })[0]; if (!r || !keadaan(r, A.hasilPeta()).segel) { return false; }
    segelBaru = t.k; terakhirRak = null;
    if (asal === 'rak' && A.opTampil.nama === 'rak') { A.opRender(); window.scrollTo(0, 0); return true; }
    A.opRender(); return false;
  }

  /* ---------- T239: cocokkan dengan Accurate ---------- */
  function muatXlsx() {
    if (window.XLSX) { return Promise.resolve(); }
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = function () { no(new Error('Pembaca Excel tidak termuat. Periksa internet, lalu pilih filenya lagi.')); }; document.head.appendChild(s); });
  }
  var AL = { kode: ['kode barang', 'kode', 'no. barang', 'no barang'], nama: ['nama barang', 'nama', 'deskripsi barang'], acc: ['stok accurate', 'stock accurate', 'qty accurate', 'accurate', 'kuantitas', 'qty', 'jumlah', 'stok', 'stock'], moka: ['stok moka', 'stock moka', 'qty moka', 'moka'], total: ['total stok', 'total stock', 'total'] };
  function bacaFile(a) {
    var hb = -1, hd = [], m = {}, i, k;
    for (i = 0; i < Math.min(a.length, 15) && hb < 0; i++) { var h = (a[i] || []).map(function (x) { return String(x).trim().toLowerCase(); }); if (AL.kode.some(function (n) { return h.indexOf(n) >= 0; })) { hb = i; hd = h; } }
    if (hb < 0) { throw new Error('Baris judul dengan kolom "Kode Barang" tidak ditemukan di file ini.'); }
    for (k in AL) { m[k] = -1; AL[k].forEach(function (n) { if (m[k] < 0) { m[k] = hd.indexOf(n); } }); }
    if (m.acc < 0 && m.total < 0) { throw new Error('Kolom jumlah tidak ditemukan. Beri judul "Stok Accurate" (dan "Stok Moka" bila ada).'); }
    var out = {}, n = 0;
    for (i = hb + 1; i < a.length; i++) {
      var r = a[i] || [], kd = String(r[m.kode] === undefined ? '' : r[m.kode]).trim(), kk = A.kunciKode(kd); if (!kk) { continue; }
      var q = m.acc >= 0 ? (A.angka(r[m.acc]) || 0) + (m.moka >= 0 ? A.angka(r[m.moka]) || 0 : 0) : A.angka(r[m.total]) || 0;
      if (out[kk]) { out[kk].q = A.bulat3(out[kk].q + q); } else { out[kk] = { kode: kd, nama: m.nama >= 0 ? String(r[m.nama] || '').trim() : '', q: A.bulat3(q) }; n++; }
    }
    if (!n) { throw new Error('Tidak ada baris barang di file ini.'); }
    return { isi: out, n: n, moka: m.moka >= 0 };
  }
  /** Bandingkan: fisik (dasar 'kini' = stok sekarang di Gudang yang sudah mengikuti hitungan, 'hitung' = angka pada jam dihitung) dengan file. */
  function bandingkan() {
    var peta = A.hasilPeta(true), out = { beda: [], sama: [], belum: [], tanpaFile: [], hanyaFile: [] }, ada = {};
    A.lingkup().forEach(function (it) {
      var kk = A.kunciKode(it.kode), r = peta[kk], f = cocok.file.isi[kk]; if (ada[kk]) { return; } ada[kk] = 1;
      if (!A.sudahHitung(r)) { if (f) { out.belum.push({ it: it, f: f.q }); } return; }
      var h = r.status === 'Tidak ditemukan' ? 0 : A.efektif(r), kini = A.angka(it.stok), fis = cocok.dasar === 'hitung' || isNaN(kini) ? h : kini;
      if (!f) { out.tanpaFile.push({ it: it, r: r, fis: fis }); return; }
      var d = A.bulat3(fis - f.q); out[d === 0 ? 'sama' : 'beda'].push({ it: it, r: r, fis: fis, f: f.q, d: d });
    });
    Object.keys(cocok.file.isi).forEach(function (k) { if (!ada[k]) { out.hanyaFile.push({ it: { nama: cocok.file.isi[k].nama || '(tanpa nama)', kode: cocok.file.isi[k].kode, rak: '' }, f: cocok.file.isi[k].q }); } });
    out.beda.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d) || a.it.nama.localeCompare(b.it.nama, 'id'); });
    return out;
  }
  function layarCocok() {
    var s = A.opData.sesi, box = A.opAwal('Fisik dan Accurate', { teks: s.nama, aksi: keSesi }), w = el('div', { class: 'ops ckk' }); box.appendChild(w); box.querySelector('.rak-judul').classList.add('jds');
    if (cocok && cocok.sesi !== s.id) { cocok = null; }
    var f = el('input', { type: 'file', id: 'ckFile', accept: '.xlsx,.xls,.csv', class: 'sr' });
    f.addEventListener('change', function () {
      var file = f.files && f.files[0]; if (!file) { return; } A.setInfo('Membaca ' + file.name + '…');
      Promise.all([muatXlsx(), A.ambilTerbaru().catch(function () { /* pakai data yang ada */ })]).then(function () { return file.arrayBuffer(); }).then(function (b) {
        var wb = XLSX.read(new Uint8Array(b), { type: 'array' }), x = bacaFile(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: true }));
        cocok = { sesi: s.id, nama: file.name, file: x, dasar: 'kini', saring: 'beda', batas: 100 }; A.setInfo(''); A.opRender();
      }).catch(function (e) { A.setInfo((e && e.message) || 'File tidak bisa dibaca. Gunakan .xlsx atau .csv.', 'galat'); });
    });
    w.appendChild(f);
    var pilih = el('label', { class: 'tb2' + (cocok ? '' : ' utm'), 'for': 'ckFile', text: cocok ? 'Ganti file' : 'Pilih file stok dari Accurate' });
    if (!cocok) { w.appendChild(el('p', { class: 'ktr', style: 'max-width:640px;margin:0 0 18px', text: 'Pilih file Excel atau CSV stok perusahaan. Kolom yang dibaca: Kode Barang, Stok Accurate, dan Stok Moka bila ada (dijumlahkan). File hanya dibaca di perangkat ini, tidak dikirim ke mana pun, dan tidak mengubah stok.' })); w.appendChild(pilih); return; }
    var B = bandingkan(), n = B.beda.length + B.sama.length, ak = n ? Math.round(B.sama.length * 1000 / n) / 10 : 0;
    w.appendChild(el('div', { class: 'mj2' }, [el('p', { class: 'mjb' }, [A.fmtAngka(ak) + '%', el('span', { text: ' cocok' })]), el('div', { class: 'bsg' }, [el('i', { style: 'width:' + ak + '%' })]), el('p', { class: 'ktr', text: A.ribu(B.sama.length) + ' dari ' + A.ribu(n) + ' barang yang sudah dihitung dan ada di file sama jumlahnya. File: ' + cocok.nama + ', ' + A.ribu(cocok.file.n) + ' barang.' })]));
    var ds = el('select', { 'aria-label': 'Angka fisik yang dibandingkan' }, [el('option', { value: 'kini', text: 'Fisik sekarang' }), el('option', { value: 'hitung', text: 'Fisik pada jam dihitung' })]); ds.value = cocok.dasar; ds.addEventListener('change', function () { cocok.dasar = ds.value; A.opRender(); });
    w.appendChild(el('div', { class: 'field', style: 'max-width:560px' }, [el('label', { text: 'Angka fisik yang dipakai' }), ds, el('p', { class: 'ktr rd', style: 'margin:8px 0 0', text: cocok.dasar === 'hitung' ? 'Cocok bila file Accurate diambil pada hari barang dihitung.' : 'Hasil hitungan, ditambah atau dikurangi barang yang masuk dan keluar sesudahnya. Cocok bila file Accurate baru diambil hari ini.' })]));
    w.appendChild(el('div', { class: 'aks2' }, [pilih, tombol('Unduh Excel', function () { unduhCocok(B); })]));
    var P = [['beda', 'Berbeda'], ['sama', 'Cocok'], ['belum', 'Belum dihitung'], ['tanpaFile', 'Tidak ada di file'], ['hanyaFile', 'Hanya ada di file']];
    w.appendChild(el('div', { class: 'tls' }, P.map(function (p) { return el('button', { type: 'button', class: 'tl' + (cocok.saring === p[0] ? ' on' : '') + (B[p[0]].length ? '' : ' nol'), 'aria-pressed': cocok.saring === p[0] ? 'true' : 'false', onclick: function () { cocok.saring = p[0]; cocok.batas = 100; A.opRender(); } }, [el('b', { text: A.ribu(B[p[0]].length) }), el('span', { text: p[1] })]); })));
    var L = B[cocok.saring], t = el('div', { class: 'ckt' }); w.appendChild(t);
    if (!L.length) { t.appendChild(el('p', { class: 'kos2', text: 'Tidak ada barang di daftar ini.' })); return; }
    t.appendChild(el('div', { class: 'ck1 hd' }, [el('span', { text: 'Barang' }), el('span', { text: 'Fisik' }), el('span', { text: 'Selisih' }), el('span', { text: 'Accurate' })]));
    L.slice(0, cocok.batas).forEach(function (x) {
      var r = x.r, rw = [x.it.rak ? teksRak(x.it.rak) : '', 'kode ' + x.it.kode].filter(Boolean).join(', '), rinci = r ? [r.oleh + ' menghitung ' + (r.status === 'Tidak ditemukan' ? 'habis (0)' : A.fmtAngka(r.jumlah)) + (jam(r.waktu) ? ' pada ' + String(r.waktu).substr(0, 16) : '') + (r.cara ? ' (' + r.cara.toLowerCase() + ')' : ''), r.ulang !== null && r.ulang !== undefined ? 'Dihitung ulang ' + r.olehUlang + ': ' + A.fmtAngka(r.ulang) : '', r.stok !== null && r.stok !== undefined ? 'Stok sistem waktu itu ' + A.fmtAngka(r.stok) : '', r.catatan || ''].filter(Boolean).join('. ') + '.' : '';
      t.appendChild(el('details', { class: 'ckd' }, [el('summary', { class: 'ck1' }, [el('span', { class: 'nm' }, [x.it.nama, el('small', { text: rw })]), el('b', { text: x.fis === undefined ? '' : A.fmtAngka(x.fis) }), el('b', { class: x.d === undefined ? '' : x.d === 0 ? 'cc' : 'bb', text: x.d === undefined ? '' : (x.d > 0 ? '+' : '') + A.fmtAngka(x.d) }), el('b', { text: x.f === undefined ? '' : A.fmtAngka(x.f) })]), el('p', { text: rinci || (cocok.saring === 'belum' ? 'Belum dihitung di sesi ini.' : 'Kode ini tidak ada di data Cari Barang.') })]));
    });
    if (L.length > cocok.batas) { t.appendChild(tombol('Tampilkan 200 lagi dari ' + A.ribu(L.length), function () { cocok.batas += 200; A.opRender(); })); }
  }
  function unduhCocok(B) {
    var kol = [{ t: 'Kode', w: 60 }, { t: 'Nama barang', w: 220 }, { t: 'Rak', w: 60 }, { t: 'Fisik', w: 50 }, { t: 'Accurate', w: 50 }, { t: 'Selisih', w: 50 }, { t: 'Hitungan 1', w: 50 }, { t: 'Petugas', w: 80 }, { t: 'Waktu hitung', w: 90 }, { t: 'Ulang', w: 50 }, { t: 'Petugas ulang', w: 80 }, { t: 'Cara', w: 80 }, { t: 'Catatan', w: 140 }];
    function br(x) { var r = x.r || {}; return [x.it.kode, x.it.nama, x.it.rak || '', x.fis === undefined ? '' : x.fis, x.f === undefined ? '' : x.f, x.d === undefined ? '' : x.d, r.jumlah === undefined ? '' : r.jumlah, r.oleh || '', String(r.waktu || '').substr(0, 16), r.ulang === null || r.ulang === undefined ? '' : r.ulang, r.olehUlang || '', r.cara || '', r.catatan || '']; }
    var n = B.beda.length + B.sama.length, s = A.opData.sesi;
    var lap = { judul: 'Fisik dan Accurate - ' + s.nama, bagian: [{ judul: 'Ringkasan', kolom: [{ t: 'Keterangan', w: 260 }, { t: 'Nilai', w: 360 }], baris: [['Sesi opname', s.nama], ['File Accurate', cocok.nama], ['Dasar fisik', cocok.dasar === 'hitung' ? 'Angka pada jam dihitung' : 'Stok sekarang (hitungan dan barang yang bergerak sesudahnya)'], ['Jumlah di file', cocok.file.moka ? 'Stok Accurate + Stok Moka' : 'Satu kolom jumlah'], ['Dibandingkan', n], ['Cocok', B.sama.length], ['Berbeda', B.beda.length], ['Akurasi stok (cocok / dibandingkan)', n ? A.fmtAngka(Math.round(B.sama.length * 1000 / n) / 10) + '%' : '-'], ['Ada di file, belum dihitung', B.belum.length], ['Dihitung, tidak ada di file', B.tanpaFile.length], ['Hanya ada di file', B.hanyaFile.length], ['Dibuat', A.waktuLokal() + ' oleh ' + A.namaAdmin]] },
      { judul: 'Berbeda', kolom: kol, baris: B.beda.map(br) }, { judul: 'Cocok', kolom: kol, baris: B.sama.map(br) }, { judul: 'Belum dihitung', kolom: kol, baris: B.belum.map(br) }, { judul: 'Tidak ada di file', kolom: kol, baris: B.tanpaFile.map(br) }, { judul: 'Hanya di file', kolom: kol, baris: B.hanyaFile.map(br) }] };
    A.unduhBlob(A.buatXlsx(lap), 'Fisik dan Accurate ' + s.nama.replace(/[^A-Za-z0-9 ._-]+/g, ' ').trim() + ' ' + A.waktuLokal().substr(0, 10) + '.xlsx'); A.setInfo('Excel diunduh.');
  }

  function pasang(api) { A = api; el = A.el; return { sesi: sesi, rak: rak, cocok: layarCocok, hias: hias, sesudahSimpan: sesudahSimpan }; }
  return { pasang: pasang };
})();
