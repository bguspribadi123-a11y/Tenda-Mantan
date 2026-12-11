'use strict';

const el = id => document.getElementById(id);

const rupiah = angka => 'Rp' + Number(angka || 0).toLocaleString('id-ID');

const produk = Array.isArray(window.DATA_PRODUK)
    ? window.DATA_PRODUK
    : [];

const DISKON_MEMBER_PERSEN = 5;

let keranjang = {};
let daftarAkun = [];
let akunAktif = null;

function muatDataAwal() {
    try {
        const tersimpanKeranjang = JSON.parse(
            localStorage.getItem('tendaMantanKeranjang') || '{}'
        );
        if (tersimpanKeranjang && typeof tersimpanKeranjang === 'object' && !Array.isArray(tersimpanKeranjang)) {
            for (const p of produk) {
                const jumlah = tersimpanKeranjang[p.id];
                if (Number.isInteger(jumlah) && jumlah > 0) {
                    keranjang[p.id] = Math.min(jumlah, p.stok);
                }
            }
        }
    } catch (error) {
        console.warn('Gagal memuat keranjang dari localStorage:', error);
    }

    try {
        const tersimpanAkun = JSON.parse(
            localStorage.getItem('tendaMantanAkunList') || '[]'
        );
        if (Array.isArray(tersimpanAkun)) {
            daftarAkun = tersimpanAkun;
        }
    } catch (error) {
        console.warn('Gagal memuat daftar akun:', error);
    }

    try {
        const tersimpanSesi = JSON.parse(
            localStorage.getItem('tendaMantanAkunAktif') || 'null'
        );
        if (tersimpanSesi && tersimpanSesi.email) {
            const cocok = daftarAkun.find(
                a => a.email.toLowerCase() === tersimpanSesi.email.toLowerCase()
            );
            if (cocok) {
                akunAktif = cocok;
            }
        }
    } catch (error) {
        console.warn('Gagal memuat sesi akun aktif:', error);
    }
}

function simpanKeranjang() {
    try {
        localStorage.setItem('tendaMantanKeranjang', JSON.stringify(keranjang));
    } catch (error) {
        console.warn('Keranjang belum tersimpan:', error);
    }
}

function simpanAkun() {
    try {
        localStorage.setItem('tendaMantanAkunList', JSON.stringify(daftarAkun));
        if (akunAktif) {
            localStorage.setItem('tendaMantanAkunAktif', JSON.stringify(akunAktif));
        } else {
            localStorage.removeItem('tendaMantanAkunAktif');
        }
    } catch (error) {
        console.warn('Data akun belum tersimpan:', error);
    }
}

function pesan(text, jenis = '') {
    const box = el('pesan');
    if (!box) return;
    box.textContent = text;
    box.className = jenis ? `pesan ${jenis}` : 'pesan';
}

function setFeedback(elementId, text, jenis = '') {
    const target = el(elementId);
    if (!target) return;
    target.textContent = text;
    target.className = jenis ? `form-feedback ${jenis}` : 'form-feedback';
}

function perbaruiUIAkun() {
    const statusEl = el('statusAkun');
    const btnLogin = el('btnBukaLogin');
    const btnLogout = el('btnLogout');
    const panelLogin = el('panelLogin');
    const infoAktif = el('infoAkunAktif');
    const detailAktif = el('detailMemberAktif');
    const barisMember = el('barisDiskonMember');

    if (akunAktif) {
        statusEl.textContent = `Member: ${akunAktif.nama}`;
        statusEl.classList.add('member-aktif');
        btnLogin.classList.add('hide');
        btnLogout.classList.remove('hide');
        panelLogin.classList.add('hide');

        infoAktif.classList.remove('hide');
        detailAktif.textContent = `${akunAktif.nama} (${akunAktif.email}) — Diskon member 5% aktif.`;
        barisMember.classList.remove('hide');
    } else {
        statusEl.textContent = 'Tamu';
        statusEl.classList.remove('member-aktif');
        btnLogin.classList.remove('hide');
        btnLogout.classList.add('hide');

        infoAktif.classList.add('hide');
        detailAktif.textContent = '';
        barisMember.classList.add('hide');
    }

    hitungRingkasan();
}

