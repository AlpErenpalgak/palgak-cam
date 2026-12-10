const FIREBASE_DB_URL = "https://palgak-cam-db-default-rtdb.europe-west1.firebasedatabase.app/palgak_cam_sistemi";
const YONETICI_SIFRE = "alp123";
const OTURUM_KEY = "palgak_yonetici_oturum_v1";
const MUSTERI_SIPARIS_KEY = "palgak_musteri_kodlar_v1";

const VARSAYILAN_URUNLER = [
  { id: "urn_1", ad: "10mm Ekstra Berrak Kristal Cam", kategori: "Kristal", fiyat: 1250, aciklama: "Düşük demir oksitli, vitrin ve masa tablası için özel rodajlı kristal kesim." },
  { id: "urn_2", ad: "8mm Şeffaf Temperli Güvenlik Camı", kategori: "Temperli", fiyat: 850, aciklama: "Standart cama göre 5 kat dayanıklı, duşakabin ve cam bölme sistemlerine uygun." },
  { id: "urn_3", ad: "4+16+4mm Isıcam Sinerji Serisi", kategori: "Isıcam", fiyat: 1100, aciklama: "Argon gaz dolgulu, kışın ısı kaybını %50 azaltan yüksek yalıtımlı çift cam." },
  { id: "urn_4", ad: "Kristal Bizoteli Dekoratif Ayna & Panel", kategori: "Kristal", fiyat: 1400, aciklama: "2 cm özel bizote kenar işçilikli, iç mekan dekorasyonuna özel tasarım." },
  { id: "urn_5", ad: "10mm Füme Temperli Balkon & Korkuluk Camı", kategori: "Temperli", fiyat: 980, aciklama: "Güneş kırıcı füme tonlu, dış cephe ve teras korkuluklarına tam uyumlu." },
  { id: "urn_6", ad: "Isıcam Konfor 3+ Serisi (Güneş Kontrollü)", kategori: "Isıcam", fiyat: 1350, aciklama: "Hem yazın güneş ısısını engelleyen hem kışın sıcağı içeride tutan akıllı cam." }
];

const VARSAYILAN_YORUMLAR = [
  { id: "yrm_1", ad: "Ahmet Demir", puan: 5, metin: "Salon masamız için özel ölçü kristal cam kestirdik, rodaj işçiliği kusursuz." },
  { id: "yrm_2", ad: "Selin Karaca", puan: 5, metin: "Evimizin tüm camlarını Palğak Isıcam Sinerji ile yeniledik, ısınma farkı hemen hissediliyor." }
];

let veri = {
  urunler: [...VARSAYILAN_URUNLER],
  siparisler: [],
  ortakliklar: [],
  yorumlar: [...VARSAYILAN_YORUMLAR],
  kampanyaMetni: "Kış Sezonu Özel Kampanyası: Isıcam Sinerji & Konfor Serilerinde %20 İndirim ve Ücretsiz Keşif!",
  ziyaretSayisi: 142,
  silinenIdler: []
};

let kilitli = false;
let seciliKategori = "TUMU";

function diziYap(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter(Boolean);
  if (typeof v === "object") return Object.values(v).filter(Boolean);
  return [];
}

