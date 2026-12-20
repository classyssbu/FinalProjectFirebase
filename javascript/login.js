import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth } from "./firebase.js";
import { setMessage } from "./common.js";

const form = document.querySelector("#login-form");
const notice = document.querySelector("#login-notice");
const submit = form.querySelector('button[type="submit"]');

onAuthStateChanged(auth, (user) => {
  if (user) window.location.replace("admin.html");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(notice, "");
  submit.disabled = true;
  submit.textContent = "Signing in…";

  try {
    await signInWithEmailAndPassword(
      auth,
      form.elements.email.value.trim(),
      form.elements.password.value,
    );
    window.location.replace("admin.html");
  } catch (error) {
    const message =
      error.code === "auth/invalid-credential" ||
      error.code === "auth/user-not-found" ||
      error.code === "auth/wrong-password"
        ? "Email or password is incorrect."
        : error.code === "auth/too-many-requests"
          ? "Too many attempts. Please wait a moment and try again."
          : error.message;
    setMessage(notice, message, "error");
    submit.disabled = false;
    submit.textContent = "Sign in";
  }
});
