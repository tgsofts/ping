import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";



import { isUserLoggedIn, loginAsAdminToGroup } from "./chat.js";

import { db, ADMIN_PASSWORD } from "./firebase-config.js";
import { normalizePhone, escapeHtml, showView, shareGroupLink } from "./utils.js";
import { isUserLoggedIn } from "./chat.js";

let isAdminAuthenticated = false;

function addMemberRow(name = "", phone = "") {
  const editor = document.getElementById("membersListEditor");
  if (editor.children.length >= 10) {
    alert("ניתן להוסיף עד 10 משתתפים בקבוצה.");
    return;
  }

  const row = document.createElement("div");
  row.className = "member-row";
  row.innerHTML = `
    <input type="text" class="m-name" placeholder="שם" value="${escapeHtml(name)}" />
    <input type="tel" class="m-phone" placeholder="טלפון (05...)" value="${escapeHtml(phone)}" />
    <button type="button" class="btn-danger remove-row">X</button>
  `;
  row.querySelector(".remove-row").addEventListener("click", () => row.remove());
  editor.appendChild(row);
}

function resetGroupForm() {
  document.getElementById("editGroupId").value = "";
  document.getElementById("groupNameInput").value = "";
  document.getElementById("formTitle").textContent = "יצירת קבוצה חדשה";
  document.getElementById("cancelEditBtn").classList.add("hidden");
  document.getElementById("membersListEditor").innerHTML = "";
  addMemberRow();
  addMemberRow();
}

async function loadAllGroups() {
  const listEl = document.getElementById("existingGroupsList");
  listEl.innerHTML = "טוען...";

  const snap = await getDocs(collection(db, "chat_groups"));
  if (snap.empty) {
    listEl.innerHTML = "עדיין אין קבוצות.";
    return;
  }

  listEl.innerHTML = "";
  snap.forEach((docSnap) => {
    const data = docSnap.data();
    const gId = docSnap.id;
    const memberCount = Object.keys(data.members || {}).length;

    const item = document.createElement("div");
    item.className = "group-item";
    item.innerHTML = `
      <strong>${escapeHtml(data.name)}</strong> (${memberCount}/10 משתתפים)
      <div class="group-item-actions">
          <button class="btn-primary btn-enter-item" style="margin-top:0; padding: 5px 10px; width: auto; font-size: 0.82rem;">💬 כנס לצ'אט</button>

        <button class="btn-small btn-share-item">📤 שלח לחבר</button>
        <button class="btn-secondary btn-edit-item" style="margin-top:0;">✏️ ערוך</button>
        <button class="btn-secondary btn-clear-msgs" style="margin-top:0;">🧹 נקה הודעות</button>
        <button class="btn-danger btn-del-item">🗑️ מחק קבוצה</button>
      </div>
    `;

    item.querySelector(".btn-enter-item").addEventListener("click", () => {
  loginAsAdminToGroup(gId, data);
  });

    item.querySelector(".btn-share-item").addEventListener("click", () => {
      shareGroupLink(gId, data.name);
    });

    item.querySelector(".btn-edit-item").addEventListener("click", () => {
      document.getElementById("editGroupId").value = gId;
      document.getElementById("groupNameInput").value = data.name;
      document.getElementById("formTitle").textContent = `עריכת קבוצה: ${data.name}`;
      document.getElementById("cancelEditBtn").classList.remove("hidden");

      const editor = document.getElementById("membersListEditor");
      editor.innerHTML = "";
      Object.entries(data.members || {}).forEach(([phone, mName]) => {
        addMemberRow(mName, phone);
      });
    });

    item.querySelector(".btn-clear-msgs").addEventListener("click", async () => {
      if (!confirm(`למחוק את כל ההודעות בקבוצה "${data.name}"?`)) return;
      const msgsSnap = await getDocs(collection(db, "chat_groups", gId, "messages"));
      for (const mDoc of msgsSnap.docs) {
        await deleteDoc(mDoc.ref);
      }
      alert("הודעות הקבוצה נוקו.");
    });

    item.querySelector(".btn-del-item").addEventListener("click", async () => {
      if (!confirm(`למחוק לצמיתות את הקבוצה "${data.name}"?`)) return;
      const msgsSnap = await getDocs(collection(db, "chat_groups", gId, "messages"));
      for (const mDoc of msgsSnap.docs) {
        await deleteDoc(mDoc.ref);
      }
      await deleteDoc(doc(db, "chat_groups", gId));
      loadAllGroups();
    });

    listEl.appendChild(item);
  });
}