function guvenli(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function paraFormat(n) {
  return Math.round(Number(n) || 0).toLocaleString("tr-TR") + " TL";
}

function durumRozet(durum) {
  if (durum === "Kesimde / Hazırlanıyor") return "bg-primary";
  if (durum === "Teslim Edildi") return "bg-success";
  if (durum === "İptal Edildi") return "bg-danger";
  return "bg-warning text-dark";
}

async function buluttanCek() {
  try {
    const r = await fetch(`${FIREBASE_DB_URL}.json?t=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) return false;
    const g = await r.json();
    if (!g) return true;

    const silinen = new Set([
      ...diziYap(veri.silinenIdler).map(String),
      ...diziYap(g.silinenIdler).map(String)
    ]);

    const urunler = diziYap(g.urunler).filter(u => u && !silinen.has(String(u.id)));
    const siparisler = diziYap(g.siparisler).filter(s => s && !silinen.has(String(s.id)));
    const ortakliklar = diziYap(g.ortakliklar).filter(o => o && !silinen.has(String(o.id)));
    const yorumlar = diziYap(g.yorumlar);

    veri = {
      urunler: urunler.length > 0 ? urunler : [...VARSAYILAN_URUNLER],
      siparisler,
      ortakliklar,
      yorumlar: yorumlar.length > 0 ? yorumlar : [...VARSAYILAN_YORUMLAR],
      kampanyaMetni: g.kampanyaMetni || veri.kampanyaMetni,
      ziyaretSayisi: Math.max(Number(g.ziyaretSayisi || 0), Number(veri.ziyaretSayisi || 0)),
      silinenIdler: Array.from(silinen).slice(-250)
    };
    return true;
  } catch (e) {
    return false;
  }
}

async function bulutaKaydet() {
  kilitli = true;
  try {
    const r = await fetch(`${FIREBASE_DB_URL}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(veri)
    });
    return r.ok;
  } catch (e) {
    return false;
  } finally {
    setTimeout(() => { kilitli = false; }, 900);
  }
}

// ==========================================
// 1. MÜŞTERİ VİTRİN İŞLEMLERİ (index.html)
// ==========================================
function musteriKodSakla(kod) {
  const k = String(kod || "").trim().toUpperCase();
  if (!k) return;
  try {
    const mevcut = JSON.parse(localStorage.getItem(MUSTERI_SIPARIS_KEY) || "[]");
    const yeni = [k, ...(Array.isArray(mevcut) ? mevcut.filter(x => x !== k) : [])].slice(0, 8);
    localStorage.setItem(MUSTERI_SIPARIS_KEY, JSON.stringify(yeni));
  } catch (e) {}
}

function musteriKodlariniGetir() {
  try {
    const l = JSON.parse(localStorage.getItem(MUSTERI_SIPARIS_KEY) || "[]");
    return Array.isArray(l) ? l : [];
  } catch (e) {
    return [];
  }
}

function vitrinUrunleriniCiz() {
  const alan = document.getElementById("urunListesiAlani");
  const secici = document.getElementById("sipUrunSec");
  const kampanyaEl = document.getElementById("aktifKampanyaMetin");

  if (kampanyaEl) kampanyaEl.textContent = veri.kampanyaMetni;

  if (secici) {
    const onceki = secici.value;
    secici.innerHTML = veri.urunler.map(u =>
      `<option value="${guvenli(u.id)}" data-fiyat="${Number(u.fiyat || 0)}">${guvenli(u.ad)} (${paraFormat(u.fiyat)}/m²)</option>`
    ).join("");
    if (onceki && veri.urunler.some(u => String(u.id) === String(onceki))) {
      secici.value = onceki;
    }
    tutarHesapla();
  }

  if (!alan) return;
  const liste = seciliKategori === "TUMU"
    ? veri.urunler
    : veri.urunler.filter(u => u.kategori === seciliKategori);

  alan.innerHTML = liste.map(u => {
    let renkSinif = "bg-kristal";
    let ikon = "bi-gem";
    if (u.kategori === "Temperli") { renkSinif = "bg-temperli"; ikon = "bi-shield-check"; }
    if (u.kategori === "Isıcam") { renkSinif = "bg-isicam"; ikon = "bi-thermometer-sun"; }

    return `
      <div class="col-md-6 col-lg-4">
        <div class="card urun-kart rounded-4 h-100 p-3 bg-white">
          <div class="cam-gorsel-kutu ${renkSinif} mb-3">
            <i class="bi ${ikon}"></i>
          </div>
          <div class="d-flex justify-content-between align-items-center mb-1">
            <span class="badge bg-dark">${guvenli(u.kategori)} Cam</span>
            <span class="fw-bold text-primary">${paraFormat(u.fiyat)} / m²</span>
          </div>
          <h6 class="fw-bold mt-1">${guvenli(u.ad)}</h6>
          <p class="text-muted small flex-grow-1">${guvenli(u.aciklama)}</p>
          <button type="button" class="btn btn-outline-primary btn-sm w-100 fw-semibold" onclick="urunuSipariseSec('${guvenli(u.id)}')">
            Bu Üründen Sipariş Ver
          </button>
        </div>
      </div>
    `;
  }).join("");
}

