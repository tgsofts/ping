// ניקוי מספר טלפון והמרת קידומת 972 ל-0
export function normalizePhone(phone) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("972")) {
    digits = "0" + digits.slice(3);
  }
  return digits;
}

// מניעת הזרקת קוד HTML בהודעות ובשמות
export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// מעבר בין מסכי האפליקציה
export function showView(viewName) {
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("adminView").classList.add("hidden");
  document.getElementById("chatView").classList.add("hidden");

  if (viewName === "login") document.getElementById("loginView").classList.remove("hidden");
  if (viewName === "admin") document.getElementById("adminView").classList.remove("hidden");
  if (viewName === "chat") document.getElementById("chatView").classList.remove("hidden");
}

// שיתוף לינק הצטרפות ישיר לוואטסאפ
// שיתוף לינק הצטרפות ישיר לוואטסאפ
export function shareGroupLink(groupId, groupName) {
  const baseUrl = window.location.origin + window.location.pathname;
  const inviteUrl = `${baseUrl}?group=${encodeURIComponent(groupId)}`;
  const msg = `היי! הוזמנת לקבוצת ה-Ping "${groupName}". היכנס דרך הקישור והזן את מספר הטלפון שלך:\n${inviteUrl}`;
  const params = new URLSearchParams({ text: msg });
  window.open("https://" + "wa.me/?" + params.toString(), "_blank");
}

