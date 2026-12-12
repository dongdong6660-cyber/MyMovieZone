import { auth, db } from "./firebase_config.js";
import {
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  doc,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const form = document.querySelector("#register-form");
const message = document.querySelector("#auth-message");
const submitButton = form.querySelector('button[type="submit"]');
const password = form.elements.password;
const confirmPassword = form.elements.confirmPassword;

function showMessage(text, success = false) {
  message.textContent = text;
  message.classList.toggle("success", success);
}

function firebaseMessage(error) {
  const messages = {
    "auth/email-already-in-use": "Email này đã được đăng ký. Hãy đăng nhập thay vì tạo tài khoản mới.",
    "auth/invalid-email": "Địa chỉ email không hợp lệ.",
    "auth/weak-password": "Mật khẩu cần có ít nhất 6 ký tự.",
    "auth/network-request-failed": "Không thể kết nối Firebase. Hãy kiểm tra kết nối mạng.",
    "auth/operation-not-allowed": "Email/Password chưa được bật trong Firebase Authentication.",
    "auth/invalid-api-key": "Firebase API key không hợp lệ. Hãy kiểm tra cấu hình.",
    "permission-denied": "Firestore từ chối lưu hồ sơ. Hãy kiểm tra Rules của collection users."
  };
  return messages[error.code] || "Đăng ký thất bại. Vui lòng kiểm tra thông tin và thử lại.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("");

  if (password.value !== confirmPassword.value) {
    showMessage("Mật khẩu xác nhận chưa khớp.");
    confirmPassword.focus();
    return;
  }

  submitButton.disabled = true;
  submitButton.querySelector("span:first-child").textContent = "Đang tạo tài khoản...";
  let createdUser = null;

  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      form.elements.email.value.trim(),
      password.value
    );
    createdUser = credential.user;
    const username = form.elements.username.value.trim();
    await updateProfile(createdUser, { displayName: username });
    await setDoc(doc(db, "users", createdUser.uid), {
      uid: createdUser.uid,
      username,
      email: createdUser.email,
      phone: form.elements.phone.value.trim(),
      address: form.elements.address.value.trim(),
      role: "client",
      createdAt: serverTimestamp()
    });
    window.location.assign("index.html");
  } catch (error) {
    if (createdUser) {
      try {
        await signOut(auth);
      } catch (signOutError) {
        console.error("Could not sign out after profile creation failed.", signOutError);
      }
      showMessage(`Tài khoản Firebase đã được tạo nhưng chưa lưu được hồ sơ. ${firebaseMessage(error)}`);
    } else {
      showMessage(firebaseMessage(error));
    }
    submitButton.disabled = false;
    submitButton.querySelector("span:first-child").textContent = "Tạo tài khoản";
  }
});

document.querySelectorAll("[data-toggle-password]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.togglePassword);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.textContent = show ? "Ẩn" : "Hiện";
    button.setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
  });
});