window.urunuSipariseSec = function(urunId) {
  const secici = document.getElementById("sipUrunSec");
  if (secici) {
    secici.value = urunId;
    tutarHesapla();
  }
  document.getElementById("ozelSiparis")?.scrollIntoView({ behavior: "smooth" });
};

function tutarHesapla() {
  const secici = document.getElementById("sipUrunSec");
  const enInp = document.getElementById("sipEn");
  const boyInp = document.getElementById("sipBoy");
  const adetInp = document.getElementById("sipAdet");
  const cikti = document.getElementById("hesaplananTutarBilgi");
  if (!secici || !cikti) return;

  const seciliOpt = secici.options[secici.selectedIndex];
  const m2Fiyat = Number(seciliOpt ? seciliOpt.getAttribute("data-fiyat") : 0) || 0;
  const en = Number(enInp?.value || 0) || 0;
  const boy = Number(boyInp?.value || 0) || 0;
  const adet = Number(adetInp?.value || 1) || 1;

  const toplamM2 = ((en * boy) / 10000) * adet;
  const toplamTutar = Math.round(toplamM2 * m2Fiyat);

  cikti.textContent = `${toplamM2.toFixed(2)} m² — ${paraFormat(toplamTutar)}`;
  return { toplamM2: toplamM2.toFixed(2), toplamTutar };
}

function yorumlariCiz() {
  const alan = document.getElementById("yorumListesi");
  if (!alan) return;
  alan.innerHTML = [...veri.yorumlar].reverse().map(y => `
    <div class="border rounded-3 p-2 bg-white small">
      <div class="d-flex justify-content-between">
        <strong>${guvenli(y.ad)}</strong>
        <span class="text-warning">${"★".repeat(Number(y.puan || 5))}</span>
      </div>
      <div class="text-muted mt-1">${guvenli(y.metin)}</div>
    </div>
  `).join("");
}

function musteriSiparisTakipCiz() {
  const alan = document.getElementById("musteriSiparisSonuc");
  const inp = document.getElementById("takipKodInp");
  if (!alan) return;

  const yazilan = (inp ? inp.value : "").trim().toUpperCase();
  const kodlar = new Set(musteriKodlariniGetir());
  if (yazilan) kodlar.add(yazilan);

  const eslesen = veri.siparisler.filter(s => kodlar.has(String(s.kod || "").toUpperCase()));
  if (eslesen.length === 0) {
    if (yazilan) {
      alan.innerHTML = `<div class="alert alert-danger py-2 small mb-0"><strong>${guvenli(yazilan)}</strong> kodlu sipariş bulunamadı.</div>`;
    }
    return;
  }

  alan.innerHTML = [...eslesen].reverse().map(s => `
    <div class="border rounded-3 p-3 bg-light mb-2 small">
      <div class="d-flex justify-content-between align-items-center mb-1">
        <span class="badge bg-dark">${guvenli(s.kod)}</span>
        <span class="badge ${durumRozet(s.durum)}">${guvenli(s.durum)}</span>
      </div>
      <div class="fw-bold">${guvenli(s.urunAd)}</div>
      <div class="text-muted">Ölçü: ${guvenli(s.olcu)} (${s.adet} Adet) • Tutar: <strong>${paraFormat(s.tutar)}</strong></div>
      ${s.yoneticiNotu ? `<div class="alert alert-info py-1 px-2 mt-2 mb-0"><strong>Palğak Cam Notu:</strong> ${guvenli(s.yoneticiNotu)}</div>` : ""}
    </div>
  `).join("");
}

