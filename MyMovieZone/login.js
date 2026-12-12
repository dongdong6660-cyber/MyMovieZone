import { auth, db } from "./firebase_config.js";
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const form = document.querySelector("#login-form");
const message = document.querySelector("#auth-message");
const submitButton = form.querySelector('button[type="submit"]');

function showMessage(text, success = false) {
  message.textContent = text;
  message.classList.toggle("success", success);
}

function firebaseMessage(error) {
  const messages = {
    "auth/invalid-email": "Địa chỉ email không hợp lệ.",
    "auth/invalid-credential": "Email hoặc mật khẩu không đúng.",
    "auth/user-not-found": "Không tìm thấy tài khoản với email này.",
    "auth/wrong-password": "Mật khẩu không chính xác.",
    "auth/too-many-requests": "Quá nhiều lần thử. Vui lòng đợi rồi thử lại.",
    "auth/network-request-failed": "Không thể kết nối Firebase. Hãy kiểm tra kết nối mạng.",
    "auth/operation-not-allowed": "Email/Password chưa được bật trong Firebase Authentication.",
    "auth/invalid-api-key": "Firebase API key không hợp lệ. Hãy kiểm tra cấu hình."
  };
  return messages[error.code] || "Đăng nhập thất bại. Vui lòng kiểm tra thông tin và thử lại.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("");
  submitButton.disabled = true;
  submitButton.querySelector("span:first-child").textContent = "Đang đăng nhập...";

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      form.elements.email.value.trim(),
      form.elements.password.value
    );

    const userSnapshot = await getDoc(doc(db, "users", credential.user.uid));
    const user = userSnapshot.exists() ? userSnapshot.data() : null;

    if (user?.role === "admin") {
      window.location.href = "admin.html";
    } else {
      window.location.href = "index.html";
    }
  } catch (error) {
    showMessage(firebaseMessage(error));
    submitButton.disabled = false;
    submitButton.querySelector("span:first-child").textContent = "Đăng nhập";
  }
});

document.querySelector("#forgot-password").addEventListener("click", async () => {
  const email = form.elements.email.value.trim();
  if (!email) {
    showMessage("Nhập email của bạn trước để nhận liên kết đặt lại mật khẩu.");
    form.elements.email.focus();
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.", true);
  } catch (error) {
    showMessage(firebaseMessage(error));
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