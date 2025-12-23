document.addEventListener("DOMContentLoaded", async () => {
  const anketListesi = document.getElementById("anket-listesi");
  const mesaj = document.getElementById("mesaj");

  const token = localStorage.getItem("token"); // ✅ Kullanıcı girişi kontrolü

  // ✅ Yardımcı: Bu kullanıcı bu anketi görebilir mi?
  async function canUserAccess(anket) {
    // Public ise herkes görür
    if (!anket.ozel) return true;

    // Üyelere özel (grup değil): giriş gerekiyorsa, token olmalı
    if (anket.ozel && !anket.sadeceUyelereOzel) {
      return !!token;
    }

    // Gruba özel: token yoksa gösterme
    if (anket.ozel && anket.sadeceUyelereOzel && !token) return false;

    // Gruba özel + token var → backend'e sor (200 ise göster, 401/403 ise gizle)
    try {
      const r = await fetch(`http://localhost:5000/api/anketler/kod/${anket.shortCode}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return r.status === 200;
    } catch {
      return false;
    }
  }

  try {
    // ✅ Authorization header'ı opsiyonel ekle (backend kullanıcıya göre filtreleyebilir)
const res = await fetch("http://localhost:5000/api/anketler/public", {
  headers: token ? { Authorization: `Bearer ${token}` } : {}
});

if (!res.ok) throw new Error("Anketler yüklenemedi");

const data = await res.json();          // ✅ önce data al
const anketler = data.items || [];      // ✅ backend "items" içinde array döndürüyor

if (anketler.length === 0) {
  mesaj.textContent = "Şu anda aktif bir anket bulunmamaktadır.";
  return;
}

    let gosterilenAnketSayisi = 0;

    // ✅ Hepsi için erişim izni kontrolünü paralel yap
    const visibility = await Promise.all(
      anketler.map(async (a) => ({ a, show: await canUserAccess(a) }))
    );

    visibility.forEach(({ a: anket, show }) => {
      if (!show) return; // yetkisi yoksa listeleme

      const li = document.createElement("li");
      li.className = "bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition duration-300";

      const baslik = document.createElement("h3");
      baslik.textContent = anket.baslik;
      baslik.className = "text-xl font-bold text-indigo-700 mb-2";

      const aciklama = document.createElement("p");
      aciklama.textContent = anket.aciklama || "Açıklama yok.";
      aciklama.className = "text-gray-600 mb-4";

      const cevaplaLink = document.createElement("a");
      cevaplaLink.href = `anket_cevapla.html?shortCode=${anket.shortCode}`;
      cevaplaLink.textContent = "✅ Ankete Katıl";
      cevaplaLink.className = "inline-block bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm";

      li.appendChild(baslik);
      li.appendChild(aciklama);
      li.appendChild(cevaplaLink);

      anketListesi.appendChild(li);
      gosterilenAnketSayisi++;
    });

    if (gosterilenAnketSayisi === 0) {
      mesaj.textContent = "Görebileceğiniz bir anket bulunmamaktadır.";
    }

  } catch (error) {
    mesaj.textContent = "Bir hata oluştu: " + error.message;
  }
});
