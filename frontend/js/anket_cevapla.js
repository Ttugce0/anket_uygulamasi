// js/anket_cevapla.js
document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const shortCode = params.get("shortCode");

  const anketBaslik = document.getElementById("anketBaslik");
  const bilgiMesaji = document.getElementById("bilgiMesaji");
  const girisUyarisi = document.getElementById("girisUyarisi");
  const yetkiUyarisi = document.getElementById("yetkiUyarisi");
  const tarihUyarisi = document.getElementById("tarihUyarisi");
  const anketForm = document.getElementById("anketForm");
  const soruContainer = document.getElementById("soru-container");
  const kullaniciBilgiAlani = document.getElementById("kullaniciBilgiAlani");
  const mesaj = document.getElementById("mesaj");

  const API_BASE = "http://localhost:5000"; // backend base URL
  const token = localStorage.getItem("token") || null;
  const currentUser = (() => {
    try { return JSON.parse(localStorage.getItem("user") || "{}"); }
    catch { return {}; }
  })();

  const headersJson = token
    ? { "Content-Type": "application/json", "Authorization": `Bearer ${token}` }
    : { "Content-Type": "application/json" };

  const showMsg = (cls, text) => {
    mesaj.className = `p-4 mt-4 rounded text-center font-medium ${cls}`;
    mesaj.innerText = text;
    mesaj.classList.remove("hidden");
  };

  // =========================
  // 🔐 shortCode varsa ve login yoksa -> login sayfasına yönlendir
  // =========================
  if (shortCode && !token) {
    window.location.href = `login.html?redirect=/frontend/anket_cevapla.html?shortCode=${shortCode}`;
    return;
  }

  // =========================
  // 1) shortCode YOKSA: Aktif anket listesi
  // =========================
  if (!shortCode) {
    const container = document.querySelector("main") || document.body;
    anketBaslik.innerText = "Aktif Anketler";
    anketForm.classList.add("hidden");

    const liste = document.createElement("div");
    liste.id = "aktifAnketler";
    liste.className = "space-y-4";
    liste.innerHTML = `<div class="p-4 rounded bg-blue-50 text-blue-700">Aktif anketler yükleniyor...</div>`;
    container.appendChild(liste);

    try {
     const res = await fetch(`${API_BASE}/api/anketler/public`, { headers: headersJson });

      const data = await res.json();   // ❌ catch kaldırıldı

      liste.innerHTML = "";

      if (res.status === 401) { girisUyarisi.classList.remove("hidden"); return; }
      if (res.status === 403) { yetkiUyarisi.classList.remove("hidden"); return; }
      if (!res.ok) {
        const msg = data?.mesaj || data?.message || "Aktif anketler alınamadı.";
        liste.innerHTML = `<div class="p-4 rounded bg-red-100 text-red-700">${msg}</div>`;
        return;
      }

   const anketler = Array.isArray(data.items) ? data.items : [];



      if (!anketler.length) {
        liste.innerHTML = `<div class="p-4 rounded bg-yellow-50 text-yellow-800">Şu anda aktif anket bulunmuyor.</div>`;
        return;
      }

      anketler.forEach(a => {
        const kod = a.shortCode || a.kisaKod;
        const baslik = (a.baslik && a.baslik.trim() !== "") 
  ? a.baslik 
  : (a.aciklama || "Anket");


        const href = kod ? `?shortCode=${encodeURIComponent(kod)}` : "#";
        liste.innerHTML += `
          <div class="border rounded-xl p-4 shadow-sm bg-white">
            <div class="flex items-start justify-between gap-4">
              <div><h2 class="text-lg font-semibold text-gray-800">${baslik}</h2></div>
              <a href="${href}"
                 class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium">
                Cevapla
              </a>
            </div>
          </div>
        `;
      });
    } catch (e) {
      console.error("aktif anketler yükleme hatası:", e);
      liste.innerHTML = `<div class="p-4 rounded bg-red-100 text-red-700">Sunucuya bağlanırken hata oluştu.</div>`;
    }
    return;
  }

  // =========================
  // 2) shortCode VARSA: anketi getir
  // =========================
  let anket;
  try {
    const res = await fetch(`${API_BASE}/api/anketler/kod/${encodeURIComponent(shortCode)}`, { headers: headersJson });
    const json = await res.json().catch(() => ({}));

    if (res.status === 401) { girisUyarisi.classList.remove("hidden"); return; }
    if (res.status === 403) { yetkiUyarisi.classList.remove("hidden"); return; }
    if (!res.ok) {
      anketBaslik.innerText = json?.mesaj || json?.message || "Anket bulunamadı.";
      return;
    }
    anket = json;
  } catch (err) {
    console.error("anket yükleme hatası:", err);
    anketBaslik.innerText = "❌ Anket yüklenemedi.";
    return;
  }

    // Başlık
  anketBaslik.innerText = anket?.baslik || "Anket";

  // Anonim / İsimli
  if (anket?.anonim === true || anket?.responseType === "anonymous") {
    bilgiMesaji.classList.remove("hidden");
    bilgiMesaji.innerText = "🔒 Bu anket anonimdir. Yanıtlarınız kimlik bilgilerinizle eşleştirilmeden kaydedilecektir.";
    kullaniciBilgiAlani?.classList.add("hidden");
  } else {
    bilgiMesaji.classList.remove("hidden");
    bilgiMesaji.innerText = "👤 Bu anket açık beyanlıdır. Yanıtlarınız kimliğinizle birlikte kaydedilecektir.";
    kullaniciBilgiAlani?.classList.remove("hidden");
  }

  // Tarih kontrolleri
  const simdi = new Date();
  const baslangic = anket?.baslangicTarihi || anket?.startDate;
  const bitis = anket?.bitisTarihi || anket?.endDate;

  if (baslangic && simdi < new Date(baslangic)) {
    tarihUyarisi.classList.remove("hidden");
    tarihUyarisi.innerText = "⏳ Bu anket henüz başlamadı.";
    return;
  }
  if (bitis && simdi > new Date(bitis)) {
    tarihUyarisi.classList.remove("hidden");
    tarihUyarisi.innerText = "❌ Bu anketin süresi dolmuştur.";
    return;
  }

  // Soruları render et
  const sorular = anket?.sorular || [];
  soruContainer.innerHTML = "";
  sorular.forEach((soru, idx) => {
    const id = soru?._id || `q_${idx}`;
    const tip = soru?.tip || "metin";
    const zorunlu = !!soru?.zorunlu;
    const yazi = soru?.soruMetni || `Soru ${idx + 1}`;
    const secenekler = soru?.secenekler || [];

    const soruDiv = document.createElement("div");
    soruDiv.className = "soru mb-4";
    soruDiv.dataset.id = id;
    soruDiv.dataset.tip = tip;
    soruDiv.dataset.zorunlu = zorunlu ? "1" : "0";

    let labelHtml = `<label class="font-medium text-gray-800">${idx + 1}. ${yazi}${zorunlu ? '<span class="text-red-600 ml-1">*</span>' : ''}</label>`;
    let inputHtml = "";

    if (tip === "metin") {
      inputHtml = `<input type="text" class="w-full border rounded p-2 mt-2" />`;
    } else if (tip === "coktanSecmeli") {
      const name = `soru_${id}`;
      inputHtml = secenekler.map(sec => `
        <label class="flex items-center space-x-2 mt-2">
          <input type="radio" name="${name}" value="${sec}">
          <span>${sec}</span>
        </label>
      `).join("");
    } else if (tip === "aciklama") {
      inputHtml = `<textarea class="w-full border rounded p-2 mt-2" rows="3"></textarea>`;
    } else {
      inputHtml = `<input type="text" class="w-full border rounded p-2 mt-2" />`;
    }

    soruDiv.innerHTML = `${labelHtml}${inputHtml}`;
    soruContainer.appendChild(soruDiv);
  });

  // =========================
  // 3) Form gönderme
  // =========================
  anketForm.classList.remove("hidden");
  anketForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // 🔐 Cevap göndermeden önce login kontrolü
    if (!token) {
      showMsg("bg-red-100 text-red-700", "❌ Cevap gönderebilmek için giriş yapmalısınız.");
      return;
    }

    const submitBtn = document.getElementById("submitBtn");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add("opacity-60", "cursor-not-allowed");
    }

    // cevapları topla
    const cevaplar = [];
    let eksikVar = false;
    document.querySelectorAll(".soru").forEach(soruEl => {
      const tip = soruEl.dataset.tip;
      const zorunlu = soruEl.dataset.zorunlu === "1";
      let yanit = "";

      if (tip === "coktanSecmeli") {
        const secili = soruEl.querySelector("input[type=radio]:checked");
        yanit = secili ? secili.value : "";
      } else {
        yanit = soruEl.querySelector("input, textarea")?.value?.trim() || "";
      }

      if (zorunlu && !yanit) eksikVar = true;
      cevaplar.push({ soruId: soruEl.dataset.id, yanit });
    });

    if (eksikVar) {
      showMsg("bg-yellow-100 text-yellow-700", "⚠️ Zorunlu soruları boş bırakamazsınız.");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("opacity-60", "cursor-not-allowed");
      }
      return;
    }

    const anonim = anket?.anonim === true;
    const adSoyad = anonim ? null : (document.getElementById("adSoyad")?.value?.trim() || currentUser?.adSoyad || null);

    const cevapData = { adSoyad, cevaplar };

    try {
      const resCevap = await fetch(`${API_BASE}/api/anketler/${encodeURIComponent(shortCode)}`, {
        method: "POST",
        headers: headersJson,
        body: JSON.stringify(cevapData),
      });

      const result = await resCevap.json();

      if (resCevap.ok) {
        showMsg("bg-green-100 text-green-700", "✅ Cevabınız kaydedildi. Teşekkürler!");
        anketForm.classList.add("hidden");
      } else {
        const msg = result?.mesaj || result?.message || "❌ Hata oluştu.";
        showMsg("bg-red-100 text-red-700", msg);
      }
    } catch (err) {
      console.error("cevap gönderme hatası:", err);
      showMsg("bg-red-100 text-red-700", "❌ Sunucuya bağlanırken hata oluştu.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("opacity-60", "cursor-not-allowed");
      }
    }
  });
});
