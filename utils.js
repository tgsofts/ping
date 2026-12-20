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

// הפקת צליל "פינג" קצר ונעים בעת קבלת הודעה חדשה
let audioCtx = null;
export let isSoundEnabled = true;

export function toggleSound() {
  isSoundEnabled = !isSoundEnabled;
  return isSoundEnabled;
}

export function playNotificationSound() {
  if (!isSoundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.25);
  } catch (e) {
    // הדפדפן חסם צליל לפני אינטראקציה ראשונה עם המסך
  }
}

