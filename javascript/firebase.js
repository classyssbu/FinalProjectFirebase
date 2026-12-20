import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";

const isConfigured = Object.values(firebaseConfig).every(
  (value) => value && !value.startsWith("YOUR_"),
);

if (!isConfigured) {
  const notice = document.querySelector(
    "#catalog-status, #login-notice, #admin-notice",
  );
  if (notice) {
    notice.textContent =
      "Firebase isn't configured yet. Add your project settings in javascript/firebase-config.js.";
    notice.className = "notice notice--error";
    notice.hidden = false;
  }
  throw new Error(
    "Firebase is not configured. Update the values in javascript/firebase-config.js.",
  );
}

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database = getDatabase(app);
