import { attemptLogin, initChatEvents } from "./chat.js";
import { initAdminEvents } from "./admin.js";

async function init() {
  initChatEvents();
  initAdminEvents();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.log("SW registration failed:", err);
    });
  }

  const urlParams = new URLSearchParams(window.location.search);
  const groupFromUrl = urlParams.get("group");

  if (groupFromUrl) {
    document.getElementById("groupIdInput").value = groupFromUrl;
    document.getElementById("groupInputWrapper").classList.add("hidden");
  }

  const savedSession = localStorage.getItem("tgsofts_ping_session");
  if (savedSession) {
    const parsed = JSON.parse(savedSession);
    const targetGroup = groupFromUrl || parsed.groupId;
    if (targetGroup && parsed.phone) {
      await attemptLogin(targetGroup, parsed.phone, true);
    }
  }
}

init();
