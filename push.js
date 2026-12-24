import { db, doc, getDoc } from "./firebase-config.js";

const ONESIGNAL_APP_ID = "9b46044a-7407-4959-81a1-ac6e5e472ef5";
let cachedRestKey = null;

window.OneSignalDeferred = window.OneSignalDeferred || [];

window.OneSignalDeferred.push(async function (OneSignal) {
  await OneSignal.init({
    appId: ONESIGNAL_APP_ID,
    serviceWorkerParam: { scope: "/ping/" },
    serviceWorkerPath: "OneSignalSDKWorker.js",
    notifyButton: { enable: false }
  });
});

async function getOneSignalRestKey() {
  if (cachedRestKey) return cachedRestKey;
  try {
    const snap = await getDoc(doc(db, "app_settings", "onesignal"));
    if (snap.exists() && snap.data().restKey) {
      cachedRestKey = snap.data().restKey.trim();
      return cachedRestKey;
    }
  } catch (err) {
    console.warn("Could not load OneSignal key:", err);
  }
  return null;
}

export function registerUserForPush(groupId, phone) {
  window.OneSignalDeferred.push(async function (OneSignal) {
    try {
      await OneSignal.Slidedown.promptPush();
      await OneSignal.User.addTags({
        groupId: String(groupId),
        phone: String(phone)
      });
    } catch (err) {
      console.warn("Push permission skipped or unavailable:", err);
    }
  });
}

export async function sendGroupPushNotification(groupId, groupName, senderName, senderPhone, messageText) {
  const restKey = await getOneSignalRestKey();
  if (!restKey) return;

  const apiEndpoint = ["https://api.", "onesignal.com", "/notifications"].join("");
  const targetUrl = ["https://tgsofts.", "github.io/ping/?g=", encodeURIComponent(groupId)].join("");

  try {
    await fetch(apiEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Authorization": `Key ${restKey}`
      },
      body: JSON.stringify({
        app_id: ONESIGNAL_APP_ID,
        target_channel: "push",
        headings: { en: `${groupName} • ${senderName}`, he: `${groupName} • ${senderName}` },
        contents: { en: messageText, he: messageText },
        url: targetUrl,
        filters: [
          { field: "tag", key: "groupId", relation: "=", value: String(groupId) },
          { operator: "AND" },
          { field: "tag", key: "phone", relation: "!=", value: String(senderPhone) }
        ]
      })
    });
  } catch (err) {
    console.warn("Failed to send push notification:", err);
  }
}
