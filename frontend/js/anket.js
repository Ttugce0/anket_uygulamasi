document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');

  const sablonSelect = document.getElementById('sablon-sec');
  if (sablonSelect) {
    try {
      const res = await fetch("http://localhost:5000/api/form-sablonlari", {
        headers: { Authorization: `Bearer ${token}` }
      });

      const json = await res.json();
      console.log("📂 Gelen sablon json:", json);

      // ✅ Gelen cevap array mi yoksa {sablonlar: [...]} mı kontrol et
      const sablonlar = Array.isArray(json) ? json : json.sablonlar || [];

      if (sablonlar.length === 0) {
        console.warn("⚠️ Hiç şablon bulunamadı.");
      }

      sablonlar.forEach(sablon => {
        const option = document.createElement("option");
        option.value = sablon._id;
        option.textContent = sablon.sablonAdi;
        option.classList.add("text-gray-700", "bg-white");
        sablonSelect.appendChild(option);
      });
    } catch (err) {
      console.error("Şablonlar yüklenemedi:", err.message);
    }

    sablonSelect.addEventListener("change", async (e) => {
      const sablonId = e.target.value;
      const soruAlani = document.getElementById("soruAlani");
      soruAlani.innerHTML = "";

      if (!sablonId) return;

      try {
        const res = await fetch(`http://localhost:5000/api/form-sablonlari/${sablonId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const sablon = await res.json();

        sablon.sorular.forEach((soru) => {
          const soruDiv = document.createElement('div');
          soruDiv.classList.add('soru', 'mb-6', 'p-4', 'border', 'rounded', 'bg-gray-50');

          soruDiv.innerHTML = `
            <input type="text" name="soruMetni" placeholder="Soru Metni" value="${soru.soruMetni}" required class="w-full p-2 border rounded mb-2" />
            <select name="soruTipi" class="w-full p-2 border rounded mb-2">
              <option value="tekSecim" ${soru.soruTipi === "tekSecim" ? "selected" : ""}>Tek Seçim</option>
              <option value="cokluSecim" ${soru.soruTipi === "cokluSecim" ? "selected" : ""}>Çoklu Seçim</option>
            </select>
            <div class="secenekler space-y-2">
              ${soru.secenekler.map(sec => `<input type="text" name="secenek" value="${sec.secenekMetni}" required class="w-full p-2 border rounded" />`).join('')}
            </div>
            <button type="button" class="secenekEkleBtn mt-2 px-3 py-1 bg-blue-500 text-white rounded">Seçenek Ekle</button>
          `;

          soruDiv.querySelector('.secenekEkleBtn').addEventListener('click', () => {
            const yeniSecenek = document.createElement('input');
            yeniSecenek.type = 'text';
            yeniSecenek.name = 'secenek';
            yeniSecenek.placeholder = 'Yeni Seçenek';
            yeniSecenek.required = true;
            yeniSecenek.classList.add("w-full", "p-2", "border", "rounded", "mt-2");
            soruDiv.querySelector('.secenekler').appendChild(yeniSecenek);
          });

          soruAlani.appendChild(soruDiv);
        });

      } catch (err) {
        console.error("Şablon getirilemedi:", err.message);
      }
    });
  }

  // ✅ Kullanıcı gruplarını ekrana bas
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const groupContainer = document.getElementById("grupListesi"); // <div id="grupListesi"></div> HTML'de olmalı
  if (groupContainer && Array.isArray(currentUser.groups)) {
    currentUser.groups.forEach(grup => {
      const label = document.createElement("label");
      label.classList.add("flex", "items-center", "space-x-2", "mb-2");

      label.innerHTML = `
        <input type="checkbox" name="grupSecim" value="${grup}" class="rounded border-gray-300">
        <span>${grup}</span>
      `;
      groupContainer.appendChild(label);
    });
  }

  // ✅ Aşağısı senin orijinal kodun olduğu gibi kaldı
  if (document.getElementById('soruEkleBtn')) {
    document.getElementById('soruEkleBtn').addEventListener('click', () => {
      const soruAlani = document.getElementById('soruAlani');
      const soruDiv = document.createElement('div');
      soruDiv.classList.add('soru', 'mb-6', 'p-4', 'border', 'rounded', 'bg-gray-50');

      soruDiv.innerHTML = `
        <input type="text" name="soruMetni" placeholder="Soru Metni" required class="w-full p-2 border rounded mb-2" />
        <select name="soruTipi" class="w-full p-2 border rounded mb-2">
          <option value="tekSecim">Tek Seçim</option>
          <option value="cokluSecim">Çoklu Seçim</option>
        </select>
        <div class="secenekler space-y-2">
          <input type="text" name="secenek" placeholder="Seçenek 1" required class="w-full p-2 border rounded" />
          <input type="text" name="secenek" placeholder="Seçenek 2" required class="w-full p-2 border rounded" />
        </div>
        <button type="button" class="secenekEkleBtn mt-2 px-3 py-1 bg-blue-500 text-white rounded">Seçenek Ekle</button>
      `;

      soruDiv.querySelector('.secenekEkleBtn').addEventListener('click', () => {
        const yeniSecenek = document.createElement('input');
        yeniSecenek.type = 'text';
        yeniSecenek.name = 'secenek';
        yeniSecenek.placeholder = 'Yeni Seçenek';
        yeniSecenek.required = true;
        yeniSecenek.classList.add("w-full", "p-2", "border", "rounded", "mt-2");
        soruDiv.querySelector('.secenekler').appendChild(yeniSecenek);
      });

      soruAlani.appendChild(soruDiv);
    });

    // ✅ GRUP parser
    function parseAllowedGroups(text) {
      return (text || '')
        .split(/[,\n;]+/)
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
    }

    document.getElementById('anketForm').addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!token) {
        document.getElementById('anketHata').textContent = 'Anket oluşturmak için giriş yapmalısınız.';
        return;
      }

      const baslik = document.getElementById('baslik').value.trim();
      const aciklama = document.getElementById('aciklama').value.trim();
      const gizlilik = document.getElementById('gizlilik').value;
      const bitisTarihi = document.getElementById('bitisTarihi').value;
      const sablonId = document.getElementById('sablon-sec')?.value || null;
      const sablonKaydet = document.getElementById('sablonKaydet')?.checked || false;
      const sadeceUyelereOzel = document.getElementById('uyelereOzel')?.checked || false;

      const grubaOzelSecili = document.getElementById('grubaOzel')?.checked || false;
      const allowedGroupsText  = document.getElementById('allowed-groups')?.value || '';

      // 🔥 Hem seçilen hem elle yazılan grupları topla
      const seciliGruplar = Array.from(document.querySelectorAll("input[name='grupSecim']:checked"))
        .map(el => el.value);
      const izinliGruplar = [
        ...seciliGruplar,
        ...parseAllowedGroups(allowedGroupsText)
      ];

      const sorular = [];
      const soruDivleri = document.querySelectorAll('.soru');

      soruDivleri.forEach(soruDiv => {
        const soruMetni = soruDiv.querySelector('input[name="soruMetni"]').value.trim();
        const soruTipi = soruDiv.querySelector('select[name="soruTipi"]').value;
        const secenekInputs = soruDiv.querySelectorAll('input[name="secenek"]');

        const secenekler = [];
        secenekInputs.forEach(input => {
          const secenekMetni = input.value.trim();
          if (secenekMetni) {
            secenekler.push({ secenekMetni });
          }
        });

        if (soruMetni && secenekler.length > 0) {
          sorular.push({ soruMetni, soruTipi, secenekler });
        }
      });

      const anketHataEl = document.getElementById('anketHata');
      anketHataEl.textContent = '';

      const anketVerisi = {
        baslik,
        aciklama,
        gizlilik,
        bitisTarihi,
        sorular,
        sadeceUyelereOzel,
        sablonId   // ✅ EKLENDİ
      };

      if (grubaOzelSecili) {
        if (izinliGruplar.length === 0) {
          anketHataEl.textContent = 'Gruba özel anket için en az 1 grup adı girin.';
          return;
        }
        anketVerisi.ozel = true;
        anketVerisi.sadeceUyelereOzel = true;
        anketVerisi.izinliGruplar = izinliGruplar;
      } else if (sadeceUyelereOzel) {
        anketVerisi.ozel = true;
      } else {
        anketVerisi.ozel = false;
        anketVerisi.sadeceUyelereOzel = false;
      }

      try {
        const res = await fetch('http://localhost:5000/api/anketler/olustur', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(anketVerisi)
        });

        let data;
        try {
          data = await res.json();  // ✅ HTML dönerse patlamasın diye
        } catch {
          data = { message: "Beklenmeyen cevap" };
        }

        if (!res.ok) {
          anketHataEl.textContent = data.message || 'Kayıt başarısız';
          return;
        }

        // ✅ ŞABLON KAYDETME KISMI
        if (sablonKaydet) {
          try {
            const user = JSON.parse(localStorage.getItem("user") || "{}");

            const sablonKayit = await fetch('http://localhost:5000/api/form-sablonlari/olustur', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({
                sablonAdi: `${baslik} Şablonu`,
                sorular,
                olusturanKullanici: user._id
              })
            });

            let sablonSonuc;
            try {
              sablonSonuc = await sablonKayit.json();
            } catch {
              sablonSonuc = { message: "Beklenmeyen cevap" };
            }

            console.log("📂 Şablon kaydetme isteği gönderildi:", {
              status: sablonKayit.status,
              body: sablonSonuc
            });

            if (!sablonKayit.ok) {
              console.error("❌ Şablon kaydedilemedi:", sablonSonuc.message);
            } else {
              console.log("✅ Şablon başarıyla kaydedildi:", sablonSonuc);
            }
          } catch (err) {
            console.error("🔥 Şablon kaydında hata:", err);
          }
        }

        alert("Anket başarıyla oluşturuldu!");
        window.location.href = "dashboard.html";
      } catch (err) {
        console.error(err);
        anketHataEl.textContent = 'Sunucu hatası';
      }
    });
  }
});
