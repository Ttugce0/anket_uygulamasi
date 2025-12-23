// /frontend/js/auth.js
const API_BASE = "http://localhost:5000/api";

document.addEventListener("DOMContentLoaded", () => {
  console.log("[auth.js] DOM ready");

  // ========= yardımcılar =========
  const saveAndGoDashboard = (data = {}) => {
    if (data.token) localStorage.setItem("token", data.token);
    if (data.user)  localStorage.setItem("user", JSON.stringify(data.user));
    window.location.href = "/frontend/dashboard.html";
  };

  const tryLogin = async (username, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usernameOrEmail: username, password }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data, status: res.status };
  };

  // ---------- LOGIN ----------
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    console.log("[auth.js] loginForm bulundu");
    const loginError = document.getElementById("loginError");

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (loginError) loginError.textContent = "";

      const username = document.getElementById("loginUsername")?.value?.trim();
      const password = document.getElementById("loginPassword")?.value || "";

      if (!username || !password) {
        if (loginError) loginError.textContent = "Kullanıcı adı ve şifre zorunludur.";
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ usernameOrEmail: username, password }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (loginError) loginError.textContent = data.message || "Giriş başarısız";
          return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user || {}));

        // 🔄 redirect parametresi var mı kontrol et
        const urlParams = new URLSearchParams(window.location.search);
        const redirect = urlParams.get("redirect");

        if (redirect) {
  // Eğer özel bir sayfadan yönlendirildiyse → oraya dön
  window.location.href = redirect;
} else {
  // Normal akış → dashboard
  window.location.href = "/frontend/dashboard.html";
}


      } catch (err) {
        if (loginError) loginError.textContent = "Sunucu hatası!";
        console.error(err);
      }
    });
  } else {
    console.warn("[auth.js] loginForm bulunamadı.");
  }

  // ---------- REGISTER ----------
  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    console.log("[auth.js] registerForm bulundu");
    const registerError = document.getElementById("registerError");

    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (registerError) registerError.textContent = "";

      const username = document.getElementById("regUsername")?.value?.trim();
      const email    = document.getElementById("regEmail")?.value?.trim();
      const password = document.getElementById("regPassword")?.value || "";
      const group    = document.getElementById("regGroup")?.value || ""; // ✅ EKLENDİ

      if (!username || !email || !password) {
        if (registerError) registerError.textContent = "Kullanıcı adı, e-posta ve şifre zorunludur.";
        return;
      }

      try {
        // 1) Kayıt dene
        const regRes = await fetch(`${API_BASE}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            email,
            password,
            groups: group ? [group] : []   // ✅ EKLENDİ
          }),
        });

        const raw = await regRes.text();
        let regData = {};
        try { regData = raw ? JSON.parse(raw) : {}; } catch {}

        if (regRes.ok) {
          // ✅ kayıt başarılı → token/user döndüyse kaydet ve yönlendir
          saveAndGoDashboard(regData);
          return;
        }

        // 2) Kayıt başarısızsa bile OTOMATİK GİRİŞ dene (kullanıcı zaten var olabilir)
        const { ok: loginOk, data: loginData } = await tryLogin(username, password);
        if (loginOk) {
          saveAndGoDashboard(loginData);
          return;
        }

        // 3) Hâlâ olmuyorsa hata göster
        const msg =
          regData?.message ||
          raw ||
          loginData?.message ||
          "Kayıt/giriş işlemi başarısız.";
        if (registerError) registerError.textContent = msg;
        console.warn("[register] fail:", msg);
      } catch (err) {
        if (registerError) registerError.textContent = "Sunucu hatası!";
        console.error("[register] fetch error:", err);
      }
    });
  }
});
