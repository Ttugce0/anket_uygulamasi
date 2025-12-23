// dashboard.js
document.addEventListener("DOMContentLoaded", async () => {
  const listeContainer = document.getElementById("anket-listesi");
  const sablonContainer = document.getElementById("sablon-listesi");

  // ✅ Kullanıcının token'ını localStorage’dan al
  const token = localStorage.getItem("token");

  // ================================
  // 1) PUBLIC ANKETLERİ GETİR
  // ================================
  try {
    const res = await fetch("http://localhost:5000/api/anketler/public");
    const data = await res.json();

    if (!res.ok) throw new Error(data.message || "Anket listesi alınamadı");

    if (!Array.isArray(data) || data.length === 0) {
      listeContainer.innerHTML = `
        <div class="p-4 bg-yellow-100 text-yellow-800 rounded-lg shadow-md text-center">
          Henüz herkese açık bir anket yok.
        </div>`;
    } else {
      data.forEach((anket) => {
        const kart = document.createElement("div");
        kart.className =
          "p-6 mb-4 bg-white rounded-xl shadow-md flex justify-between items-center";

        kart.innerHTML = `
          <div>
            <h3 class="text-lg font-semibold text-indigo-700">${anket.baslik}</h3>
            <p class="text-sm text-gray-500">Kısa Kod: ${anket.shortCode}</p>
          </div>
          <button 
            class="katil-btn px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            data-shortcode="${anket.shortCode}">
            Katıl
          </button>
        `;

        listeContainer.appendChild(kart);
      });

      // Katıl butonlarını bağla
      document.querySelectorAll(".katil-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const shortcode = e.target.dataset.shortcode;
          window.location.href = `anket_cevapla.html?shortCode=${shortcode}`;
        });
      });
    }
  } catch (err) {
    console.error("⛔ Dashboard JS Hatası:", err);
    listeContainer.innerHTML = `
      <div class="p-4 bg-red-100 text-red-800 rounded-lg shadow-md text-center">
        Hata: ${err.message}
      </div>`;
  }

  // ================================
  // 2) HAZIR ŞABLONLARI GETİR
  // ================================
  try {
    const res = await fetch("http://localhost:5000/api/form-sablonlari", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    const sablonlar = await res.json();

    if (!res.ok) throw new Error(sablonlar.message || "Şablonlar alınamadı");

    if (!Array.isArray(sablonlar) || sablonlar.length === 0) {
      sablonContainer.innerHTML = `
        <div class="p-4 bg-yellow-100 text-yellow-800 rounded-lg shadow-md text-center">
          Henüz kaydedilmiş bir şablon yok.
        </div>`;
    } else {
      sablonlar.forEach((sablon) => {
        const kart = document.createElement("div");
        kart.className =
          "p-6 mb-4 bg-white rounded-xl shadow-md flex justify-between items-center";

        kart.innerHTML = `
          <div>
            <h3 class="text-lg font-semibold text-green-700">${sablon.sablonAdi}</h3>
            <p class="text-sm text-gray-500">Oluşturma: ${new Date(sablon.createdAt).toLocaleDateString()}</p>
          </div>
          <button 
            class="kullan-btn px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            data-id="${sablon._id}">
            Kullan
          </button>
        `;

        sablonContainer.appendChild(kart);
      });

      // Kullan butonlarını bağla
      document.querySelectorAll(".kullan-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const sablonId = e.target.dataset.id;
          window.location.href = `anket_olustur.html?sablonId=${sablonId}`;
        });
      });
    }
  } catch (err) {
    console.error("⛔ Şablon Yükleme Hatası:", err);
    sablonContainer.innerHTML = `
      <div class="p-4 bg-red-100 text-red-800 rounded-lg shadow-md text-center">
        Hata: ${err.message}
      </div>`;
  }
});