function vitrinSayfasiniBaslat() {
  const sipForm = document.getElementById("camSiparisForm");
  if (!sipForm) return;

  document.querySelectorAll(".kategori-btn").forEach(btn => {
    btn.addEventListener("click", function() {
      document.querySelectorAll(".kategori-btn").forEach(b => {
        b.classList.remove("btn-dark", "active");
        b.classList.add("btn-outline-dark");
      });
      this.classList.remove("btn-outline-dark");
      this.classList.add("btn-dark", "active");
      seciliKategori = this.getAttribute("data-kat") || "TUMU";
      vitrinUrunleriniCiz();
    });
  });

  ["sipUrunSec", "sipEn", "sipBoy", "sipAdet"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", tutarHesapla);
  });

  sipForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    const btn = document.getElementById("btnSiparisVer");
    const sonucKutu = document.getElementById("siparisSonucKutu");
    btn.disabled = true;
    btn.textContent = "Sipariş Oluşturuluyor...";
    kilitli = true;

    try {
      await buluttanCek();
      const urunId = document.getElementById("sipUrunSec").value;
      const urun = veri.urunler.find(u => String(u.id) === String(urunId)) || veri.urunler[0];
      const en = document.getElementById("sipEn").value;
      const boy = document.getElementById("sipBoy").value;
      const adet = Number(document.getElementById("sipAdet").value || 1);
      const hesap = tutarHesapla();
      const kod = "CAM-" + Math.floor(1000 + Math.random() * 9000);

      const yeniSiparis = {
        id: "sip_" + Date.now(),
        kod,
        musteri: document.getElementById("sipAd").value.trim(),
        tel: document.getElementById("sipTel").value.trim(),
        urunAd: urun ? urun.ad : "Özel Cam",
        olcu: `${en}x${boy} cm (${hesap.toplamM2} m²)`,
        adet,
        tutar: hesap.toplamTutar,
        adres: document.getElementById("sipAdres").value.trim(),
        durum: "Sipariş Alındı",
        yoneticiNotu: "",
        tarih: new Date().toLocaleString("tr-TR")
      };

      veri.siparisler.push(yeniSiparis);
      await bulutaKaydet();
      musteriKodSakla(kod);

      sonucKutu.className = "alert alert-success mt-3 mb-0 small";
      sonucKutu.innerHTML = `
        <strong>Siparişiniz Oluşturuldu!</strong> Takip Kodunuz: <span class="badge bg-dark fs-6">${kod}</span><br>
        Bu kodu not alın; sağ taraftan siparişinizin kesim ve teslimat aşamalarını canlı izleyebilirsiniz.
      `;
      sonucKutu.classList.remove("d-none");

      sipForm.reset();
      tutarHesapla();
      musteriSiparisTakipCiz();
    } finally {
      btn.disabled = false;
      btn.innerHTML = `<i class="bi bi-bag-check me-1"></i>Siparişi Oluştur`;
      setTimeout(() => { kilitli = false; }, 900);
    }
  });

  document.getElementById("btnTakipSorgula")?.addEventListener("click", async () => {
    const k = (document.getElementById("takipKodInp").value || "").trim().toUpperCase();
    if (k) musteriKodSakla(k);
    await buluttanCek();
    musteriSiparisTakipCiz();
  });

  document.getElementById("yorumForm")?.addEventListener("submit", async function(e) {
    e.preventDefault();
    kilitli = true;
    try {
      await buluttanCek();
      veri.yorumlar.push({
        id: "yrm_" + Date.now(),
        ad: document.getElementById("yrmAd").value.trim(),
        puan: Number(document.getElementById("yrmPuan").value || 5),
        metin: document.getElementById("yrmMetin").value.trim()
      });
      await bulutaKaydet();
      this.reset();
      yorumlariCiz();
    } finally {
      setTimeout(() => { kilitli = false; }, 900);
    }
  });

  document.getElementById("ortaklikForm")?.addEventListener("submit", async function(e) {
    e.preventDefault();
    kilitli = true;
    try {
      await buluttanCek();
      veri.ortakliklar.push({
        id: "ort_" + Date.now(),
        firma: document.getElementById("ortFirma").value.trim(),
        yetkili: document.getElementById("ortYetkili").value.trim(),
        iletisim: document.getElementById("ortIletisim").value.trim(),
        alan: document.getElementById("ortAlan").value,
        not: document.getElementById("ortNot").value.trim(),
        durum: "İnceleniyor",
        tarih: new Date().toLocaleString("tr-TR")
      });
      await bulutaKaydet();
      this.reset();
      const s = document.getElementById("ortaklikSonuc");
      if (s) {
        s.textContent = "Kurumsal ortaklık başvurunuz Palğak Cam yönetimine iletildi. En kısa sürede dönüş yapılacaktır.";
        s.classList.remove("d-none");
      }
    } finally {
      setTimeout(() => { kilitli = false; }, 900);
    }
  });
}

