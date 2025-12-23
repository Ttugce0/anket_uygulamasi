// /frontend/js/utils.js

// ✅ LocalStorage'dan token al
export function getToken() {
  return localStorage.getItem("token") || "";
}

// ✅ LocalStorage'dan user al
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

// ✅ Grupları parse eden yardımcı (varsa text input için)
export function parseAllowedGroups(text) {
  return (text || "")
    .split(/[,\n;]+/)
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
}

// ✅ Debug log (dev modda aktif edebilirsin)
export function debugLog(label, data) {
  console.log(`🐞 ${label}:`, data);
}