function bukaPanelLogin() {
    const panelLogin = el('panelLogin');
    panelLogin.classList.remove('hide');
    setFeedback('pesanLogin', '');
    el('loginEmail').focus();
    panelLogin.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function tutupPanelLogin() {
    el('panelLogin').classList.add('hide');
    setFeedback('pesanLogin', '');
}

function tanganiRegistrasi(event) {
    event.preventDefault();

    const inputNama = el('regNama');
    const inputEmail = el('regEmail');
    const inputPass = el('regPassword');
    const inputKonf = el('regKonfirmasi');

    [inputNama, inputEmail, inputPass, inputKonf].forEach(inp => inp.classList.remove('input-error'));

    const nama = inputNama.value.trim();
    const email = inputEmail.value.trim();
    const password = inputPass.value;
    const konfirmasi = inputKonf.value;

    if (!nama || !email || !password || !konfirmasi) {
        setFeedback('pesanRegistrasi', 'Semua kolom pendaftaran wajib diisi.', 'error');
        if (!nama) inputNama.classList.add('input-error');
        if (!email) inputEmail.classList.add('input-error');
        if (!password) inputPass.classList.add('input-error');
        if (!konfirmasi) inputKonf.classList.add('input-error');
        return;
    }

    if (!email.includes('@') || !email.includes('.')) {
        inputEmail.classList.add('input-error');
        setFeedback('pesanRegistrasi', 'Format email belum valid.', 'error');
        return;
    }

    if (password.length < 6) {
        inputPass.classList.add('input-error');
        setFeedback('pesanRegistrasi', 'Password minimal 6 karakter.', 'error');
        return;
    }

    if (password !== konfirmasi) {
        inputKonf.classList.add('input-error');
        setFeedback('pesanRegistrasi', 'Password tidak cocok.', 'error');
        return;
    }

    const akunBaru = { nama, email, password };
    const indexAda = daftarAkun.findIndex(a => a.email.toLowerCase() === email.toLowerCase());

    if (indexAda >= 0) {
        daftarAkun[indexAda] = akunBaru;
    } else {
        daftarAkun.push(akunBaru);
    }

    akunAktif = akunBaru;
    simpanAkun();
    perbaruiUIAkun();

    inputPass.value = '';
    inputKonf.value = '';

    setFeedback(
        'pesanRegistrasi',
        `Pendaftaran berhasil! Selamat datang, ${nama}. Diskon member 5% otomatis aktif.`,
        'ok'
    );
    pesan(`Akun member ${nama} berhasil didaftarkan dan masuk. Diskon 5% aktif.`, 'ok');
}

function tanganiLogin(event) {
    event.preventDefault();

    const inputEmail = el('loginEmail');
    const inputPass = el('loginPassword');
    inputEmail.classList.remove('input-error');
    inputPass.classList.remove('input-error');

    const email = inputEmail.value.trim();
    const password = inputPass.value;

    if (!email || !password) {
        setFeedback('pesanLogin', 'Email dan password wajib diisi.', 'error');
        if (!email) inputEmail.classList.add('input-error');
        if (!password) inputPass.classList.add('input-error');
        return;
    }

    const ditemukan = daftarAkun.find(
        a => a.email.toLowerCase() === email.toLowerCase() && a.password === password
    );

    if (!ditemukan) {
        inputPass.classList.add('input-error');
        setFeedback('pesanLogin', 'Email atau password tidak sesuai. Silakan daftar akun member terlebih dahulu.', 'error');
        return;
    }

    akunAktif = ditemukan;
    simpanAkun();
    perbaruiUIAkun();

    inputPass.value = '';
    setFeedback('pesanLogin', '');
    pesan(`Berhasil masuk sebagai member ${ditemukan.nama}. Diskon 5% otomatis aktif.`, 'ok');
}

function tanganiLogout() {
    if (!akunAktif) return;
    const namaKeluar = akunAktif.nama;
    akunAktif = null;
    simpanAkun();
    perbaruiUIAkun();
    pesan(`Anda (${namaKeluar}) telah keluar dari akun member.`, 'ok');
}

function mulai() {
    muatDataAwal();

    const kategoriUnik = [...new Set(produk.map(p => p.kategori))];
    const selectKategori = el('kategori');

    kategoriUnik.forEach(k => {
        selectKategori.add(new Option(k, k));
    });

    el('cari').addEventListener('input', tampilProduk);
    el('kategori').addEventListener('change', tampilProduk);
    el('durasiHari').addEventListener('input', hitungRingkasan);
    el('diskon').addEventListener('input', hitungRingkasan);
    el('bayar').addEventListener('input', hitungRingkasan);
    el('prosesBayar').addEventListener('click', prosesPembayaran);
    el('kosongkan').addEventListener('click', kosongkanKeranjang);

    el('btnBukaLogin').addEventListener('click', bukaPanelLogin);
    el('btnTutupLogin').addEventListener('click', tutupPanelLogin);
    el('btnLogout').addEventListener('click', tanganiLogout);
    el('formLogin').addEventListener('submit', tanganiLogin);
    el('formRegistrasi').addEventListener('submit', tanganiRegistrasi);

    perbaruiUIAkun();
    tampilProduk();
    tampilKeranjang();

    pesan(
        produk.length
            ? `${produk.length} alat camping siap disewa.`
            : 'Data alat kosong. Periksa file produk.js.',
        produk.length ? 'ok' : 'error'
    );
}

function tampilProduk() {
    const kata = el('cari').value.toLowerCase().trim();
    const kategori = el('kategori').value;
    const daftar = el('daftarProduk');

    daftar.replaceChildren();

    const hasil = produk.filter(p =>
        (p.nama.toLowerCase().includes(kata) || p.spesifikasi.toLowerCase().includes(kata)) &&
        (kategori === 'semua' || p.kategori === kategori)
    );

    if (!hasil.length) {
        daftar.textContent = 'Tidak ada alat camping yang sesuai pencarian.';
        return;
    }

    hasil.forEach(p => {
        const jumlahDiKeranjang = keranjang[p.id] || 0;
        const sisaStok = Math.max(0, p.stok - jumlahDiKeranjang);

        const kartu = document.createElement('article');
        kartu.className = 'produk';

        const bagianAtas = document.createElement('div');

        const gambar = document.createElement('img');
        gambar.src = p.gambar;
        gambar.alt = 'Foto ' + p.nama;
        gambar.className = 'gambar-produk';
        gambar.onerror = () => {
            gambar.src = 'https://placehold.co/300x200/e2e8f0/065f46?text=' + encodeURIComponent(p.nama);
        };

        const judul = document.createElement('h3');
        judul.textContent = p.nama;

        const infoSpek = document.createElement('p');
        infoSpek.textContent = p.spesifikasi;

        const infoKategori = document.createElement('p');
        infoKategori.textContent = `Kategori: ${p.kategori} | Tersedia: ${sisaStok} unit`;

        bagianAtas.append(gambar, judul, infoSpek, infoKategori);

        const bagianBawah = document.createElement('div');

        const harga = document.createElement('p');
        harga.className = 'harga';
        harga.textContent = `${rupiah(p.harga)} / hari`;

        const tombolTambah = document.createElement('button');
        tombolTambah.type = 'button';
        tombolTambah.textContent = sisaStok > 0 ? 'Tambah ke keranjang' : 'Stok Habis';
        tombolTambah.disabled = sisaStok <= 0;
        tombolTambah.addEventListener('click', () => tambahKeKeranjang(p.id));

        bagianBawah.append(harga, tombolTambah);
        kartu.append(bagianAtas, bagianBawah);
        daftar.appendChild(kartu);
    });
}

function tambahKeKeranjang(idProduk) {
    const itemProduk = produk.find(p => p.id === idProduk);
    if (!itemProduk) return;

    const jumlahSekarang = keranjang[idProduk] || 0;
    if (jumlahSekarang >= itemProduk.stok) {
        pesan(`Stok "${itemProduk.nama}" sudah mencapai batas maksimum.`, 'error');
        return;
    }

    keranjang[idProduk] = jumlahSekarang + 1;
    simpanKeranjang();
    tampilProduk();
    tampilKeranjang();
    pesan(`"${itemProduk.nama}" ditambahkan ke keranjang sewa.`, 'ok');
}

function ubahJumlah(idProduk, selisih) {
    const itemProduk = produk.find(p => p.id === idProduk);
    if (!itemProduk) return;

    const jumlahBaru = (keranjang[idProduk] || 0) + selisih;

    if (jumlahBaru <= 0) {
        delete keranjang[idProduk];
    } else {
        keranjang[idProduk] = Math.min(jumlahBaru, itemProduk.stok);
    }

    simpanKeranjang();
    tampilProduk();
    tampilKeranjang();
}

function tampilKeranjang() {
    const daftar = el('daftarKeranjang');
    daftar.replaceChildren();

    const entries = Object.entries(keranjang);

    if (!entries.length) {
        daftar.textContent = 'Keranjang sewa masih kosong.';
        hitungRingkasan();
        return;
    }

    entries.forEach(([idStr, qty]) => {
        const idProduk = Number(idStr);
        const itemProduk = produk.find(p => p.id === idProduk);
        if (!itemProduk || qty <= 0) return;

        const baris = document.createElement('div');
        baris.className = 'item';

        const info = document.createElement('div');
        const nama = document.createElement('strong');
        nama.textContent = itemProduk.nama;

        const detail = document.createElement('small');
        detail.textContent = `${rupiah(itemProduk.harga)}/hr × ${qty} unit = ${rupiah(itemProduk.harga * qty)}/hr`;

        info.append(nama, detail);

        const kontrolQty = document.createElement('div');
        kontrolQty.className = 'qty';

        const btnKurang = document.createElement('button');
        btnKurang.type = 'button';
        btnKurang.textContent = '-';
        btnKurang.setAttribute('aria-label', `Kurangi jumlah ${itemProduk.nama}`);
        btnKurang.addEventListener('click', () => ubahJumlah(idProduk, -1));

        const angkaQty = document.createElement('span');
        angkaQty.textContent = String(qty);

        const btnTambah = document.createElement('button');
        btnTambah.type = 'button';
        btnTambah.textContent = '+';
        btnTambah.disabled = qty >= itemProduk.stok;
        btnTambah.setAttribute('aria-label', `Tambah jumlah ${itemProduk.nama}`);
        btnTambah.addEventListener('click', () => ubahJumlah(idProduk, 1));

        kontrolQty.append(btnKurang, angkaQty, btnTambah);
        baris.append(info, kontrolQty);
        daftar.appendChild(baris);
    });

    hitungRingkasan();
}

function hitungRingkasan() {
    let jumlahBarang = 0;
    let tarifHarian = 0;

    for (const [idStr, qty] of Object.entries(keranjang)) {
        const itemProduk = produk.find(p => p.id === Number(idStr));
        if (!itemProduk || qty <= 0) continue;

        jumlahBarang += qty;
        tarifHarian += itemProduk.harga * qty;
    }

    if (el('badgeKeranjang')) {
        el('badgeKeranjang').textContent = String(jumlahBarang);
    }

    const inputDurasi = el('durasiHari');
    let durasiHari = Math.floor(Number(inputDurasi.value));
    if (Number.isNaN(durasiHari) || durasiHari < 1) durasiHari = 1;
    if (durasiHari > 30) {
        durasiHari = 30;
        inputDurasi.value = '30';
    }

    const subtotal = tarifHarian * durasiHari;

    const inputDiskon = el('diskon');
    let diskonManual = Number(inputDiskon.value);
    if (Number.isNaN(diskonManual) || diskonManual < 0) diskonManual = 0;
    if (diskonManual > 50) {
        diskonManual = 50;
        inputDiskon.value = '50';
    }

    const diskonMember = akunAktif ? DISKON_MEMBER_PERSEN : 0;
    const totalPersenDiskon = Math.min(55, diskonManual + diskonMember);

    const potonganMember = Math.round((subtotal * diskonMember) / 100);
    const potongan = Math.round((subtotal * totalPersenDiskon) / 100);
    const total = Math.max(0, subtotal - potongan);

    const bayar = Math.max(0, Number(el('bayar').value) || 0);
    const kembalian = Math.max(0, bayar - total);

    el('jumlahBarang').textContent = `${jumlahBarang} unit`;
    el('tarifHarian').textContent = rupiah(tarifHarian);
    el('labelDurasi').textContent = String(durasiHari);
    el('subtotal').textContent = rupiah(subtotal);
    if (el('potonganMember')) {
        el('potonganMember').textContent = `- ${rupiah(potonganMember)}`;
    }
    el('potongan').textContent = rupiah(potongan);
    el('total').textContent = rupiah(total);
    el('kembalian').textContent = rupiah(kembalian);

    return { jumlahBarang, durasiHari, subtotal, totalPersenDiskon, potongan, total, bayar, kembalian };
}

function prosesPembayaran() {
    const ringkasan = hitungRingkasan();

    if (ringkasan.jumlahBarang === 0 || ringkasan.total <= 0) {
        pesan('Keranjang sewa masih kosong. Pilih alat camping terlebih dahulu.', 'error');
        return;
    }

    if (ringkasan.bayar < ringkasan.total) {
        const kurang = ringkasan.total - ringkasan.bayar;
        pesan(`Uang pembayaran kurang ${rupiah(kurang)}.`, 'error');
        return;
    }

    for (const [idStr, qty] of Object.entries(keranjang)) {
        const itemProduk = produk.find(p => p.id === Number(idStr));
        if (itemProduk) {
            itemProduk.stok = Math.max(0, itemProduk.stok - qty);
        }
    }

    const metode = el('metodeBayar').value;
    const atasNama = akunAktif ? ` (${akunAktif.nama})` : '';
    keranjang = {};
    simpanKeranjang();
    el('bayar').value = '';
    el('diskon').value = '0';
    el('durasiHari').value = '1';

    tampilProduk();
    tampilKeranjang();

    pesan(
        `Sewa berhasil${atasNama} (${ringkasan.durasiHari} hari via ${metode})! Total: ${rupiah(ringkasan.total)}, Kembalian: ${rupiah(ringkasan.kembalian)}.`,
        'ok'
    );
}

function kosongkanKeranjang() {
    if (!Object.keys(keranjang).length) {
        pesan('Keranjang memang sudah kosong.', 'error');
        return;
    }

    keranjang = {};
    simpanKeranjang();
    el('bayar').value = '';
    tampilProduk();
    tampilKeranjang();
    pesan('Keranjang sewa berhasil dikosongkan.', 'ok');
}

document.addEventListener('DOMContentLoaded', mulai);