// ==========================================
// 2. YÖNETİCİ PANELİ İŞLEMLERİ (yonetici.html)
// ==========================================
function yoneticiYaziyorMu() {
  if (kilitli) return true;
  const a = document.activeElement;
  return a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT");
}

function yoneticiPanelCiz() {
  const sipListe = document.getElementById("yoneticiSiparisListesi");
  if (!sipListe) return;

  const toplamCiro = veri.siparisler
    .filter(s => s.durum !== "İptal Edildi")
    .reduce((acc, s) => acc + Number(s.tutar || 0), 0);

  document.getElementById("ozetSiparisSayi").textContent = veri.siparisler.length;
  document.getElementById("ozetCiro").textContent = paraFormat(toplamCiro);
  document.getElementById("ozetZiyaret").textContent = veri.ziyaretSayisi;
  document.getElementById("ozetOrtaklik").textContent = veri.ortakliklar.length;

  const kampInp = document.getElementById("kampanyaDuyuruInp");
  if (kampInp && document.activeElement !== kampInp) {
    kampInp.value = veri.kampanyaMetni;
  }

  if (veri.siparisler.length === 0) {
    sipListe.innerHTML = `<div class="border rounded-3 p-4 text-center text-muted small bg-light">Henüz sipariş gelmedi.</div>`;
  } else {
    sipListe.innerHTML = [...veri.siparisler].reverse().map(s => `
      <div class="border rounded-3 p-3 bg-light">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">
          <div>
            <span class="badge bg-dark me-1">${guvenli(s.kod)}</span>
            <span class="badge ${durumRozet(s.durum)}">${guvenli(s.durum)}</span>
            <strong class="ms-2">${guvenli(s.musteri)}</strong>
            <span class="text-muted small">• ${guvenli(s.tel)}</span>
          </div>
          <div class="fw-bold text-success">${paraFormat(s.tutar)}</div>
        </div>
        <div class="small mb-2">
          <strong>Ürün:</strong> ${guvenli(s.urunAd)} • <strong>Ölçü:</strong> ${guvenli(s.olcu)} (${s.adet} Adet)<br>
          <span class="text-muted"><strong>Adres/Not:</strong> ${guvenli(s.adres)} (${guvenli(s.tarih)})</span>
        </div>
        <div class="input-group input-group-sm mb-2">
          <input type="text" id="sipNot_${s.id}" class="form-control bg-white" value="${guvenli(s.yoneticiNotu || "")}" placeholder="Müşteriye not yaz (Örn: Camınız kesime alındı, yarın teslim)...">
          <button type="button" class="btn btn-outline-primary" onclick="siparisNotKaydet('${s.id}')">Notu İlet</button>
        </div>
        <div class="d-flex flex-wrap justify-content-between gap-2 pt-2 border-top">
          <div class="btn-group btn-group-sm">
            <button type="button" class="btn btn-primary" onclick="siparisDurumDegistir('${s.id}', 'Kesimde / Hazırlanıyor')">Kesimde</button>
            <button type="button" class="btn btn-success" onclick="siparisDurumDegistir('${s.id}', 'Teslim Edildi')">Teslim Edildi</button>
            <button type="button" class="btn btn-warning" onclick="siparisDurumDegistir('${s.id}', 'İptal Edildi')">İptal</button>
          </div>
          <button type="button" class="btn btn-outline-danger btn-sm" onclick="kayitSil('siparis', '${s.id}')">Sil</button>
        </div>
      </div>
    `).join("");
  }

  const ortListe = document.getElementById("yoneticiOrtaklikListesi");
  if (ortListe) {
    if (veri.ortakliklar.length === 0) {
      ortListe.innerHTML = `<div class="text-muted small">Henüz kurumsal firma ortaklığı başvurusu yok.</div>`;
    } else {
      ortListe.innerHTML = [...veri.ortakliklar].reverse().map(o => `
        <div class="border rounded-3 p-3 bg-light small d-flex justify-content-between align-items-start gap-2">
          <div>
            <strong>${guvenli(o.firma)}</strong> (${guvenli(o.yetkili)} • ${guvenli(o.iletisim)})<br>
            <span class="badge bg-info text-dark">${guvenli(o.alan)}</span>
            <p class="mb-0 mt-1 text-muted">${guvenli(o.not)}</p>
          </div>
          <button type="button" class="btn btn-outline-danger btn-sm" onclick="kayitSil('ortaklik', '${o.id}')">Sil</button>
        </div>
      `).join("");
    }
  }

  const urnListe = document.getElementById("yoneticiUrunListesi");
  if (urnListe) {
    urnListe.innerHTML = veri.urunler.map(u => `
      <div class="border rounded-3 p-2 bg-light small d-flex justify-content-between align-items-center">
        <div>
          <div class="fw-bold">${guvenli(u.ad)}</div>
          <span class="text-muted">${guvenli(u.kategori)} • ${paraFormat(u.fiyat)}/m²</span>
        </div>
        <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2" onclick="kayitSil('urun', '${u.id}')">Sil</button>
      </div>
    `).join("");
  }
}

