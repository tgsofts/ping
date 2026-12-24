import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "./firebase-config.js";

import {
  normalizePhone,
  escapeHtml,
  showView,
  shareGroupLink,
  playNotificationSound,
  toggleSound
} from "./utils.js";

import { registerUserForPush, sendGroupPushNotification } from "./push.js";

let currentGroupId = null;
let currentGroupData = null;
let currentUser = null;
let unsubscribeMessages = null;

export function isUserLoggedIn() {
  return Boolean(currentUser);
}

// ניסיון התחברות לקבוצה
export async function attemptLogin(groupId, rawPhone, silent = false) {
  const errorEl = document.getElementById("loginError");
  errorEl.textContent = "";
  const phone = normalizePhone(rawPhone);

  if (!groupId || !phone) {
    if (!silent) errorEl.textContent = "נא להזין קוד קבוצה ומספר טלפון.";
    return;
  }

  try {
    const groupRef = doc(db, "chat_groups", groupId.trim());
    const groupSnap = await getDoc(groupRef);

    if (!groupSnap.exists()) {
      if (!silent) errorEl.textContent = "הקבוצה לא נמצאה. בדוק את הקישור או הקוד.";
      localStorage.removeItem("tgsofts_ping_session");
      return;
    }

    const data = groupSnap.data();
    const members = data.members || {};

    if (!members[phone]) {
      if (!silent) errorEl.textContent = "מספר הטלפון שלך אינו רשום בקבוצה זו.";
      localStorage.removeItem("tgsofts_ping_session");
      return;
    }

    currentGroupId = groupId.trim();
    currentGroupData = data;
    currentUser = { phone, name: members[phone] };

    localStorage.setItem("tgsofts_ping_session", JSON.stringify({
      groupId: currentGroupId,
      phone: phone
    }));

    enterChatScreen();
  } catch (err) {
    console.error(err);
    if (!silent) errorEl.textContent = "שגיאה בהתחברות למסד הנתונים.";
  }
}

function enterChatScreen() {
  document.getElementById("headerTitle").textContent = "Ping";
  document.getElementById("headerSubtitle").textContent = `מחובר/ת כ: ${currentUser.name}`;

  // עדכון פס המידע של הקבוצה והמשתתפים
  document.getElementById("chatGroupName").textContent = `👥 ${currentGroupData.name}`;
  const membersMap = currentGroupData.members || {};
  const memberNames = Object.entries(membersMap).map(([phone, name]) =>
    phone === currentUser.phone ? `${name} (את/ה)` : name
  );
  document.getElementById("chatGroupMembers").textContent = memberNames.join(", ");

  document.getElementById("pushEnableBtn").classList.remove("hidden");
  document.getElementById("soundToggleBtn").classList.remove("hidden");
  document.getElementById("shareBtn").classList.remove("hidden");
  document.getElementById("logoutBtn").classList.remove("hidden");

  // רישום אוטומטי להתראות Push עבור הקבוצה
  registerUserForPush(currentGroupId, currentUser.phone);

  showView("chat");
  listenToMessages();
}

function listenToMessages() {
  if (unsubscribeMessages) unsubscribeMessages();

  const msgsRef = collection(db, "chat_groups", currentGroupId, "messages");
  const q = query(msgsRef, orderBy("createdAt", "desc"), limit(50));
  let isInitialLoad = true;

  unsubscribeMessages = onSnapshot(q, (snapshot) => {
    if (!isInitialLoad) {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const newMsg = change.doc.data();
          if (newMsg.senderPhone !== currentUser.phone) {
            playNotificationSound();
          }
        }
      });
    }
    isInitialLoad = false;

    const container = document.getElementById("messagesContainer");
    container.innerHTML = "";

    const msgs = [];
    snapshot.forEach((docSnap) => msgs.push({ id: docSnap.id, ...docSnap.data() }));
    msgs.reverse();

    msgs.forEach((msg) => {
      const isMine = msg.senderPhone === currentUser.phone;
      const bubble = document.createElement("div");
      bubble.className = `msg-bubble ${isMine ? "msg-mine" : "msg-other"}`;

      const timeStr = msg.createdAt?.toDate
        ? msg.createdAt.toDate().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })
        : "";

      bubble.innerHTML = `
        ${!isMine ? `<div class="msg-sender">${escapeHtml(msg.senderName)}</div>` : ""}
        <div class="msg-row">
          <span class="msg-text">${escapeHtml(msg.text)}</span>
          <span class="msg-meta">
            <span class="msg-time">${timeStr}</span>
            ${isMine ? `<button class="btn-del-msg" title="מחק הודעה">🗑️</button>` : ""}
          </span>
        </div>
      `;

      if (isMine) {
        bubble.querySelector(".btn-del-msg").addEventListener("click", async () => {
          if (!confirm("למחוק הודעה זו?")) return;
          await deleteDoc(doc(db, "chat_groups", currentGroupId, "messages", msg.id));
        });
      }

      container.appendChild(bubble);
    });

    container.scrollTop = container.scrollHeight;
  });
}

// אתחול מאזינים של מסך הצ'אט והכניסה
export function initChatEvents() {
  document.getElementById("joinBtn").addEventListener("click", () => {
    const gId = document.getElementById("groupIdInput").value;
    const phone = document.getElementById("phoneInput").value;
    attemptLogin(gId, phone);
  });

  document.getElementById("pushEnableBtn").addEventListener("click", () => {
    if (currentGroupId && currentUser) {
      registerUserForPush(currentGroupId, currentUser.phone);
    }
  });

  const soundBtn = document.getElementById("soundToggleBtn");
  soundBtn.addEventListener("click", () => {
    const enabled = toggleSound();
    soundBtn.textContent = enabled ? "🔔" : "🔕";
    if (enabled) playNotificationSound();
  });

  document.getElementById("messageForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("messageInput");
    const text = input.value.trim();
    if (!text || !currentGroupId) return;

    input.value = "";
    const msgsRef = collection(db, "chat_groups", currentGroupId, "messages");

    await addDoc(msgsRef, {
      text,
      senderName: currentUser.name,
      senderPhone: currentUser.phone,
      createdAt: serverTimestamp()
    });

    // שליחת התראת Push לשאר חברי הקבוצה
    sendGroupPushNotification(
      currentGroupId,
      currentGroupData.name,
      currentUser.name,
      currentUser.phone,
      text
    );

    // מחיקת הודעות ישנות מעבר ל-50 האחרונות
    const allSnap = await getDocs(query(msgsRef, orderBy("createdAt", "desc")));
    if (allSnap.size > 50) {
      const docsToDelete = allSnap.docs.slice(50);
      for (const oldDoc of docsToDelete) {
        await deleteDoc(oldDoc.ref);
      }
    }
  });

  document.getElementById("shareBtn").addEventListener("click", () => {
    if (currentGroupId && currentGroupData) {
      shareGroupLink(currentGroupId, currentGroupData.name);
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    if (unsubscribeMessages) unsubscribeMessages();
    localStorage.removeItem("tgsofts_ping_session");
    currentGroupId = null;
    currentUser = null;
    document.getElementById("headerTitle").textContent = "Ping";
    document.getElementById("headerSubtitle").textContent = "צ'אט קבוצתי מהיר";
    document.getElementById("pushEnableBtn").classList.add("hidden");
    document.getElementById("soundToggleBtn").classList.add("hidden");
    document.getElementById("shareBtn").classList.add("hidden");
    document.getElementById("logoutBtn").classList.add("hidden");
    showView("login");
  });
}
