/* T237: tampilan baru Cari Barang ("rak menyala"). Modul CBR, dimuat di <head> index.html.
   Data, pencarian, formulir, foto, scan, dan opname tetap di index.html; di sini hanya cara menggambar halaman cari.
   Mengembalikan SEMUA orang ke tampilan lama: ganti BAWAAN menjadi "lama". Pilihan diingat per perangkat (localStorage sctk_tampilan_halaman, kunci "cari-barang", sama dengan halaman lain). */
var CBR = (function () {
  'use strict';
  var BAWAAN = 'baru', K = 'sctk_tampilan_halaman', NM = 'cari-barang', H = document.documentElement, p = '';
  function simpanan() { try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { return {}; } }
  try { p = new URLSearchParams(location.search).get('tampilan') || ''; } catch (e) { /* abaikan */ }
  if (p !== 'lama' && p !== 'baru') { p = simpanan()[NM] || BAWAAN; }
  var baru = p === 'baru';
  if (baru) { H.setAttribute('data-baru', '1'); H.setAttribute('data-layar', 'cari'); }
  function pilih(v) {
    var o = simpanan(), ok = false; o[NM] = v;
    try { localStorage.setItem(K, JSON.stringify(o)); ok = true; } catch (e) { /* abaikan */ }
    var q = new URLSearchParams(location.search); q.delete('tampilan'); if (!ok) { q.set('tampilan', v); }
    var t = q.toString(); location.replace(location.pathname + (t ? '?' + t : ''));
  }

  var A = null, el = null, sel = null, daftar = [], batas = 60, pertama = true, tunda = null;

  /** "R1-AC" -> {g:'1', s:'AC'} (Rak 1, urutan AC). Yang bukan pola itu masuk "Tempat lain". */
  function urai(rak) {
    var t = A.bersihAwalan(rak, 'rak').trim(), m = /^R\s*(\d+)\s*(?:[-_ ]+\s*([A-Za-z0-9]{0,4}))?$/i.exec(t);
    return m ? { g: String(+m[1]), s: (m[2] || '').toUpperCase(), t: t } : { g: '', s: t, t: t };
  }
  /** Semua tempat, dikelompokkan per rak. */
  function dinding() {
    var peta = {}, grup = {}, urut = [];
    A.semua.forEach(function (it) {
      if (!it.rak || !it._r) { return; }
      var o = peta[it._r];
      if (!o) { var u = urai(it.rak); o = peta[it._r] = { k: it._r, rak: it.rak, g: u.g, s: u.s, n: 0, nama: '', lokasi: '' }; if (!grup[u.g]) { grup[u.g] = []; urut.push(u.g); } grup[u.g].push(o); }
      o.n++; if (!o.nama && it.rakNama) { o.nama = it.rakNama; } if (!o.lokasi && it.rakLokasi) { o.lokasi = it.rakLokasi; }
    });
    urut.sort(function (a, b) { return (a === '' ? 1 : 0) - (b === '' ? 1 : 0) || a - b; });
    return { peta: peta, grup: urut.map(function (g) { return { g: g, isi: grup[g].sort(function (a, b) { return a.s.localeCompare(b.s, 'id', { numeric: true }); }) }; }) };
  }
  function warna(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) >>> 0; } return 'w' + (h % 3); }
  function namaRak(o) { return o.g ? 'Rak ' + o.g + (o.s ? ', urutan ' + o.s : '') : o.s; }

  /** Satu rak: menurut urutan (AA AB AC, lalu BA BB di baris berikutnya; baris yang isinya sedikit digabung). kotak(o) mengisi kelas dan teks kecil tiap kotak. */
  function gambarRak(gr, kotak, klik, kls) {
    var baris = [], h = null, no = 0;
    gr.isi.forEach(function (o) {
      var a = o.s.charAt(0);
      var bl = baris.length ? baris[baris.length - 1].length : 0;
      if (!bl || (gr.g && ((a !== h && bl >= 3) || bl >= 6))) { baris.push([]); }
      h = a;
      baris[baris.length - 1].push(o);
    });
    return el('div', { class: (gr.g ? 'rgk ' : '') + (kls || '') }, baris.map(function (b) {
      return el('div', { class: gr.g ? 'brs2' + (b.length > 4 ? ' rpt' : '') : 'lantai' }, b.map(function (o) {
        var x = kotak(o) || {};
        return el('button', { type: 'button', class: 'kb ' + warna(o.k) + (x.kls ? ' ' + x.kls : ''), style: '--i:' + (no++), 'data-rak': o.k, 'aria-label': namaRak(o) + ', ' + (x.aria || x.ket || o.n + ' barang'), onclick: function () { klik(o); } },
          [el('b', { text: o.s || 'R' + o.g }), el('small', {}, x.ket ? [x.ket] : [String(o.n), el('i', { text: ' barang' })])].concat(x.isi || []));
      }));
    }));
  }
  function kepalaRak(gr) {
    var n = gr.isi.reduce(function (a, o) { return a + o.n; }, 0);
    return el('h2', {}, [gr.g ? 'Rak ' + gr.g : 'Tempat lain', el('small', { text: gr.isi.length + (gr.g ? ' urutan, ' : ' tempat, ') + n + ' barang' })]);
  }

  function bersih(kls) { H.setAttribute('data-layar', 'cari'); var b = A.$('hasil'); b.innerHTML = ''; var r = el('div', { class: kls || '' }); b.appendChild(r); return r; }

  /* ---------- halaman awal: semua rak ---------- */
  function beranda() {
    A.terakhir = { jenis: 'beranda' }; sel = null; daftar = []; A.setInfo('');
    var D = dinding(), r = bersih('dnd' + (pertama ? ' awal2' : ''));
    if (A.semua.length) { pertama = false; }
    D.grup.forEach(function (gr) { r.appendChild(el('section', { class: 'grp' + (gr.g ? '' : ' lbr') }, [kepalaRak(gr), gambarRak(gr, function () { return null; }, function (o) { tampilRak(o.rak); })])); });
    A.perbaruiHapusQ();
  }

  /* ---------- daftar barang (kiri) ---------- */
  function stokTeks(it) {
    var n = A.angka(it.stok);
    if (isNaN(n)) { return null; }
    return { n: n, habis: n <= 0, tipis: n > 0 && !isNaN(A.angka(it.stokMin)) && n <= A.angka(it.stokMin), teks: A.fmtAngka(n), sat: it.satuan || '' };
  }
  function letak(it) { return [it.tingkat ? 'Tingkat ' + A.bersihAwalan(it.tingkat, 'tingkat') : '', it.kolom ? 'kolom ' + A.bersihAwalan(it.kolom, 'kolom') : ''].filter(Boolean).join(', '); }
  function barisHasil(it, q) {
    var u = it.rak ? urai(it.rak) : null, s = stokTeks(it), kc = [letak(it), it.diorder ? 'Sedang diorder' : ''].filter(Boolean).join('. ');
    var b = el('button', { type: 'button', class: 'hs2', 'aria-pressed': 'false', onclick: function () { pilihBarang(it, true); } }, [
      el('span', { class: 'hr' + (u && u.t.length > 6 ? ' pj' : ''), text: u ? u.t : 'Belum ada rak' }),
      el('span', { class: 'nm' }, [q ? A.sorot(it.nama, q) : it.nama, kc ? el('small', { text: kc }) : null]),
      s ? el('span', { class: 'jm' + (s.habis ? ' nol' : '') }, s.habis ? ['Habis'] : [s.teks, el('small', { text: s.sat })]) : el('span')
    ]);
    if (!u) { b.firstChild.classList.add('pj'); }
    b._it = it; return b;
  }
  function tandai() { [].forEach.call(document.querySelectorAll('.hs2'), function (b) { var o = b._it === sel; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o ? 'true' : 'false'); }); }

  /* ---------- kanan: rak yang menyala, atau rincian satu barang ---------- */
  function kananRak(D, L) {
    var hit = {}; L.forEach(function (it) { if (it._r) { hit[it._r] = (hit[it._r] || 0) + 1; } });
    var ks = Object.keys(hit).length, w = el('div', { class: 'cr' });
    w.appendChild(el('p', { class: 'ktr', style: 'margin:10px 0 18px;font-weight:600', text: ks ? 'Ada di ' + ks + ' tempat. Kotak yang menyala berisi barang yang cocok.' : 'Barang yang cocok belum punya rak.' }));
    var d = el('div', { class: 'dnd' });
    D.grup.filter(function (g) { return g.isi.some(function (o) { return hit[o.k]; }); }).forEach(function (gr) {
      d.appendChild(el('section', { class: 'grp' + (gr.g ? '' : ' lbr') }, [kepalaRak(gr), gambarRak(gr, function (o) { return hit[o.k] ? { kls: 'nyala', ket: hit[o.k] + ' cocok' } : null; }, function (o) { tampilRak(o.rak); })]));
    });
    w.appendChild(d); return w;
  }
  function rincian(D, it) {
    var u = it.rak ? urai(it.rak) : null, s = stokTeks(it), o = it._r ? D.peta[it._r] : null, gr = o ? D.grup.filter(function (g) { return g.g === o.g; })[0] : null, lt = letak(it);
    var w = el('div', { class: 'lbk cr' }, [
      el('button', { type: 'button', class: 'tb2 hpk', text: '← Kembali ke daftar', onclick: function () { sel = null; kanan(); window.scrollTo(0, 0); } }),
      el('p', { class: 'nm2', text: it.nama }),
      el('h2', { class: 'lok2' + (!u || u.t.length > 7 ? ' pj' : ''), text: u ? u.t : 'Rak belum diisi' }),
      u ? el('p', { class: 'lok3' }, [u.g ? 'Rak ' + u.g + (u.s ? ', urutan ' + u.s : '') + (lt ? ', ' + lt.charAt(0).toLowerCase() + lt.slice(1) : '') : lt || ' ', it.dekat ? el('span', { text: (u.g || lt ? '. ' : '') + 'Dekat ' + it.dekat }) : null]) : el('p', { class: 'ktr', text: 'Tanya Staff Gudang untuk letaknya.' })
    ]);
    var kiri = el('div', {}, [
      s ? el('div', { class: 'stk2' }, [s.teks + ' ', el('small', { text: s.sat })]) : el('p', { class: 'ktr rd', text: 'Stok belum tercatat.' }),
      s && s.habis ? el('span', { class: 'tnd2 h', text: 'Stok habis' }) : null, s && s.tipis ? el('span', { class: 'tnd2 t', text: 'Stok menipis' }) : null,
      it.diorder ? el('span', { class: 'tnd2 o', title: 'Barang ini sedang dipesan. Tanya Staff Gudang untuk perkiraan kedatangannya.', text: 'Sedang diorder' }) : null,
      el('p', { class: 'ktr rd', text: [it.kode ? 'Kode ' + it.kode : '', it.kategori, it.rakNama, it.rakLokasi].filter(Boolean).join('. ') })
    ]);
    Object.keys(it.info || {}).forEach(function (k) { kiri.appendChild(el('p', { class: 'ktr' }, [k.charAt(0).toUpperCase() + k.slice(1) + ': ', el('b', { text: it.info[k] })])); });
    var ft = [['fotoBarang', 'Foto barang'], ['fotoRak', 'Foto rak']].filter(function (f) { return it[f[0]]; });
    w.appendChild(el('div', { class: 'bwh' }, [kiri, ft.length ? el('div', { class: 'fts' }, ft.map(function (f) { return el('figure', {}, [A.fotoEl(it[f[0]], f[1]), el('figcaption', { text: f[1] })]); })) : null]));
    if (gr) { w.appendChild(gambarRak(gr, function (x) { return x.k === o.k ? { kls: 'nyala kena', ket: 'di sini' } : null; }, function (x) { tampilRak(x.rak); })); }
    var mirip = A.cari(it.nama).length;
    w.appendChild(el('div', { class: 'aks2' }, [
      o ? el('button', { type: 'button', class: 'tb2', text: 'Semua barang di ' + u.t + ' (' + o.n + ')', onclick: function () { tampilRak(it.rak); } }) : null,
      mirip > 1 && daftar.length < 2 ? el('button', { type: 'button', class: 'tb2', text: mirip + ' barang dengan nama mirip', onclick: function () { A.$('q').value = it.nama; tampilHasil(it.nama); } }) : null
    ]));
    A.bagianAdmin(it).forEach(function (x) { if (x) { w.appendChild(x); } });
    return w;
  }
  function kanan() {
    var k = document.querySelector('.kanan2'); if (!k) { return; }
    var D = dinding(); k.innerHTML = '';
    document.querySelector('.dua2').classList.toggle('pil', !!sel);
    if (sel) { k.appendChild(rincian(D, sel)); } else if (daftar.length) { k.appendChild(kananRak(D, daftar)); }
    tandai();
  }
  function pilihBarang(it, gulir) {
    sel = it; A.terakhir = Object.assign({}, A.terakhir, { pilih: A.kunciItem(it) }); kanan();
    if (gulir) { A.$('q').blur(); if (innerWidth <= 820) { window.scrollTo(0, 0); } }
  }
  function isiKiri(judul, q, tombol, kelompok) {
    var r = bersih('dua2' + (A.terakhir.jenis === 'rak' ? ' srk' : '')), kiri = el('section', { class: 'kiri2', 'aria-label': 'Daftar barang' }, [el('div', { class: 'jdl2' }, [el('span', { text: judul }), tombol])]);
    r.appendChild(kiri); r.appendChild(el('section', { class: 'kanan2', 'aria-live': 'polite' }));
    var gl = null;
    daftar.slice(0, batas).forEach(function (it) {
      if (kelompok) { var g = kelompok(it); if (g !== gl) { gl = g; kiri.appendChild(el('p', { class: 'ktr', style: 'margin:18px 0 4px;font-weight:600', text: g })); } }
      kiri.appendChild(barisHasil(it, q));
    });
    if (daftar.length > batas) { kiri.appendChild(el('button', { type: 'button', class: 'tb2', style: 'margin-top:14px', text: 'Tampilkan semua ' + daftar.length + ' barang', onclick: function () { var s = sel; batas = 1e9; isiKiri(judul, q, tombol, kelompok); sel = s; kanan(); } })); }
    return kiri;
  }

  /* ---------- hasil pencarian ---------- */
  function tampilHasil(q, semuaHasil, jaga) {
    var kunci = jaga && A.terakhir.pilih;
    if (!A.norm(q)) { beranda(); return; }
    A.terakhir = { jenis: 'cari', q: q, semua: false }; A.setInfo(''); A.perbaruiHapusQ(); sel = null; if (!jaga) { batas = 60; }
    if (!A.semua.length) { bersih().appendChild(el('p', { class: 'kos2', text: 'Data barang masih dimuat.' })); return; }
    var L = A.cari(q), kira = false;
    if (!L.length) { L = A.cariKira(q, []).slice(0, 20); kira = true; }
    daftar = L;
    if (!L.length) { bersih().appendChild(el('div', { class: 'kos2' }, [el('p', { style: 'margin:0 0 16px', text: 'Tidak ada barang bernama "' + q.trim() + '". Coba kata yang lebih pendek, atau telusuri per rak.' }), el('button', { type: 'button', class: 'tb2', text: 'Lihat semua rak', onclick: hapus })])); return; }
    isiKiri(kira ? 'Mungkin maksud Anda' : L.length + ' barang ditemukan', q);
    if (kunci) { sel = L.filter(function (x) { return A.kunciItem(x) === kunci; })[0] || null; if (sel) { A.terakhir.pilih = kunci; } }
    kanan();
  }
  function hapus() { A.$('q').value = ''; beranda(); window.scrollTo(0, 0); }
  function tampilSatu(it) {
    A.terakhir = { jenis: 'satu', kunci: A.kunciItem(it) }; A.setInfo(''); A.perbaruiHapusQ(); daftar = [it]; batas = 60; isiKiri('Barang pilihan Anda', '', el('button', { type: 'button', text: 'Semua rak', onclick: hapus })); sel = it; kanan(); window.scrollTo(0, 0);
  }

  /* ---------- isi satu rak ---------- */
  function tampilRak(rakId, x, jaga) {
    var D = dinding(), k = A.norm(A.bersihAwalan(rakId, 'rak')), o = D.peta[k], kunci = jaga && A.terakhir.pilih;
    A.terakhir = { jenis: 'rak', rak: rakId }; sel = null; if (!jaga) { batas = 1e9; }
    if (!o) { A.setInfo('Rak "' + rakId + '" tidak ditemukan atau belum ada isinya.', 'peringatan'); beranda(); return; }
    A.setInfo(''); if (!jaga) { A.$('q').value = ''; } A.perbaruiHapusQ();
    /* tingkat 1 di paling bawah, seperti raknya; yang belum diisi di akhir */
    var tk = function (it) { return A.bersihAwalan(it.tingkat || '', 'tingkat'); }, ada = false;
    daftar = A.semua.filter(function (it) { if (it._r === k) { if (tk(it)) { ada = true; } return true; } return false; }).sort(function (a, b) {
      var p1 = tk(a), p2 = tk(b); return (p1 ? 0 : 1) - (p2 ? 0 : 1) || p2.localeCompare(p1, 'id', { numeric: true }) || String(a.kolom).localeCompare(String(b.kolom), 'id', { numeric: true }) || a.nama.localeCompare(b.nama, 'id', { numeric: true });
    });
    isiKiri('Isi ' + urai(o.rak).t + ', ' + o.n + ' barang', '', el('button', { type: 'button', text: 'Semua rak', onclick: hapus }), ada ? function (it) { return tk(it) ? 'Tingkat ' + tk(it) : 'Tingkat belum diisi'; } : null);
    if (kunci) { sel = daftar.filter(function (z) { return A.kunciItem(z) === kunci; })[0] || null; if (sel) { A.terakhir.pilih = kunci; } }
    kanan();
    if (!sel) {   // belum memilih barang: kotak raknya menyala, dengan nama dan fotonya
      var gr = D.grup.filter(function (g) { return g.g === o.g; })[0], kn = document.querySelector('.kanan2'), u = urai(o.rak), ft = daftar.filter(function (z) { return z.fotoTingkat; })[0]; kn.innerHTML = '';
      kn.appendChild(el('div', { class: 'lbk cr' }, [el('h2', { class: 'lok2' + (u.t.length > 7 ? ' pj' : ''), text: u.t }), el('p', { class: 'lok3', text: [u.g ? namaRak(o) : '', o.nama, o.lokasi].filter(Boolean).join('. ') || ' ' }),
        gambarRak(gr, function (z) { return z.k === o.k ? { kls: 'nyala kena', ket: 'di sini' } : null; }, function (z) { tampilRak(z.rak); }), ft ? el('div', { class: 'fts', style: 'margin-top:22px' }, [el('figure', {}, [A.fotoEl(ft.fotoTingkat, 'Foto rak'), el('figcaption', { text: 'Foto rak' })])]) : null]));
    }
    if (!jaga) { window.scrollTo(0, 0); }
  }

  function segarkan() {
    var t = A.terakhir;
    if (t.jenis === 'beranda') { beranda(); }
    else if (t.jenis === 'cari') { tampilHasil(t.q, false, true); }
    else if (t.jenis === 'rak') { tampilRak(t.rak, false, true); }
    else if (t.jenis === 'satu') { var k = A.semua.filter(function (x) { return A.kunciItem(x) === t.kunci; })[0]; if (k) { tampilSatu(k); } }
  }

  /* ---------- pemasangan ---------- */
  function pasang(api) {
    A = api; el = A.el;
    var D = document, main = D.querySelector('main.wrap'), kep = el('div', { class: 'hal2' }), kc = el('div', { class: 'kc hal2' });
    var hd = el('header', { class: 'hd2' }, [
      el('a', { class: 'pul', href: A.$('keUtama').getAttribute('href') }, [el('img', { src: 'logo-transparan.png', width: '46', height: '46', alt: '' }), el('span', {}, [el('b', { text: 'Cari Barang' }), el('small', { text: 'Kembali ke Halaman Utama' })])]),
      el('span', { class: 'sela' }), A.$('gembok'), A.$('temaBtn'), el('button', { type: 'button', class: 'kel2 dsk', text: 'Tampilan lama', onclick: function () { pilih('lama'); } })
    ]);
    kep.appendChild(hd); kc.appendChild(A.$('cariWrap')); D.body.insertBefore(kep, main); D.body.insertBefore(kc, main);
    A.$('q').placeholder = 'Cari barang apa?';
    main.appendChild(el('footer', { class: 'kaki2' }, [A.$('adminBar'), el('button', { type: 'button', class: 'kel2 hpk', style: 'margin:0', text: 'Tampilan lama', onclick: function () { pilih('lama'); } }), el('p', { text: 'Dibuat dan dikelola oleh Iyan Agiasta. Hanya untuk penggunaan internal perusahaan.' }), A.$('versi')]));
    return {
      beranda: beranda, tampilHasil: tampilHasil, tampilSatu: tampilSatu, tampilRak: tampilRak, bangunRakNav: function () { if (A.terakhir.jenis === 'beranda') { beranda(); } },
      tampilSaran: function () { clearTimeout(tunda); tunda = setTimeout(function () { var q = A.$('q').value; if (A.terakhir.jenis === 'cari' && A.terakhir.q === q) { return; } if (A.norm(q) || A.terakhir.jenis === 'cari') { tampilHasil(q); window.scrollTo(0, 0); } }, 90); },
      segarkan: segarkan
    };
  }
  /** Tampilan lama: hanya tombol untuk pindah ke tampilan baru. */
  function tombolBaru() { var m = document.querySelector('main.wrap'), d = document.createElement('div'), b = document.createElement('button'); d.className = 'gantilama'; b.type = 'button'; b.textContent = 'Tampilan baru'; b.onclick = function () { pilih('baru'); }; d.appendChild(b); document.body.insertBefore(d, m); }

  function ikonTema(gelap) { return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + (gelap ? 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5' : 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z') + '"/></svg>'; }

  return { ikonTema: ikonTema, baru: baru, pilih: pilih, pasang: pasang, tombolBaru: tombolBaru, dinding: dinding, gambarRak: gambarRak, kepalaRak: kepalaRak, namaRak: namaRak, urai: urai };
})();