export function initAdminEvents() {
  document.getElementById("adminToggleBtn").addEventListener("click", () => {
    showView("admin");
    if (isAdminAuthenticated) {
      document.getElementById("adminAuthBox").classList.add("hidden");
      document.getElementById("adminDashboard").classList.remove("hidden");
      loadAllGroups();
    } else {
      document.getElementById("adminAuthBox").classList.remove("hidden");
      document.getElementById("adminDashboard").classList.add("hidden");
    }
  });

  document.getElementById("backFromAdminAuthBtn").addEventListener("click", () => {
    showView(isUserLoggedIn() ? "chat" : "login");
  });

  document.getElementById("closeAdminBtn").addEventListener("click", () => {
    showView(isUserLoggedIn() ? "chat" : "login");
  });

  document.getElementById("adminLoginBtn").addEventListener("click", () => {
    const pass = document.getElementById("adminPassInput").value;
    if (pass === ADMIN_PASSWORD) {
      isAdminAuthenticated = true;
      document.getElementById("adminAuthError").textContent = "";
      document.getElementById("adminAuthBox").classList.add("hidden");
      document.getElementById("adminDashboard").classList.remove("hidden");
      resetGroupForm();
      loadAllGroups();
    } else {
      document.getElementById("adminAuthError").textContent = "סיסמה שגויה.";
    }
  });

  // כפתור משיכת אנשי קשר מהטלפון (נתמך בכרום באנדרואיד)
  const pickContactsBtn = document.getElementById("pickContactsBtn");
  if ("contacts" in navigator && "ContactsManager" in window) {
    pickContactsBtn.classList.remove("hidden");

    pickContactsBtn.addEventListener("click", async () => {
      try {
        const editor = document.getElementById("membersListEditor");
        if (editor.children.length >= 10) {
          alert("כבר הגעת למקסימום של 10 משתתפים בקבוצה.");
          return;
        }

        const selectedContacts = await navigator.contacts.select(["name", "tel"], { multiple: true });

        Array.from(editor.children).forEach((row) => {
          const nameVal = row.querySelector(".m-name").value.trim();
          const phoneVal = row.querySelector(".m-phone").value.trim();
          if (!nameVal && !phoneVal) row.remove();
        });

        for (const contact of selectedContacts) {
          if (editor.children.length >= 10) {
            alert("נבחרו יותר מ-10 משתתפים. הוכנסו 10 הראשונים.");
            break;
          }
          const contactName = (contact.name && contact.name[0]) || "ללא שם";
          const rawTel = (contact.tel && contact.tel[0]) || "";
          const cleanTel = normalizePhone(rawTel);

          if (cleanTel) {
            addMemberRow(contactName, cleanTel);
          }
        }
      } catch (err) {
        console.log("בחירת אנשי קשר בוטלה:", err);
      }
    });
  }

  document.getElementById("addMemberRowBtn").addEventListener("click", () => addMemberRow());
  document.getElementById("cancelEditBtn").addEventListener("click", resetGroupForm);

  document.getElementById("saveGroupBtn").addEventListener("click", async () => {
    const name = document.getElementById("groupNameInput").value.trim();
    const editId = document.getElementById("editGroupId").value;
    const msgEl = document.getElementById("adminMsg");

    if (!name) {
      msgEl.textContent = "נא להזין שם קבוצה.";
      return;
    }

    const members = {};
    let count = 0;
    document.querySelectorAll(".member-row").forEach((row) => {
      const mName = row.querySelector(".m-name").value.trim();
      const mPhone = normalizePhone(row.querySelector(".m-phone").value);
      if (mName && mPhone && count < 10) {
        members[mPhone] = mName;
        count++;
      }
    });

    if (count === 0) {
      msgEl.textContent = "נא להזין לפחות משתתף אחד עם שם וטלפון.";
      return;
    }

    try {
      if (editId) {
        await updateDoc(doc(db, "chat_groups", editId), { name, members });
        msgEl.textContent = "הקבוצה עודכנה בהצלחה!";
      } else {
        await addDoc(collection(db, "chat_groups"), {
          name,
          members,
          createdAt: serverTimestamp()
        });
        msgEl.textContent = "הקבוצה נוצרה בהצלחה!";
      }
      resetGroupForm();
      loadAllGroups();
    } catch (err) {
      console.error(err);
      msgEl.textContent = "שגיאה בשמירת הקבוצה.";
    }
  });
}
