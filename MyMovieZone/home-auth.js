import { auth, db } from "./firebase_config.js";
import { initDefaultData } from "./init-data.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  collection,
  getDoc,
  getDocs,
  doc
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const accountArea = document.querySelector("#account-area");
const movieGrid = document.querySelector("#movie-grid");
const searchInput = document.querySelector("#search-input");
const toast = document.querySelector("#toast");
const modalBackdrop = document.querySelector("#modal-backdrop");
const modalContent = document.querySelector("#modal-content");

let movies = [];
let activeFilter = "Tất cả";
let toastTimer = null;

function getField(data, ...keys) {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" || typeof value === "number") {
      const text = String(value).trim();
      if (text) return text;
    }
  }
  return "";
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function openMovieModal(movie) {
  if (!modalBackdrop || !modalContent) return;
  modalContent.innerHTML = `
    <span class="modal-brand">MyMovieZone</span>
    <h2 id="modal-title">${movie.name || "Chi tiết phim"}</h2>
    <p class="modal-intro">${movie.release || "Chưa cập nhật năm phát hành"}${movie.runtime ? ` • ${movie.runtime}` : ""}</p>
  `;
  modalBackdrop.classList.add("open");
  modalBackdrop.setAttribute("aria-hidden", "false");
}

function closeMovieModal() {
  if (!modalBackdrop) return;
  modalBackdrop.classList.remove("open");
  modalBackdrop.setAttribute("aria-hidden", "true");
}

function matchesFilter(movie) {
  if (activeFilter === "Tất cả") return true;
  if (/^\d{4}$/.test(activeFilter)) return movie.release.includes(activeFilter);
  return getField(movie.data, "type", "category", "kind").toLowerCase() === activeFilter.toLowerCase();
}

function renderMovies() {
  if (!movieGrid) return;
  const search = searchInput?.value.trim().toLowerCase() || "";
  const filtered = movies.filter((movie) => {
    const haystack = `${movie.name} ${movie.runtime} ${movie.release} ${movie.information}`.toLowerCase();
    return matchesFilter(movie) && (!search || haystack.includes(search));
  });

  if (!filtered.length) {
    movieGrid.innerHTML = '<div class="no-results">Không tìm thấy phim phù hợp.</div>';
    return;
  }

  movieGrid.innerHTML = filtered.map((movie) => `
    <article class="movie-card" data-movie-id="${movie.id}">
      <div class="poster-wrap">
        <img src="${movie.image || "https://via.placeholder.com/500x700?text=MyMovieZone"}" alt="${movie.name || "Poster phim"}" loading="lazy">
        <span class="movie-badge">HD</span>
        <button class="favorite-button" type="button" aria-label="Yêu thích">♡</button>
        <div class="poster-overlay"><span class="poster-play">▶</span></div>
      </div>
      <div class="movie-info">
        <div class="movie-title-line">
          <h3 class="movie-title">${movie.name || "Chưa có tên"}</h3>
          <span class="movie-rating">★ 8.0</span>
        </div>
        <div class="movie-meta">
          <span>${movie.release || "N/A"}</span>
          <span class="meta-dot">•</span>
          <span>${movie.runtime || "N/A"}</span>
        </div>
      </div>
    </article>
  `).join("");
}

async function loadMovies() {
  if (!movieGrid) return;
  movieGrid.innerHTML = '<div class="no-results">Đang tải phim...</div>';
  try {
    await initDefaultData();
    const snapshot = await getDocs(collection(db, "products"));
    movies = snapshot.docs.map((movieDocument) => {
      const data = movieDocument.data();
      return {
        id: movieDocument.id,
        data,
        image: getField(data, "Image", "image"),
        name: getField(data, "Name", "name", "title"),
        runtime: getField(data, "Runtime", "runtime"),
        information: getField(data, "information", "Information", "description"),
        release: getField(data, "release", "Release")
      };
    });
    renderMovies();
  } catch (error) {
    console.error("Không thể tải danh sách phim:", error);
    movieGrid.innerHTML = '<div class="no-results">Không thể tải dữ liệu phim. Vui lòng kiểm tra kết nối.</div>';
  }
}

async function renderAccount(user) {
  if (!accountArea) return;
  if (!user) {
    accountArea.classList.remove("signed-in");
    accountArea.innerHTML = '<a class="login-button" href="login.html">Đăng nhập</a>';
    return;
  }

  let displayName = user.displayName?.trim() || user.email || "Người dùng";
  let isAdmin = false;
  try {
    const profile = await getDoc(doc(db, "users", user.uid));
    if (profile.exists()) {
      const data = profile.data();
      displayName = data.username?.trim() || displayName;
      isAdmin = data.role === "admin";
    }
  } catch (error) {
    console.warn("Không thể tải hồ sơ người dùng:", error);
  }

  accountArea.classList.add("signed-in");
  accountArea.innerHTML = `
    <span class="account-name">${displayName}</span>
    ${isAdmin ? '<a class="login-button" href="admin.html">Quản trị</a>' : ""}
    <button class="avatar-button" type="button" aria-label="Đăng xuất" title="Đăng xuất">◉</button>
  `;
  accountArea.querySelector(".avatar-button")?.addEventListener("click", async () => {
    try {
      await signOut(auth);
      showToast("Đã đăng xuất.");
    } catch (error) {
      console.error("Không thể đăng xuất:", error);
      showToast("Không thể đăng xuất. Vui lòng thử lại.");
    }
  });
}

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => item.classList.remove("selected"));
    button.classList.add("selected");
    renderMovies();
  });
});

searchInput?.addEventListener("input", renderMovies);

movieGrid?.addEventListener("click", (event) => {
  const card = event.target.closest(".movie-card");
  if (!card) return;
  const movie = movies.find((item) => item.id === card.dataset.movieId);
  if (!movie) return;
  if (event.target.closest(".favorite-button")) {
    const button = event.target.closest(".favorite-button");
    button.classList.toggle("is-favorite");
    button.textContent = button.classList.contains("is-favorite") ? "♥" : "♡";
    showToast(button.classList.contains("is-favorite") ? "Đã thêm vào yêu thích." : "Đã bỏ khỏi yêu thích.");
    return;
  }
  openMovieModal(movie);
});

document.querySelector("[data-action='close-modal']")?.addEventListener("click", closeMovieModal);
modalBackdrop?.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) closeMovieModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMovieModal();
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput?.focus();
  }
});

onAuthStateChanged(auth, renderAccount);
loadMovies();