window.siparisDurumDegistir = async function(id, yeniDurum) {
  kilitli = true;
  try {
    await buluttanCek();
    const s = veri.siparisler.find(x => String(x.id) === String(id));
    if (s) s.durum = yeniDurum;
    await bulutaKaydet();
    yoneticiPanelCiz();
  } finally {
    setTimeout(() => { kilitli = false; }, 900);
  }
};

window.siparisNotKaydet = async function(id) {
  const inp = document.getElementById("sipNot_" + id);
  if (!inp) return;
  kilitli = true;
  try {
    await buluttanCek();
    const s = veri.siparisler.find(x => String(x.id) === String(id));
    if (s) s.yoneticiNotu = inp.value.trim();
    await bulutaKaydet();
    yoneticiPanelCiz();
  } finally {
    setTimeout(() => { kilitli = false; }, 900);
  }
};

window.kayitSil = async function(tur, id) {
  const silId = String(id);
  kilitli = true;
  try {
    if (!veri.silinenIdler.includes(silId)) veri.silinenIdler.push(silId);
    if (tur === "siparis") veri.siparisler = veri.siparisler.filter(x => String(x.id) !== silId);
    if (tur === "ortaklik") veri.ortakliklar = veri.ortakliklar.filter(x => String(x.id) !== silId);
    if (tur === "urun") veri.urunler = veri.urunler.filter(x => String(x.id) !== silId);
    await bulutaKaydet();
    yoneticiPanelCiz();
  } finally {
    setTimeout(() => { kilitli = false; }, 900);
  }
};

function yoneticiSayfasiniBaslat() {
  const girisKutu = document.getElementById("girisKutu");
  const anaPanel = document.getElementById("yoneticiAnaPanel");
  if (!girisKutu || !anaPanel) return;

  const paneliAc = async () => {
    girisKutu.classList.add("d-none");
    anaPanel.classList.remove("d-none");
    await buluttanCek();
    yoneticiPanelCiz();
  };

  if (sessionStorage.getItem(OTURUM_KEY) === "1") {
    paneliAc();
  }

  document.getElementById("yoneticiGirisForm")?.addEventListener("submit", function(e) {
    e.preventDefault();
    if (document.getElementById("yoneticiSifreInp").value === YONETICI_SIFRE) {
      sessionStorage.setItem(OTURUM_KEY, "1");
      document.getElementById("sifreHataMesaj").classList.add("d-none");
      paneliAc();
    } else {
      document.getElementById("sifreHataMesaj").classList.remove("d-none");
    }
  });

  document.getElementById("btnCikis")?.addEventListener("click", () => {
    sessionStorage.removeItem(OTURUM_KEY);
    location.reload();
  });

  document.getElementById("btnKampanyaKaydet")?.addEventListener("click", async () => {
    const metin = document.getElementById("kampanyaDuyuruInp").value.trim();
    if (!metin) return;
    kilitli = true;
    try {
      await buluttanCek();
      veri.kampanyaMetni = metin;
      await bulutaKaydet();
      yoneticiPanelCiz();
    } finally {
      setTimeout(() => { kilitli = false; }, 900);
    }
  });

  document.getElementById("yeniUrunForm")?.addEventListener("submit", async function(e) {
    e.preventDefault();
    kilitli = true;
    try {
      await buluttanCek();
      veri.urunler.push({
        id: "urn_" + Date.now(),
        ad: document.getElementById("urnAd").value.trim(),
        kategori: document.getElementById("urnKat").value,
        fiyat: Number(document.getElementById("urnFiyat").value || 0),
        aciklama: document.getElementById("urnAciklama").value.trim()
      });
      await bulutaKaydet();
      this.reset();
      yoneticiPanelCiz();
    } finally {
      setTimeout(() => { kilitli = false; }, 900);
    }
  });

  document.getElementById("btnPanelYenile")?.addEventListener("click", async () => {
    await buluttanCek();
    yoneticiPanelCiz();
  });
}

// ==========================================
// BAŞLATMA VE OTOMATİK GÜNCELLEME
// ==========================================
(async function baslat() {
  vitrinSayfasiniBaslat();
  yoneticiSayfasiniBaslat();

  await buluttanCek();

  if (document.getElementById("urunListesiAlani")) {
    veri.ziyaretSayisi = Number(veri.ziyaretSayisi || 0) + 1;
    bulutaKaydet();
    vitrinUrunleriniCiz();
    yorumlariCiz();
    musteriSiparisTakipCiz();
  }

  if (sessionStorage.getItem(OTURUM_KEY) === "1") {
    yoneticiPanelCiz();
  }

  setInterval(async () => {
    if (kilitli) return;
    await buluttanCek();
    if (document.getElementById("urunListesiAlani")) {
      const kampanyaEl = document.getElementById("aktifKampanyaMetin");
      if (kampanyaEl) kampanyaEl.textContent = veri.kampanyaMetni;
      musteriSiparisTakipCiz();
      yorumlariCiz();
    }
    if (sessionStorage.getItem(OTURUM_KEY) === "1" && !yoneticiYaziyorMu()) {
      yoneticiPanelCiz();
    }
  }, 3500);
})();
